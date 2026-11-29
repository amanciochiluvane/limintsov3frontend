// Interações de arrasto na tela: mover/redimensionar/rodar elementos livres (com encaixe
// magnético), reordenar elementos no fluxo e largar elementos vindos do painel.
// Usa pointer events: funciona com rato, caneta e toque.
import { useCallback, useRef, useState } from 'react';
import type { Frame, InviteDoc, Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { resolveFrame } from '../../documento/responsive';
import { moveNode, sectionOf, setFrame, setStyle, transactLocal } from '../state/ops';
import type { DragInsert, EditorStore } from '../state/store';
import { findDropTarget, type DropTarget } from './dropTarget';
import { effectiveFrame, fixedFrame, frameLeft, frameTop, measure, measureNode, nodeEl, rotatePoint, snapBox, snapTargets, withLeft, withTop, type Guide, type Rect } from './geometry';

export type HandleDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface DragFeedback {
  guides: Guide[];
  drop: DropTarget['indicator'] | null;
  label: { x: number; y: number; text: string } | null;
  ghost: { x: number; y: number; text: string } | null;
}

const EMPTY: DragFeedback = { guides: [], drop: null, label: null, ghost: null };
const DRAG_THRESHOLD = 5;

interface Ctx {
  store: EditorStore;
  artboard: () => HTMLElement | null;
}

export function useDrag({ store, artboard }: Ctx) {
  const [feedback, setFeedback] = useState<DragFeedback>(EMPTY);
  const active = useRef(false);

  const run = useCallback((onMove: (e: PointerEvent) => void, onUp: (e: PointerEvent) => void) => {
    active.current = true;
    blurFields();
    store.getState().undoManager.stopCapturing();
    const move = (e: PointerEvent) => { e.preventDefault(); onMove(e); };
    const up = (e: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      active.current = false;
      onUp(e);
      store.getState().undoManager.stopCapturing();
      setFeedback(EMPTY);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }, [store]);

  /** Contexto de um nó livre: secção medida, frame atual e alvos de encaixe. */
  const freeContext = (doc: InviteDoc, id: string) => {
    const board = artboard();
    const node = doc.nodes[id];
    const sectionId = sectionOf(doc, id);
    if (!board || !node?.frame || !sectionId) return null;
    const { zoom, breakpoint } = store.getState();
    const section = measureNode(board, sectionId, zoom);
    if (!section) return null;
    const sec = doc.nodes[sectionId] as Node & { children: string[] };
    const others: Rect[] = [];
    for (const c of sec.children) {
      if (c === id) continue;
      const r = measureNode(board, c, zoom);
      if (r) others.push({ x: r.x - section.x, y: r.y - section.y, w: r.w, h: r.h });
    }
    const inner = board.querySelector(`[data-node-id="${CSS.escape(sectionId)}"] > .inv-sec-inner`);
    const innerRect = inner ? measure(board, inner, zoom) : null;
    const local: Rect[] = [{ x: 0, y: 0, w: section.w, h: section.h }];
    if (innerRect) local.push({ x: innerRect.x - section.x, y: innerRect.y - section.y, w: innerRect.w, h: innerRect.h });
    const frame = effectiveFrame(resolveFrame(node.frame, breakpoint), section.w, measureNode(board, id, zoom)?.h);
    return { node, section, frame, targets: snapTargets([...local, ...others]), zoom, breakpoint };
  };

  /** Mover elementos livres (todos os livres selecionados da mesma secção). */
  const startFreeMove = useCallback((e: React.PointerEvent | PointerEvent, id: string) => {
    const { doc, selection } = store.getState();
    const main = freeContext(doc, id);
    if (!main) return;
    const ids = selection.includes(id) ? selection.filter((s) => doc.nodes[s]?.position === 'free' && sectionOf(doc, s) === sectionOf(doc, id)) : [id];
    const starts = ids.map((s) => ({ id: s, frame: resolveFrame(doc.nodes[s].frame!, main.breakpoint) }));
    const sx = e.clientX, sy = e.clientY;
    let moved = false;

    run((ev) => {
      const dx = (ev.clientX - sx) / main.zoom;
      const dy = (ev.clientY - sy) / main.zoom;
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
      moved = true;
      const f0 = main.frame;
      const box = { x: frameLeft(f0, main.section.w) + dx, y: frameTop(f0, main.section.h) + dy, w: f0.w, h: f0.h };
      const snap = ev.altKey || f0.rotation % 360 !== 0
        ? { dx: 0, dy: 0, guides: [] as Guide[] }
        : snapBox(box, main.targets, 6 / main.zoom, { x: 0, y: 0, w: main.section.w, h: main.section.h });
      const ox = dx + snap.dx, oy = dy + snap.dy;
      const { ydoc } = store.getState();
      transactLocal(ydoc, () => {
        for (const s of starts) {
          const left = frameLeft(s.frame, main.section.w) + ox;
          const top = frameTop(s.frame, main.section.h) + oy;
          setFrame(ydoc, s.id, main.breakpoint, withTop(withLeft(s.frame, left, main.section.w), top, main.section.h));
        }
      });
      setFeedback({
        ...EMPTY,
        guides: snap.guides.map((g) => ({ ...g, pos: g.pos + (g.axis === 'v' ? main.section.x : main.section.y), from: g.from + (g.axis === 'v' ? main.section.y : main.section.x), to: g.to + (g.axis === 'v' ? main.section.y : main.section.x) })),
        label: { x: main.section.x + box.x + snap.dx, y: main.section.y + box.y + snap.dy + f0.h + 8, text: `${Math.round(box.x + snap.dx)} × ${Math.round(box.y + snap.dy)}` },
      });
    }, () => {
      // clique sem arrastar num de vários selecionados: fica só esse (como no Figma)
      if (!moved && store.getState().selection.length > 1) store.getState().select([id]);
    });
  }, [store, run]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Redimensionar um elemento livre pelos eixos do próprio elemento (respeita a rotação). */
  const startFreeResize = useCallback((e: React.PointerEvent, id: string, dir: HandleDir) => {
    const { doc } = store.getState();
    const ctx = freeContext(doc, id);
    if (!ctx) return;
    const f0 = ctx.frame;
    const left0 = frameLeft(f0, ctx.section.w);
    const c0 = { x: left0 + f0.w / 2, y: frameTop(f0, ctx.section.h) + f0.h / 2 };
    const sxDir = dir.includes('e') ? 1 : dir.includes('w') ? -1 : 0;
    const syDir = dir.includes('s') ? 1 : dir.includes('n') ? -1 : 0;
    const corner = sxDir !== 0 && syDir !== 0;
    const keepRatioDefault = corner && ['decoration', 'image', 'icon'].includes(ctx.node.type);
    const ratio = f0.w / f0.h;
    const sx = e.clientX, sy = e.clientY;

    run((ev) => {
      const d = rotatePoint({ x: (ev.clientX - sx) / ctx.zoom, y: (ev.clientY - sy) / ctx.zoom }, { x: 0, y: 0 }, -f0.rotation);
      let w = Math.max(8, f0.w + sxDir * d.x);
      let h = Math.max(8, f0.h + syDir * d.y);
      if (keepRatioDefault !== ev.shiftKey && corner) {
        if (Math.abs(d.x) * (1 / ratio) > Math.abs(d.y)) h = w / ratio;
        else w = h * ratio;
      }
      // o lado oposto fica fixo: desloca o centro metade da variação, no eixo do elemento
      const shift = rotatePoint({ x: (sxDir * (w - f0.w)) / 2, y: (syDir * (h - f0.h)) / 2 }, { x: 0, y: 0 }, f0.rotation);
      const c = { x: c0.x + shift.x, y: c0.y + shift.y };
      // tamanho escolhido à mão: deixa de seguir a largura da secção / a altura do conteúdo
      const next: Frame = withTop(withLeft({ ...fixedFrame(f0), w, h }, c.x - w / 2, ctx.section.w), c.y - h / 2, ctx.section.h);
      setFrame(store.getState().ydoc, id, ctx.breakpoint, next);
      setFeedback({ ...EMPTY, label: { x: ctx.section.x + c.x - w / 2, y: ctx.section.y + c.y + h / 2 + 8, text: `${Math.round(w)} × ${Math.round(h)}` } });
    }, () => {});
  }, [store, run]); // eslint-disable-line react-hooks/exhaustive-deps

  const startFreeRotate = useCallback((_e: React.PointerEvent, id: string) => {
    const { doc } = store.getState();
    const ctx = freeContext(doc, id);
    const board = artboard();
    if (!ctx || !board) return;
    const f0 = ctx.frame;
    const a = board.getBoundingClientRect();
    const cx = a.left + (ctx.section.x + frameLeft(f0, ctx.section.w) + f0.w / 2) * ctx.zoom;
    const cy = a.top + (ctx.section.y + frameTop(f0, ctx.section.h) + f0.h / 2) * ctx.zoom;

    run((ev) => {
      let deg = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
      else for (const m of [0, 90, 180, 270, 360, -90]) if (Math.abs(deg - m) < 3) deg = m;
      deg = ((deg % 360) + 540) % 360 - 180;
      setFrame(store.getState().ydoc, id, ctx.breakpoint, { ...f0, rotation: deg });
      setFeedback({ ...EMPTY, label: { x: ctx.section.x + frameLeft(f0, ctx.section.w), y: ctx.section.y + frameTop(f0, ctx.section.h) + f0.h + 8, text: `${Math.round(deg)}°` } });
    }, () => {});
  }, [store, run]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Reordenar no fluxo (inclui secções, pela etiqueta). */
  const startFlowMove = useCallback((e: React.PointerEvent | PointerEvent, id: string) => {
    const board = artboard();
    const node = store.getState().doc.nodes[id];
    if (!board || !node) return;
    const sx = e.clientX, sy = e.clientY;
    let dragging = false;
    let target: DropTarget | null = null;
    let frame = 0;
    const el = nodeEl(board, id);

    run((ev) => {
      if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
      if (!dragging) {
        dragging = true;
        if (el) el.style.opacity = '0.35';
      }
      cancelAnimationFrame(frame);
      const x = ev.clientX, y = ev.clientY;
      frame = requestAnimationFrame(() => {
        const st = store.getState();
        target = findDropTarget(st.doc, board, st.zoom, x, y, node.type, [id]);
        setFeedback({ ...EMPTY, drop: target?.indicator ?? null, ghost: { x, y, text: node.name || labelOf(node) } });
      });
    }, () => {
      cancelAnimationFrame(frame);
      if (el) el.style.opacity = '';
      if (dragging && target) moveNode(store.getState().ydoc, id, target.parentId, target.index);
      if (!dragging && store.getState().selection.length > 1) store.getState().select([id]);
    });
  }, [store, run, artboard]);

  /** Largura (e altura, quando faz sentido) de um elemento no fluxo, no breakpoint atual. */
  const startFlowResize = useCallback((e: React.PointerEvent, id: string, dir: HandleDir) => {
    const board = artboard();
    if (!board) return;
    const { zoom, breakpoint } = store.getState();
    const r0 = measureNode(board, id, zoom);
    const parentEl = nodeEl(board, id)?.parentElement;
    if (!r0 || !parentEl) return;
    const maxW = measure(board, parentEl, zoom).w;
    const sx = e.clientX, sy = e.clientY;
    run((ev) => {
      const patch: Record<string, unknown> = {};
      if (dir.includes('e') || dir.includes('w')) {
        const dx = ((ev.clientX - sx) / zoom) * (dir.includes('e') ? 1 : -1);
        // elementos centrados crescem para os dois lados: o dobro do movimento
        const w = Math.round(Math.min(maxW, Math.max(16, r0.w + dx * 2)));
        patch.width = w >= maxW - 1 ? '100%' : w;
      }
      if (dir.includes('s')) patch.height = Math.round(Math.max(8, r0.h + (ev.clientY - sy) / zoom));
      setStyle(store.getState().ydoc, [id], breakpoint, patch);
      const label = [patch.width !== undefined ? (patch.width === '100%' ? '100%' : `${patch.width}px`) : null, patch.height !== undefined ? `${patch.height}px` : null].filter(Boolean).join(' × ');
      setFeedback({ ...EMPTY, label: { x: r0.x, y: r0.y + r0.h + 8, text: label } });
    }, () => {});
  }, [store, run, artboard]);

  /** Largar um elemento novo vindo do painel. */
  const startInsertDrag = useCallback((e: PointerEvent, insert: DragInsert, onDrop: (target: DropTarget | null, free: { sectionId: string; x: number; y: number } | null) => void) => {
    store.getState().setDragInsert(insert);
    const sx = e.clientX, sy = e.clientY;
    let dragging = false;
    let target: DropTarget | null = null;
    let free: { sectionId: string; x: number; y: number } | null = null;
    let frame = 0;

    run((ev) => {
      if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
      dragging = true;
      cancelAnimationFrame(frame);
      const x = ev.clientX, y = ev.clientY;
      frame = requestAnimationFrame(() => {
        const board = artboard();
        const st = store.getState();
        target = null;
        free = null;
        const a = board?.getBoundingClientRect();
        const over = board && a && x >= a.left && x <= a.right && y >= a.top && y <= a.bottom;
        if (over && board) {
          if (insert.free) {
            const hit = document.elementsFromPoint(x, y).map((n) => (n as HTMLElement).closest<HTMLElement>('.inv-section')).find(Boolean);
            if (hit) {
              const sectionId = hit.dataset.nodeId!;
              const r = measure(board, hit, st.zoom);
              free = { sectionId, x: (x - a.left) / st.zoom - r.x, y: (y - a.top) / st.zoom - r.y };
            }
          } else {
            target = findDropTarget(st.doc, board, st.zoom, x, y, insert.type);
          }
        }
        setFeedback({ ...EMPTY, drop: target?.indicator ?? null, ghost: { x, y, text: insert.label } });
      });
    }, () => {
      cancelAnimationFrame(frame);
      if (dragging) onDrop(target, free);
      else onDrop(null, null); // toque sem arrasto: inserção por omissão
      store.getState().setDragInsert(null);
    });
  }, [store, run, artboard]);

  return { feedback, startFreeMove, startFreeResize, startFreeRotate, startFlowMove, startFlowResize, startInsertDrag, isDragging: () => active.current };
}

/** Interagir com a tela tira o foco aos campos do inspetor (grava o valor e liberta os atalhos). */
export function blurFields() {
  const el = document.activeElement as HTMLElement | null;
  if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) el.blur();
}

export function labelOf(n: Node): string {
  const names: Record<Node['type'], string> = {
    section: 'Secção', calendar: 'Calendário',
          container: 'Contentor', text: 'Texto', image: 'Imagem', decoration: 'Decoração', shape: 'Forma',
    button: 'Botão', divider: 'Divisor', spacer: 'Espaço', countdown: 'Contagem', map: 'Mapa', rsvp: 'Confirmação',
    video: 'Vídeo', gallery: 'Galeria', icon: 'Ícone', lottie: 'Animação', guestbook: 'Felicitações',
    program: 'Programa', gifts: 'Presentes', statements: 'Declarações',
  };
  return names[n.type];
}

export const canHaveChildren = (n: Node | undefined) => !!n && isContainer(n);
