// Camada por cima da tela: seleção, pegas, guias e indicadores. As coordenadas chegam
// em px do convite (relativas à prancheta) e são convertidas para px de ecrã com o zoom.
import { useLayoutEffect, useReducer, type CSSProperties } from 'react';
import { LuGripVertical, LuPlus } from 'react-icons/lu';
import type { Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { resolveFrame } from '../../documento/responsive';
import { sectionOf } from '../state/ops';
import { useEditor } from '../state/store';
import { effectiveFrame, frameBox, measureNode, type Rect } from './geometry';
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
  const [, remeasure] = useReducer((n: number) => n + 1, 0);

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
                  if (e.button !== 0 || e.shiftKey) return;
                  e.stopPropagation();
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
