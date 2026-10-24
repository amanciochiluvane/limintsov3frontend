// Onde entra um elemento novo.
//  - Por toque/clique no painel: a seguir à seleção, dentro do contentor selecionado,
//    ou no fim da secção visível.
//  - Por arrasto: no destino calculado na tela (dropTarget).
import type { Breakpoint, Frame, InviteDoc, Node } from '../../documento/schema';
import { BREAKPOINT_CANVAS, isContainer } from '../../documento/schema';
import { defaultFrame } from '../../documento/factory';
import { insertNodes, sectionOf } from './ops';
import type { EditorStore } from './store';

export interface Subtree { rootId: string; nodes: Record<string, Node> }

function defaultParent(doc: InviteDoc, selection: string[], visibleSection: string | null): { parentId: string; index?: number } | null {
  if (selection.length === 1) {
    const sel = doc.nodes[selection[0]];
    if (sel) {
      if (isContainer(sel)) return { parentId: sel.id };
      if (sel.parent && sel.position === 'flow') {
        const parent = doc.nodes[sel.parent];
        if (parent && isContainer(parent)) return { parentId: parent.id, index: parent.children.indexOf(sel.id) + 1 };
      }
      const sec = sectionOf(doc, sel.id);
      if (sec) return { parentId: sec };
    }
  }
  const sec = visibleSection && doc.nodes[visibleSection] ? visibleSection : doc.root[doc.root.length - 1];
  return sec ? { parentId: sec } : null;
}

/** Frame de um elemento livre novo: centrado na largura e perto do topo visível da secção. */
export function freeFrameFor(bp: Breakpoint, size: { w: number; h: number }, y: number): Frame {
  const maxW = BREAKPOINT_CANVAS[bp] * 0.6;
  const scale = size.w > maxW ? maxW / size.w : 1;
  return { ...defaultFrame(), anchorX: 'center', x: 0, y: Math.max(0, Math.round(y)), w: Math.round(size.w * scale), h: Math.round(size.h * scale), z: 2 };
}

/**
 * Frames por aparelho de um elemento livre novo. Inserido no computador, ganha logo uma
 * posição de telemóvel proporcional (mais pequeno e mais junto à âncora) para não cair
 * por cima do texto; inserido no tablet/telemóvel, essa posição fica para esse aparelho.
 */
export function responsiveFrameFor(frame: Frame, bp: Breakpoint): NonNullable<Node['frame']> {
  if (bp !== 'desktop') return { desktop: frame, [bp]: frame };
  const ratio = BREAKPOINT_CANVAS.mobile / BREAKPOINT_CANVAS.desktop;
  const scale = 0.6;
  return {
    desktop: frame,
    mobile: { ...frame, w: Math.round(frame.w * scale), h: Math.round(frame.h * scale), x: Math.round(frame.x * ratio), y: Math.round(frame.y * 0.85) },
  };
}

export function insertSubtree(
  store: EditorStore,
  sub: Subtree,
  opts: { parentId?: string | null; index?: number; free?: { y: number; frame?: Frame } } = {}
) {
  const st = store.getState();
  const { doc, selection, visibleSectionId, breakpoint } = st;
  const root = sub.nodes[sub.rootId];

  // secções: a seguir à secção da seleção (ou no destino indicado)
  if (root.type === 'section') {
    let index = opts.index;
    if (index === undefined) {
      const sec = selection[0] ? sectionOf(doc, selection[0]) : visibleSectionId;
      index = sec ? doc.root.indexOf(sec) + 1 : doc.root.length;
    }
    insertNodes(st.ydoc, sub.nodes, sub.rootId, null, index);
  } else if (opts.free) {
    const sectionId = opts.parentId ?? (selection[0] ? sectionOf(doc, selection[0]) : null) ?? visibleSectionId ?? doc.root[0];
    if (!sectionId) return;
    const nodes = { ...sub.nodes };
    const w = typeof root.style.desktop.width === 'number' ? root.style.desktop.width : 160;
    const h = typeof root.style.desktop.height === 'number' ? root.style.desktop.height : 160;
    const frame = opts.free.frame ?? freeFrameFor(breakpoint, { w, h }, opts.free.y);
    nodes[sub.rootId] = { ...root, position: 'free', frame: responsiveFrameFor(frame, breakpoint) } as Node;
    insertNodes(st.ydoc, nodes, sub.rootId, sectionId);
  } else {
    const place = opts.parentId !== undefined ? { parentId: opts.parentId!, index: opts.index } : defaultParent(doc, selection, visibleSectionId);
    if (!place) return;
    insertNodes(st.ydoc, sub.nodes, sub.rootId, place.parentId, place.index);
  }

  st.select([sub.rootId]);
  // telemóvel/tablet: o painel "Adicionar" tapa a tela; fecha-se para se ver o elemento novo
  if (typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches) st.setLeftTab(null);
  // deixa o React desenhar antes de levar a tela até ao elemento novo
  requestAnimationFrame(() => store.getState().revealNode(sub.rootId));
}
