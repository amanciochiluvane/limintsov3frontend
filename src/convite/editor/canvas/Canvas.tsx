// Tela do editor: prancheta com a largura do aparelho escolhido, zoom (ajuste automático,
// Ctrl+roda, pinça) e todas as interações de seleção e arrasto.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Breakpoint, NodeOf } from '../../documento/schema';
import { BREAKPOINT_CANVAS } from '../../documento/schema';
import { InviteRenderer, type Common } from '../../render/InviteRenderer';
import { insertSubtree } from '../state/insert';
import { SECTION_PRESETS } from '../library/sections';
import { useEditor, useEditorStore } from '../state/store';
import { measure } from './geometry';
import { Overlay } from './Overlay';
import { InlineTextEditor } from './TextEditor';
import { blurFields, useDrag } from './useDrag';

const PAD = 56;
/** Altura do ecrã simulado (para "100vh" e para a altura mínima da prancheta). */
const DEVICE_HEIGHT: Record<Breakpoint, number> = { desktop: 800, tablet: 1180, mobile: 844 };
const DEVICE_LABEL: Record<Breakpoint, string> = { desktop: 'Computador', tablet: 'Tablet', mobile: 'Telemóvel' };

export function Canvas() {
  const store = useEditorStore();
  const doc = useEditor((s) => s.doc);
  const bp = useEditor((s) => s.breakpoint);
  const zoom = useEditor((s) => s.zoom);
  const fitZoom = useEditor((s) => s.fitZoom);
  const context = useEditor((s) => s.context);
  const editingTextId = useEditor((s) => s.editingTextId);

  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const artboard = useCallback(() => artboardRef.current, []);
  const [boardH, setBoardH] = useState(DEVICE_HEIGHT[bp]);
  const [version, setVersion] = useState(0);
  const drag = useDrag({ store, artboard });

  const boardW = BREAKPOINT_CANVAS[bp];

  // ajuste automático do zoom à largura disponível
  useLayoutEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !fitZoom) return;
    const fit = () => {
      const z = Math.min(1, Math.max(0.15, (vp.clientWidth - PAD * 2) / boardW));
      store.getState().setZoom(Math.round(z * 100) / 100, true);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(vp);
    return () => ro.disconnect();
  }, [fitZoom, boardW, store]);

  // altura real do convite (para o tamanho da área de scroll) e nova medição das sobreposições
  useLayoutEffect(() => {
    const el = artboardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setBoardH(el.offsetHeight);
      setVersion((v) => v + 1);
    });
    ro.observe(el);
    const onLoad = () => setVersion((v) => v + 1);
    el.addEventListener('load', onLoad, true); // imagens a carregar mudam medidas
    return () => { ro.disconnect(); el.removeEventListener('load', onLoad, true); };
  }, []);

  // centrar um nó no ecrã (depois de inserir, ao clicar nas camadas...)
  useEffect(() => {
    store.setState({
      revealNode: (id) => {
        const vp = viewportRef.current;
        const board = artboardRef.current;
        const el = board?.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
        if (!vp || !board || !el) return;
        const r = measure(board, el, store.getState().zoom);
        const z = store.getState().zoom;
        const top = PAD + r.y * z - vp.clientHeight / 2 + (r.h * z) / 2;
        vp.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      },
    });
  }, [store]);

  // secção mais visível (destino por omissão de novos elementos)
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const board = artboardRef.current;
        if (!board) return;
        const mid = vp.getBoundingClientRect().top + vp.clientHeight / 2;
        let best: string | null = null;
        for (const el of board.querySelectorAll<HTMLElement>('.inv-section')) {
          const r = el.getBoundingClientRect();
          if (r.top <= mid && r.bottom >= mid) { best = el.dataset.nodeId ?? null; break; }
          if (!best && r.top > mid) best = el.dataset.nodeId ?? null;
        }
        if (best !== store.getState().visibleSectionId) store.getState().setVisibleSection(best);
      });
    };
    update();
    vp.addEventListener('scroll', update, { passive: true });
    return () => { vp.removeEventListener('scroll', update); cancelAnimationFrame(raf); };
  }, [store, doc.root, bp]);

  // zoom com Ctrl/Cmd + roda (inclui o gesto de pinça dos trackpads), centrado no ponteiro
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomAround(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01));
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const zoomAround = (clientX: number, clientY: number, factor: number) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const z0 = store.getState().zoom;
    const z1 = Math.min(4, Math.max(0.1, z0 * factor));
    const r = vp.getBoundingClientRect();
    // ponto do convite sob o ponteiro mantém-se no mesmo sítio do ecrã
    const px = (vp.scrollLeft + clientX - r.left - PAD) / z0;
    const py = (vp.scrollTop + clientY - r.top - PAD) / z0;
    store.getState().setZoom(z1);
    requestAnimationFrame(() => {
      vp.scrollLeft = px * z1 + PAD - (clientX - r.left);
      vp.scrollTop = py * z1 + PAD - (clientY - r.top);
    });
  };

  // pinça com dois dedos (tablet/telemóvel)
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number } | null>(null);
  const onTouchPointer = (e: React.PointerEvent, phase: 'down' | 'move' | 'up') => {
    if (e.pointerType !== 'touch') return;
    if (phase === 'up') { touches.current.delete(e.pointerId); if (touches.current.size < 2) pinch.current = null; return; }
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 2) {
      const [a, b] = [...touches.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (phase === 'move' && pinch.current) zoomAround((a.x + b.x) / 2, (a.y + b.y) / 2, dist / pinch.current.dist);
      pinch.current = { dist };
    }
  };

  // seleção ao clicar e arrasto imediato de elementos ainda não selecionados
  const onPointerDown = (e: React.PointerEvent) => {
    onTouchPointer(e, 'down');
    blurFields();
    if (e.button !== 0 || touches.current.size > 1) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-node-id]');
    const st = store.getState();
    if (!target) { st.select([]); return; }
    if (st.editingTextId && target.dataset.nodeId === st.editingTextId) return;
    const id = target.dataset.nodeId!;
    const node = st.doc.nodes[id];
    if (!node) return;
    if (e.shiftKey || e.metaKey || e.ctrlKey) { st.select([id], true); return; }
    st.select([id]);
    if (node.locked || node.type === 'section' || node.type === 'container') return;
    if (node.position === 'free') drag.startFreeMove(e, id);
    else drag.startFlowMove(e, id);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    onTouchPointer(e, 'move');
    if (drag.isDragging() || e.pointerType === 'touch') return;
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-node-id]')?.dataset.nodeId ?? null;
    if (id !== store.getState().hoverId) store.getState().setHover(id);
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-node-id]')?.dataset.nodeId;
    if (id && store.getState().doc.nodes[id]?.type === 'text') startEditing(id);
  };

  const startEditing = (id: string) => {
    const n = store.getState().doc.nodes[id];
    if (!n || n.locked) return;
    store.getState().select([id]);
    store.getState().setEditingText(id);
  };

  // arrasto vindo do painel "Adicionar" (ou toque: inserção por omissão)
  useEffect(() => {
    store.setState({
      beginInsertDrag: (e, insert) => {
        drag.startInsertDrag(e, insert, (target, free) => {
          const sub = insert.build();
          if (!insert.free) {
            if (target) insertSubtree(store, sub, { parentId: target.parentId, index: target.index });
            else insertSubtree(store, sub);
            return;
          }
          if (!free) { insertSubtree(store, sub, { free: { y: 40 } }); return; }
          const root = sub.nodes[sub.rootId];
          const w = typeof root.style.desktop.width === 'number' ? root.style.desktop.width : 160;
          const h = typeof root.style.desktop.height === 'number' ? root.style.desktop.height : 160;
          const sectionEl = artboardRef.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(free.sectionId)}"]`);
          const sectionW = sectionEl?.offsetWidth ?? BREAKPOINT_CANVAS[store.getState().breakpoint];
          const right = free.x > sectionW / 2;
          insertSubtree(store, sub, {
            parentId: free.sectionId,
            free: {
              y: free.y - h / 2,
              frame: {
                anchorX: right ? 'right' : 'left',
                x: Math.round(right ? sectionW - free.x - w / 2 : free.x - w / 2),
                y: Math.round(free.y - h / 2), w, h, rotation: 0, z: 2,
              },
            },
          });
        });
      },
    });
  }, [store, drag.startInsertDrag]);

  const textEditor = useCallback((node: NodeOf<'text'>, attrs: Common) => <InlineTextEditor node={node} attrs={attrs} />, []);

  const boardStyle = {
    width: boardW,
    transform: `translate(${PAD}px, ${PAD}px) scale(${zoom})`,
    '--inv-vh': `${DEVICE_HEIGHT[bp] / 100}px`,
    '--ed-board-min-h': `${DEVICE_HEIGHT[bp]}px`,
  } as CSSProperties;

  return (
    <div
      className="ed-canvas"
      ref={viewportRef}
      onPointerUp={(e) => onTouchPointer(e, 'up')}
      onPointerCancel={(e) => onTouchPointer(e, 'up')}
      onPointerDown={(e) => { if (e.target === viewportRef.current || (e.target as HTMLElement).classList.contains('ed-stage')) store.getState().select([]); }}
    >
      <div className="ed-stage" style={{ width: boardW * zoom + PAD * 2, height: boardH * zoom + PAD * 2 }}>
        <div className="ed-artboard-label" style={{ top: PAD - 24, left: PAD }}>{DEVICE_LABEL[bp]} · {boardW}px</div>
        <div
          className="ed-artboard"
          ref={artboardRef}
          style={boardStyle}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerLeave={() => store.getState().setHover(null)}
          onDoubleClick={onDoubleClick}
          onClickCapture={(e) => { if (!(e.target as HTMLElement).closest('.ed-text-editing')) e.preventDefault(); }}
        >
          <InviteRenderer doc={doc} mode="edit" ctx={context} editingTextId={editingTextId} textEditor={textEditor} />
        </div>
        <Overlay
          artboard={artboard}
          offset={PAD}
          feedback={drag.feedback}
          version={version}
          onFreeMove={drag.startFreeMove}
          onFreeResize={drag.startFreeResize}
          onFreeRotate={drag.startFreeRotate}
          onFlowMove={drag.startFlowMove}
          onFlowResize={drag.startFlowResize}
          onEditText={startEditing}
          onAddSectionAfter={(id) => {
            store.getState().select([id]);
            store.getState().setAddTab('sections');
          }}
        />
      </div>
    </div>
  );
}

export { SECTION_PRESETS };
