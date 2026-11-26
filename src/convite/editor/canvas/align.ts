// Alinhar e distribuir a seleção (como no Figma).
//
// Elementos livres: um só alinha-se à secção (e a âncora passa a ser esse lado, para continuar
// no sítio quando a secção muda de largura); vários alinham-se entre si. Distribuir deixa o
// mesmo espaço entre três ou mais. Elementos no fluxo: alinham-se dentro do contentor
// (alignSelf), e os textos também alinham as linhas.
import type { Frame, Node, Style } from '../../documento/schema';
import { resolveFrame, resolveStyle } from '../../documento/responsive';
import { sectionOf, setFrame, setStyle, transactLocal } from '../state/ops';
import type { EditorState } from '../state/store';
import { effectiveFrame, frameLeft, frameTop, measureNode, withLeft, withTop, type Rect } from './geometry';

export type AlignKind = 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom';

const artboard = () => document.querySelector<HTMLElement>('.ed .ed-artboard');

interface FreeItem { id: string; frame: Frame; eff: Frame; section: Rect; box: Rect }

/** Elementos livres da seleção, medidos na tela (px do convite, relativos à prancheta). */
function freeItems(st: EditorState): FreeItem[] {
  const board = artboard();
  if (!board) return [];
  const out: FreeItem[] = [];
  for (const id of st.selection) {
    const n = st.doc.nodes[id];
    if (!n || n.locked || n.position !== 'free' || !n.frame) continue;
    const sec = sectionOf(st.doc, id);
    const section = sec ? measureNode(board, sec, st.zoom) : null;
    if (!section) continue;
    const frame = resolveFrame(n.frame, st.breakpoint);
    const eff = effectiveFrame(frame, section.w, measureNode(board, id, st.zoom)?.h);
    out.push({ id, frame, eff, section, box: { x: section.x + frameLeft(eff, section.w), y: section.y + frameTop(eff, section.h), w: eff.w, h: eff.h } });
  }
  return out;
}

/** Grava a nova posição (em coordenadas da prancheta) mantendo o resto do frame. */
function place(st: EditorState, it: FreeItem, x: number | null, y: number | null, anchor?: Partial<Frame>) {
  let f: Frame = { ...it.eff, ...anchor };
  if (x !== null) f = withLeft(f, x - it.section.x, it.section.w);
  if (y !== null) f = withTop(f, y - it.section.y, it.section.h);
  // só a posição muda: "largura da secção" e "altura pelo conteúdo" ficam como estavam
  setFrame(st.ydoc, it.id, st.breakpoint, { ...it.frame, anchorX: f.anchorX, anchorY: f.anchorY, x: f.x, y: f.y });
}

const HORIZONTAL = new Set<AlignKind>(['left', 'hcenter', 'right']);

function flowAlign(st: EditorState, kind: AlignKind) {
  const self = ({ left: 'start', hcenter: 'center', right: 'end', top: 'start', vcenter: 'center', bottom: 'end' } as const)[kind];
  const text = ({ left: 'left', hcenter: 'center', right: 'right' } as Record<string, Style['textAlign']>)[kind];
  for (const id of st.selection) {
    const n = st.doc.nodes[id];
    if (!n || n.locked || n.position === 'free' || !n.parent) continue;
    const parent = st.doc.nodes[n.parent];
    if (!parent) continue;
    const row = (resolveStyle(parent.style, st.breakpoint).direction ?? 'column').startsWith('row');
    // numa coluna alinha-se na horizontal; numa linha, na vertical
    if (row !== HORIZONTAL.has(kind)) {
      setStyle(st.ydoc, [id], st.breakpoint, { alignSelf: self });
    }
    if (n.type === 'text' && text) setStyle(st.ydoc, [id], st.breakpoint, { textAlign: text });
  }
}

export function alignSelection(st: EditorState, kind: AlignKind) {
  const items = freeItems(st);
  transactLocal(st.ydoc, () => {
    flowAlign(st, kind);
    if (items.length === 0) return;
    const h = HORIZONTAL.has(kind);
    if (items.length === 1) {
      // um só: à secção, com a âncora desse lado
      const it = items[0];
      if (h && it.frame.stretch) return;
      if (kind === 'left') place(st, it, it.section.x, null, { anchorX: 'left' });
      if (kind === 'hcenter') place(st, it, it.section.x + (it.section.w - it.box.w) / 2, null, { anchorX: 'center' });
      if (kind === 'right') place(st, it, it.section.x + it.section.w - it.box.w, null, { anchorX: 'right' });
      if (kind === 'top') place(st, it, null, it.section.y, { anchorY: 'top' });
      if (kind === 'vcenter') place(st, it, null, it.section.y + (it.section.h - it.box.h) / 2);
      if (kind === 'bottom') place(st, it, null, it.section.y + it.section.h - it.box.h, { anchorY: 'bottom' });
      return;
    }
    const minX = Math.min(...items.map((i) => i.box.x));
    const maxX = Math.max(...items.map((i) => i.box.x + i.box.w));
    const minY = Math.min(...items.map((i) => i.box.y));
    const maxY = Math.max(...items.map((i) => i.box.y + i.box.h));
    for (const it of items) {
      if (h && it.frame.stretch) continue;
      if (kind === 'left') place(st, it, minX, null);
      if (kind === 'hcenter') place(st, it, (minX + maxX) / 2 - it.box.w / 2, null);
      if (kind === 'right') place(st, it, maxX - it.box.w, null);
      if (kind === 'top') place(st, it, null, minY);
      if (kind === 'vcenter') place(st, it, null, (minY + maxY) / 2 - it.box.h / 2);
      if (kind === 'bottom') place(st, it, null, maxY - it.box.h);
    }
  });
}

/** O mesmo espaço entre três ou mais elementos livres (os das pontas ficam onde estão). */
export function distributeSelection(st: EditorState, axis: 'h' | 'v') {
  const items = freeItems(st).filter((i) => axis === 'v' || !i.frame.stretch);
  if (items.length < 3) return;
  const pos = (r: Rect) => (axis === 'h' ? r.x : r.y);
  const size = (r: Rect) => (axis === 'h' ? r.w : r.h);
  const sorted = [...items].sort((a, b) => pos(a.box) + size(a.box) / 2 - (pos(b.box) + size(b.box) / 2));
  const start = pos(sorted[0].box);
  const end = Math.max(...sorted.map((i) => pos(i.box) + size(i.box)));
  const gap = (end - start - sorted.reduce((t, i) => t + size(i.box), 0)) / (sorted.length - 1);
  transactLocal(st.ydoc, () => {
    let cur = start;
    for (const it of sorted) {
      if (axis === 'h') place(st, it, cur, null);
      else place(st, it, null, cur);
      cur += size(it.box) + gap;
    }
  });
}

/** O que a seleção permite: alinhar (algum elemento que não seja secção) e distribuir (3+ livres). */
export function alignAbility(st: EditorState) {
  const nodes = st.selection.map((id) => st.doc.nodes[id]).filter((n): n is Node => !!n && !n.locked && n.type !== 'section');
  const free = nodes.filter((n) => n.position === 'free').length;
  return { align: nodes.length > 0, distribute: free >= 3 };
}
