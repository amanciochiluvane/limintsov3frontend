// Camada por cima da tela: seleção, pegas, guias e indicadores. As coordenadas chegam
// em px do convite (relativas à prancheta) e são convertidas para px de ecrã com o zoom.
import { useEffect, useLayoutEffect, useReducer, useState, type CSSProperties } from 'react';
import { LuGripVertical, LuPlus } from 'react-icons/lu';
import type { Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { resolveFrame } from '../../documento/responsive';
import { sectionOf } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { effectiveFrame, frameBox, measureNode, partAt, type Rect } from './geometry';
import { labelOf, type DragFeedback, type HandleDir } from './useDrag';

interface Props {
  artboard: () => HTMLElement | null;
  offset: number;
  feedback: DragFeedback;
  onFreeMove: (e: React.PointerEvent, id: string) => void;
  onFreeResize: (e: React.PointerEvent, id: string, dir: HandleDir) => void;
  onFreeRotate: (e: React.PointerEvent, id: string) => void;
  onFlowMove: (e: React.PointerEvent, id: string) => void;
  onFlowResize: (e: React.PointerEvent, id: string, dir: HandleDir) => void;
  onEditText: (id: string) => void;
  onAddSectionAfter: (sectionId: string) => void;
  version: number; // muda quando a tela volta a ser desenhada (força nova medição)
}

interface Box { id: string; rect: Rect; rotation: number; node: Node }

const HANDLES: { dir: HandleDir; x: number; y: number; cursor: string }[] = [
  { dir: 'nw', x: 0, y: 0, cursor: 'nwse-resize' }, { dir: 'n', x: 0.5, y: 0, cursor: 'ns-resize' },
  { dir: 'ne', x: 1, y: 0, cursor: 'nesw-resize' }, { dir: 'e', x: 1, y: 0.5, cursor: 'ew-resize' },
  { dir: 'se', x: 1, y: 1, cursor: 'nwse-resize' }, { dir: 's', x: 0.5, y: 1, cursor: 'ns-resize' },
  { dir: 'sw', x: 0, y: 1, cursor: 'nesw-resize' }, { dir: 'w', x: 0, y: 0.5, cursor: 'ew-resize' },
];

const HEIGHT_TYPES = new Set<Node['type']>(['spacer', 'shape', 'map', 'video', 'image']);

export function Overlay(p: Props) {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const hoverId = useEditor((s) => s.hoverId);
  const zoom = useEditor((s) => s.zoom);
  const bp = useEditor((s) => s.breakpoint);
  const editingTextId = useEditor((s) => s.editingTextId);
  const peers = useEditor((s) => s.peers);
  const select = useEditor((s) => s.select);
  const store = useEditorStore();
  const openPart = (id: string, part: string) => {
    const st = store.getState();
    st.setActivePart({ id, part });
    st.setInspectorTab('style');
    if (!st.rightOpen && window.matchMedia('(min-width: 901px)').matches) st.setRightOpen(true);
  };
  const [, remeasure] = useReducer((n: number) => n + 1, 0);
  const alt = useAltKey();

  // medições dependem do DOM já desenhado
  useLayoutEffect(() => { remeasure(); }, [doc, selection, hoverId, zoom, bp, p.version, peers]);

  const board = p.artboard();
  const boxOf = (id: string): Box | null => {
    if (!board) return null;
    const node = doc.nodes[id];
    if (!node) return null;
    if (node.position === 'free' && node.frame) {
      const sec = sectionOf(doc, id);
      const s = sec ? measureNode(board, sec, zoom) : null;
      if (!s) return null;
      const f = effectiveFrame(resolveFrame(node.frame, bp), s.w, measureNode(board, id, zoom)?.h);
      return { id, node, rotation: f.rotation, rect: frameBox(f, s) };
    }
    const r = measureNode(board, id, zoom);
    return r ? { id, node, rotation: 0, rect: r } : null;
  };

  const z = (v: number) => v * zoom;
  const place = (r: Rect, rotation = 0): CSSProperties => ({
    left: p.offset + z(r.x), top: p.offset + z(r.y), width: z(r.w), height: z(r.h),
    transform: rotation ? `rotate(${rotation}deg)` : undefined,
  });

  const selected = selection.map(boxOf).filter((b): b is Box => !!b);
  const hover = hoverId && !selection.includes(hoverId) ? boxOf(hoverId) : null;
  const single = selected.length === 1 ? selected[0] : null;
  const fb = p.feedback;
  const dragging = !!(fb.ghost || fb.label || fb.guides.length || fb.drop);

  // Alt: distâncias do selecionado ao elemento debaixo do ponteiro (ou ao contentor onde está)
  let measures: { target: Rect; lines: DistLine[] } | null = null;
  if (alt && single && !dragging && !editingTextId) {
    const targetId = hoverId && hoverId !== single.id ? hoverId : single.node.parent;
    const t = targetId ? boxOf(targetId) : null;
    if (t) measures = { target: t.rect, lines: distances(single.rect, t.rect) };
  }

  return (
    <div className="ed-overlay">
      {hover && <div className="ed-hover-box" style={place(hover.rect, hover.rotation)} />}

      {/* o que as outras pessoas têm selecionado, com a cor e o nome de cada uma */}
      {peers.flatMap((peer) => peer.selection.map(boxOf).filter((b): b is Box => !!b).map((b, i) => (
        <div key={`${peer.clientId}-${b.id}`} className="ed-peer-box" style={{ ...place(b.rect, b.rotation), ['--peer' as string]: peer.color }}>
          {i === 0 && <span className="ed-peer-tag">{peer.name}</span>}
        </div>
      )))}

      {selected.map((b) => {
        const container = isContainer(b.node);
        const editing = editingTextId === b.id;
        const locked = !!b.node.locked;
        const free = b.node.position === 'free';
        return (
          <div key={b.id} className={`ed-sel-box${b.node.type === 'section' ? ' section' : ''}${selected.length > 1 ? ' multi' : ''}`} style={place(b.rect, b.rotation)}>
            {/* corpo arrastável só em elementos sem filhos: num contentor o clique tem de chegar aos filhos */}
            {!container && !editing && !locked && (
              <div
                className={`ed-sel-body${free ? '' : ' flow'}`}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  // Shift (ou Ctrl) num selecionado tira-o da seleção, como no Figma
                  if (e.shiftKey || e.ctrlKey || e.metaKey) { select([b.id], true); return; }
                  if (b.node.type === 'rsvp' || b.node.type === 'guestbook') {
                    const part = partAt(e.clientX, e.clientY, b.id);
                    if (part) openPart(b.id, part);
                  }
                  if (free) p.onFreeMove(e, b.id);
                  else p.onFlowMove(e, b.id);
                }}
                onDoubleClick={() => b.node.type === 'text' && p.onEditText(b.id)}
              />
            )}
            {single && !editing && (
              <div
                className="ed-sel-tag"
                style={b.rotation ? { transform: `rotate(${-b.rotation}deg)`, transformOrigin: '0 100%' } : undefined}
                onPointerDown={(e) => {
                  if (locked || e.button !== 0) return;
                  e.stopPropagation();
                  if (free) p.onFreeMove(e, b.id);
                  else p.onFlowMove(e, b.id);
                }}
              >
                {!locked && <LuGripVertical size={12} />} {b.node.name || labelOf(b.node)}
              </div>
            )}
            {single && !editing && !locked && free &&
              HANDLES.map((h) => (
                <span key={h.dir} className="ed-handle" style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%`, cursor: h.cursor }} onPointerDown={(e) => { e.stopPropagation(); p.onFreeResize(e, b.id, h.dir); }} />
              ))}
            {single && !editing && !locked && free && (
              <span className="ed-handle rot" style={{ left: '50%', top: -26 }} title="Rodar" onPointerDown={(e) => { e.stopPropagation(); p.onFreeRotate(e, b.id); }} />
            )}
            {single && !editing && !locked && !free && b.node.type !== 'section' &&
              HANDLES.filter((h) => h.dir === 'e' || h.dir === 'w' || (h.dir === 's' && HEIGHT_TYPES.has(b.node.type))).map((h) => (
                <span key={h.dir} className="ed-handle" style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%`, cursor: h.cursor }} onPointerDown={(e) => { e.stopPropagation(); p.onFlowResize(e, b.id, h.dir); }} />
              ))}
          </div>
        );
      })}

      {/* botão "+ secção" por baixo da secção selecionada */}
      {single && single.node.type === 'section' && (
        <button
          className="ed-add-section show"
          style={{ top: p.offset + z(single.rect.y + single.rect.h), left: p.offset + z(single.rect.x + single.rect.w / 2) }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => p.onAddSectionAfter(single.id)}
        >
          <LuPlus size={13} /> Secção
        </button>
      )}

      {measures && (
        <>
          <div className="ed-dist-target" style={place(measures.target)} />
          {measures.lines.map((l, i) => {
            const v = l.axis === 'v';
            const len = l.to - l.from;
            return (
              <div key={i} className={`ed-dist ${l.axis}`} style={v
                ? { left: p.offset + z(l.at), top: p.offset + z(l.from), height: z(len) }
                : { top: p.offset + z(l.at), left: p.offset + z(l.from), width: z(len) }}>
                <span>{Math.round(len)}</span>
              </div>
            );
          })}
        </>
      )}

      {fb.guides.map((g, i) =>
        g.axis === 'v'
          ? <div key={i} className="ed-guide v" style={{ left: p.offset + z(g.pos), top: p.offset + z(g.from), height: z(g.to - g.from) }} />
          : <div key={i} className="ed-guide h" style={{ top: p.offset + z(g.pos), left: p.offset + z(g.from), width: z(g.to - g.from) }} />
      )}
      {fb.drop?.kind === 'line' && (
        <div className="ed-drop-line" style={fb.drop.vertical
          ? { left: p.offset + z(fb.drop.x) - 1.5, top: p.offset + z(fb.drop.y), width: 3, height: z(fb.drop.length) }
          : { left: p.offset + z(fb.drop.x), top: p.offset + z(fb.drop.y) - 1.5, height: 3, width: z(fb.drop.length) }} />
      )}
      {fb.drop?.kind === 'box' && <div className="ed-drop-box" style={place(fb.drop.rect)} />}
      {fb.label && <div className="ed-measure" style={{ left: p.offset + z(fb.label.x), top: p.offset + z(fb.label.y) }}>{fb.label.text}</div>}
      {fb.ghost && <div className="ed-drag-ghost" style={{ left: fb.ghost.x, top: fb.ghost.y }}>{fb.ghost.text}</div>}
    </div>
  );
}

/** Alt carregado (e não a escrever num campo). */
function useAltKey() {
  const [alt, setAlt] = useState(false);
  useEffect(() => {
    const typing = (t: EventTarget | null) => { const el = t as HTMLElement | null; return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)); };
    const down = (e: KeyboardEvent) => {
      if (e.key !== 'Alt' || typing(e.target)) return;
      e.preventDefault(); // o Firefox abriria a barra de menus
      setAlt(true);
    };
    const up = (e: KeyboardEvent) => { if (e.key === 'Alt') setAlt(false); };
    const off = () => setAlt(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', off);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', off); };
  }, []);
  return alt;
}

/** Linha de medida: eixo da linha ('h' = horizontal), posição no outro eixo e extremos. */
export interface DistLine { axis: 'h' | 'v'; at: number; from: number; to: number }

/**
 * Distâncias entre dois retângulos. Separados: o espaço entre eles. Sobrepostos (um dentro do
 * outro, ou meio fora): a distância entre as bordas do mesmo lado, nos dois eixos.
 */
export function distances(a: Rect, b: Rect): DistLine[] {
  const out: DistLine[] = [];
  const push = (l: DistLine) => { if (l.to - l.from >= 0.5) out.push(l); };
  const sepX = a.x + a.w <= b.x || b.x + b.w <= a.x;
  const sepY = a.y + a.h <= b.y || b.y + b.h <= a.y;
  // a meio da parte comum, ou a meio do selecionado quando não há
  const atY = sepY ? a.y + a.h / 2 : (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2;
  const atX = sepX ? a.x + a.w / 2 : (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2;
  if (sepX || sepY) {
    if (a.x + a.w <= b.x) push({ axis: 'h', at: atY, from: a.x + a.w, to: b.x });
    else if (b.x + b.w <= a.x) push({ axis: 'h', at: atY, from: b.x + b.w, to: a.x });
    if (a.y + a.h <= b.y) push({ axis: 'v', at: atX, from: a.y + a.h, to: b.y });
    else if (b.y + b.h <= a.y) push({ axis: 'v', at: atX, from: b.y + b.h, to: a.y });
    return out;
  }
  const edges = (p: number, q: number) => ({ from: Math.min(p, q), to: Math.max(p, q) });
  push({ axis: 'h', at: atY, ...edges(a.x, b.x) });
  push({ axis: 'h', at: atY, ...edges(a.x + a.w, b.x + b.w) });
  push({ axis: 'v', at: atX, ...edges(a.y, b.y) });
  push({ axis: 'v', at: atX, ...edges(a.y + a.h, b.y + b.h) });
  return out;
}
