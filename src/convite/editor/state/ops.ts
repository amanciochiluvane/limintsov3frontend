// Operações de edição sobre o Y.Doc. Todas correm numa transação com a origem LOCAL,
// que é a que o desfazer acompanha (cada pessoa desfaz só o que fez).
import * as Y from 'yjs';
import type { Breakpoint, Frame, InviteDoc, Node, NodeOf, ResponsiveStyle, SavedStyle, Style, Theme } from '../../documento/schema';
import { BREAKPOINT_CANVAS, isContainer } from '../../documento/schema';
import { cloneSubtree, createNode, defaultFrame, newId } from '../../documento/factory';
import { resolveFrame } from '../../documento/responsive';
import { docRoot, nodeToY, styleMap, type YNode } from './ydoc';

export const LOCAL = Symbol('local-edit');

const tx = (ydoc: Y.Doc, fn: () => void) => ydoc.transact(fn, LOCAL);

/**
 * Agrupa várias operações numa só transação desfazível. Usar sempre esta função em vez de
 * ydoc.transact: uma transação sem a origem LOCAL "engole" as interiores e o desfazer ignora-as.
 */
export const transactLocal = tx;

const getNode = (ydoc: Y.Doc, id: string) => docRoot(ydoc).nodes.get(id);

function childrenArray(ydoc: Y.Doc, parentId: string | null): Y.Array<string> | null {
  if (parentId === null) return docRoot(ydoc).root;
  const p = getNode(ydoc, parentId);
  return (p?.get('children') as Y.Array<string> | undefined) ?? null;
}

function detach(ydoc: Y.Doc, id: string) {
  const m = getNode(ydoc, id);
  if (!m) return;
  const arr = childrenArray(ydoc, (m.get('parent') as string | null) ?? null);
  if (!arr) return;
  const i = arr.toArray().indexOf(id);
  if (i >= 0) arr.delete(i, 1);
}

function collectSubtree(doc: InviteDoc, id: string, out: string[] = []): string[] {
  out.push(id);
  const n = doc.nodes[id];
  if (n && isContainer(n)) n.children.forEach((c) => collectSubtree(doc, c, out));
  return out;
}

/** Insere nós já criados (com subárvore) sob `parentId` na posição `index`. */
export function insertNodes(ydoc: Y.Doc, nodes: Record<string, Node>, rootId: string, parentId: string | null, index?: number) {
  tx(ydoc, () => {
    const r = docRoot(ydoc);
    for (const n of Object.values(nodes)) {
      const copy = n.id === rootId ? { ...n, parent: parentId } : n;
      r.nodes.set(n.id, nodeToY(copy));
    }
    const arr = childrenArray(ydoc, parentId);
    if (!arr) return;
    arr.insert(index === undefined ? arr.length : Math.max(0, Math.min(index, arr.length)), [rootId]);
  });
}

export function insertNode(ydoc: Y.Doc, node: Node, parentId: string | null, index?: number) {
  insertNodes(ydoc, { [node.id]: node }, node.id, parentId, index);
}

export function moveNode(ydoc: Y.Doc, id: string, parentId: string | null, index: number) {
  tx(ydoc, () => {
    const m = getNode(ydoc, id);
    if (!m) return;
    const oldParent = (m.get('parent') as string | null) ?? null;
    const oldArr = childrenArray(ydoc, oldParent);
    const oldIndex = oldArr ? oldArr.toArray().indexOf(id) : -1;
    detach(ydoc, id);
    // mover dentro do mesmo pai para depois da posição antiga: o índice desloca-se
    const target = oldParent === parentId && oldIndex >= 0 && oldIndex < index ? index - 1 : index;
    const arr = childrenArray(ydoc, parentId);
    if (!arr) return;
    arr.insert(Math.max(0, Math.min(target, arr.length)), [id]);
    m.set('parent', parentId);
  });
}

export function deleteNodes(ydoc: Y.Doc, doc: InviteDoc, ids: string[]) {
  tx(ydoc, () => {
    const r = docRoot(ydoc);
    for (const id of ids) {
      if (!doc.nodes[id]) continue;
      detach(ydoc, id);
      for (const sub of collectSubtree(doc, id)) r.nodes.delete(sub);
    }
  });
}

/** Duplica e devolve os ids das cópias (inseridas logo a seguir aos originais). */
export function duplicateNodes(ydoc: Y.Doc, doc: InviteDoc, ids: string[]): string[] {
  const created: string[] = [];
  tx(ydoc, () => {
    for (const id of ids) {
      const n = doc.nodes[id];
      if (!n) continue;
      const copy = cloneSubtree(doc.nodes, id);
      const root = copy.nodes[copy.rootId];
      // cópias livres aparecem ligeiramente deslocadas para se verem
      if (root.position === 'free' && root.frame) {
        for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
          const f = root.frame[bp];
          if (f) root.frame[bp] = { ...f, x: f.x + (f.anchorX === 'right' ? -16 : 16), y: f.y + (f.anchorY === 'bottom' ? -16 : 16) };
        }
      }
      const siblings = n.parent === null ? doc.root : (doc.nodes[n.parent] as NodeOf<'section'>).children;
      insertNodes(ydoc, copy.nodes, copy.rootId, n.parent, siblings.indexOf(id) + 1);
      created.push(copy.rootId);
    }
  });
  return created;
}

/** Altera propriedades de estilo num breakpoint. `undefined` remove a sobreposição. */
export function setStyle(ydoc: Y.Doc, ids: string[], bp: Breakpoint, patch: Partial<Record<keyof Style, unknown>>) {
  tx(ydoc, () => {
    for (const id of ids) {
      const m = getNode(ydoc, id);
      if (!m) continue;
      const sm = styleMap(m, bp, true)!;
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) sm.delete(k);
        else sm.set(k, JSON.parse(JSON.stringify(v)));
      }
    }
  });
}

export function setProps(ydoc: Y.Doc, ids: string[], patch: Record<string, unknown>) {
  tx(ydoc, () => {
    for (const id of ids) {
      const props = getNode(ydoc, id)?.get('props') as Y.Map<unknown> | undefined;
      if (!props) continue;
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) props.delete(k);
        else props.set(k, JSON.parse(JSON.stringify(v)));
      }
    }
  });
}

export function setNodeField(ydoc: Y.Doc, ids: string[], field: 'name' | 'locked' | 'animation' | 'className' | 'styleRef', value: unknown) {
  tx(ydoc, () => {
    for (const id of ids) {
      const m = getNode(ydoc, id);
      if (!m) continue;
      if (value === undefined) m.delete(field);
      else m.set(field, JSON.parse(JSON.stringify(value)));
    }
  });
}

/** Grava o frame de um nó livre num breakpoint (no computador grava sempre; nos outros cria sobreposição). */
export function setFrame(ydoc: Y.Doc, id: string, bp: Breakpoint, frame: Frame) {
  tx(ydoc, () => {
    const m = getNode(ydoc, id);
    if (!m) return;
    let fm = m.get('frame') as Y.Map<unknown> | undefined;
    if (!fm) {
      fm = new Y.Map<unknown>();
      m.set('frame', fm);
    }
    fm.set(bp, { ...frame, x: Math.round(frame.x), y: Math.round(frame.y), w: Math.round(frame.w), h: Math.round(frame.h), rotation: Math.round(frame.rotation * 10) / 10 });
  });
}

/**
 * Passa um nó a livre (posicionado na secção) ou de volta ao fluxo.
 * Ao soltar, o nó vai para a secção que o contém, na posição onde estava no ecrã.
 */
export function setPositionMode(
  ydoc: Y.Doc,
  doc: InviteDoc,
  id: string,
  mode: 'flow' | 'free',
  measured?: { x: number; y: number; w: number; h: number; sectionWidth: number }
) {
  const n = doc.nodes[id];
  if (!n || n.type === 'section' || n.position === mode) return;
  tx(ydoc, () => {
    const m = getNode(ydoc, id)!;
    if (mode === 'free') {
      const sectionId = sectionOf(doc, id);
      if (!sectionId) return;
      const frame = defaultFrame(measured ? { x: measured.x, y: measured.y, w: Math.max(8, measured.w), h: Math.max(8, measured.h) } : {});
      if (measured && measured.x + measured.w / 2 > measured.sectionWidth / 2) {
        frame.anchorX = 'right';
        frame.x = measured.sectionWidth - measured.x - measured.w;
      }
      if (n.parent !== sectionId) {
        detach(ydoc, id);
        (getNode(ydoc, sectionId)!.get('children') as Y.Array<string>).push([id]);
        m.set('parent', sectionId);
      }
      const fm = new Y.Map<unknown>();
      fm.set('desktop', frame);
      m.set('frame', fm);
      m.set('position', 'free');
    } else {
      m.set('position', 'flow');
      m.delete('frame');
    }
  });
}

export function sectionOf(doc: InviteDoc, id: string): string | null {
  let cur: Node | undefined = doc.nodes[id];
  while (cur && cur.type !== 'section') cur = cur.parent ? doc.nodes[cur.parent] : undefined;
  return cur?.id ?? null;
}

/** Ordem das camadas dos nós livres: frente, trás, um acima, um abaixo. */
export function reorderZ(ydoc: Y.Doc, doc: InviteDoc, id: string, bp: Breakpoint, where: 'front' | 'back' | 'up' | 'down') {
  const n = doc.nodes[id];
  if (!n?.frame || !n.parent) return;
  const siblings = (doc.nodes[n.parent] as NodeOf<'section'>).children
    .map((c) => doc.nodes[c])
    .filter((s): s is Node => !!s && s.position === 'free' && !!s.frame);
  const zs = siblings.map((s) => resolveFrame(s.frame!, bp).z);
  const cur = resolveFrame(n.frame, bp);
  const z = where === 'front' ? Math.max(...zs) + 1 : where === 'back' ? Math.min(...zs) - 1 : cur.z + (where === 'up' ? 1 : -1);
  setFrame(ydoc, id, bp, { ...cur, z });
}

/** Agrupa nós irmãos (em fluxo) num contentor novo. */
export function groupIntoContainer(ydoc: Y.Doc, doc: InviteDoc, ids: string[]): string | null {
  const nodes = ids.map((id) => doc.nodes[id]).filter((n): n is Node => !!n && n.position === 'flow' && n.type !== 'section');
  if (nodes.length === 0) return null;
  const parent = nodes[0].parent;
  if (!parent || nodes.some((n) => n.parent !== parent)) return null;
  const siblings = (doc.nodes[parent] as NodeOf<'section'>).children;
  const ordered = [...nodes].sort((a, b) => siblings.indexOf(a.id) - siblings.indexOf(b.id));
  const container = createNode('container', { parent });
  const index = siblings.indexOf(ordered[0].id);
  tx(ydoc, () => {
    insertNode(ydoc, container, parent, index);
    ordered.forEach((n, i) => moveNode(ydoc, n.id, container.id, i));
  });
  return container.id;
}

/** Desfaz um contentor: os filhos ficam no lugar dele, pela mesma ordem. Devolve os filhos. */
export function ungroupContainer(ydoc: Y.Doc, doc: InviteDoc, id: string): string[] {
  const n = doc.nodes[id];
  if (!n || n.type !== 'container' || n.position !== 'flow' || !n.parent) return [];
  const parent = n.parent;
  const children = [...n.children];
  const index = (doc.nodes[parent] as NodeOf<'section'>).children.indexOf(id);
  tx(ydoc, () => {
    children.forEach((c, i) => moveNode(ydoc, c, parent, index + i));
    detach(ydoc, id);
    docRoot(ydoc).nodes.delete(id);
  });
  return children;
}

/** Muda a ordem de um elemento no fluxo (ou de uma secção): um lugar, ou para o início/fim. */
export function moveInOrder(ydoc: Y.Doc, doc: InviteDoc, id: string, where: 'up' | 'down' | 'first' | 'last') {
  const n = doc.nodes[id];
  if (!n || n.position === 'free') return;
  const siblings = n.parent === null ? doc.root : (doc.nodes[n.parent] as NodeOf<'section'>).children;
  const i = siblings.indexOf(id);
  const target = where === 'first' ? 0 : where === 'last' ? siblings.length : where === 'up' ? i - 1 : i + 2;
  if (i < 0 || target < 0 || target > siblings.length || target === i || target === i + 1) return;
  moveNode(ydoc, id, n.parent, target);
}

/** Propriedades que "colar estilo" não leva: tamanho, ordem e visibilidade são de cada elemento. */
const STYLE_NOT_PASTED = new Set<keyof Style>(['width', 'height', 'maxWidth', 'minHeight', 'hidden', 'order', 'zIndex', 'alignSelf', 'grow']);
const STYLE_LAYOUT = new Set<keyof Style>(['direction', 'justify', 'align', 'gap', 'wrap', 'columns']);
const STYLE_IMAGE = new Set<keyof Style>(['objectFit', 'objectPosition', 'aspectRatio']);

/** A propriedade passa de um elemento para outro ao colar estilo / aplicar um estilo guardado. */
function stylePasted(n: Node, k: keyof Style) {
  return !STYLE_NOT_PASTED.has(k) && (!STYLE_LAYOUT.has(k) || isContainer(n)) && (!STYLE_IMAGE.has(k) || n.type === 'image');
}

/** Só a aparência do elemento (sem tamanho, ordem, visibilidade), em todos os aparelhos. */
export function appearanceOf(n: Node): ResponsiveStyle {
  const out: ResponsiveStyle = { desktop: {} };
  for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
    const src = n.style[bp];
    if (!src) continue;
    const s: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) if (v !== undefined && stylePasted(n, k as keyof Style)) s[k] = v;
    if (bp === 'desktop' || Object.keys(s).length) out[bp] = s as Style;
  }
  return out;
}

/** Aplica o estilo de outro elemento (em todos os aparelhos), deixando o tamanho e a posição. */
export function pasteStyle(ydoc: Y.Doc, doc: InviteDoc, ids: string[], style: Partial<Record<Breakpoint, Style>>) {
  tx(ydoc, () => {
    for (const id of ids) {
      const n = doc.nodes[id];
      const m = getNode(ydoc, id);
      if (!n || !m || n.locked) continue;
      const pasted = (k: keyof Style) => stylePasted(n, k);
      for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
        const src = style[bp];
        const sm = styleMap(m, bp, !!src);
        if (!sm) continue;
        for (const k of [...sm.keys()] as (keyof Style)[]) if (pasted(k)) sm.delete(k);
        if (src) for (const [k, v] of Object.entries(src)) if (v !== undefined && pasted(k as keyof Style)) sm.set(k, JSON.parse(JSON.stringify(v)));
      }
    }
  });
}

// ─── Estilos guardados ───────────────────────────────────────────────────────

const stylesOf = (ydoc: Y.Doc) => (docRoot(ydoc).meta.get('styles') as SavedStyle[] | undefined) ?? [];
const writeStyles = (ydoc: Y.Doc, styles: SavedStyle[]) => {
  const meta = docRoot(ydoc).meta;
  if (styles.length) meta.set('styles', JSON.parse(JSON.stringify(styles)));
  else meta.delete('styles');
};

/** Guarda a aparência de um elemento como estilo com nome e liga o elemento a ele. Devolve o id. */
export function saveStyleFrom(ydoc: Y.Doc, doc: InviteDoc, id: string, name: string): string | null {
  const n = doc.nodes[id];
  if (!n) return null;
  const style: SavedStyle = { id: newId(), name: name.trim().slice(0, 40) || 'Estilo', type: n.type, style: appearanceOf(n) };
  tx(ydoc, () => {
    writeStyles(ydoc, [...stylesOf(ydoc), style]);
    getNode(ydoc, id)?.set('styleRef', style.id);
  });
  return style.id;
}

/** Aplica um estilo guardado aos elementos e liga-os a ele. */
export function applySavedStyle(ydoc: Y.Doc, doc: InviteDoc, ids: string[], styleId: string) {
  const style = stylesOf(ydoc).find((s) => s.id === styleId);
  if (!style) return;
  tx(ydoc, () => {
    const ok = ids.filter((id) => doc.nodes[id] && !doc.nodes[id].locked);
    pasteStyle(ydoc, doc, ok, style.style);
    for (const id of ok) getNode(ydoc, id)?.set('styleRef', styleId);
  });
}

/** O estilo passa a ser o deste elemento e é copiado de novo para todos os que o usam. */
export function updateSavedStyle(ydoc: Y.Doc, doc: InviteDoc, styleId: string, fromId: string) {
  const n = doc.nodes[fromId];
  const styles = stylesOf(ydoc);
  const i = styles.findIndex((s) => s.id === styleId);
  if (!n || i < 0) return;
  const next = { ...styles[i], style: appearanceOf(n) };
  tx(ydoc, () => {
    writeStyles(ydoc, styles.map((s, j) => (j === i ? next : s)));
    const users = Object.values(doc.nodes).filter((m) => m.styleRef === styleId && m.id !== fromId).map((m) => m.id);
    pasteStyle(ydoc, doc, users, next.style);
  });
}

export function renameSavedStyle(ydoc: Y.Doc, styleId: string, name: string) {
  const clean = name.trim().slice(0, 40);
  if (!clean) return;
  tx(ydoc, () => writeStyles(ydoc, stylesOf(ydoc).map((s) => (s.id === styleId ? { ...s, name: clean } : s))));
}

/** Apaga o estilo; os elementos ficam com a aparência que tinham, só deixam de estar ligados. */
export function deleteSavedStyle(ydoc: Y.Doc, doc: InviteDoc, styleId: string) {
  tx(ydoc, () => {
    writeStyles(ydoc, stylesOf(ydoc).filter((s) => s.id !== styleId));
    for (const n of Object.values(doc.nodes)) if (n.styleRef === styleId) getNode(ydoc, n.id)?.delete('styleRef');
  });
}

/** O elemento mudou depois de o estilo ter sido aplicado. */
export function differsFromSavedStyle(n: Node, style: SavedStyle): boolean {
  const mine = appearanceOf(n);
  const theirs = appearanceOf({ ...n, style: style.style } as Node);
  const norm = (r: ResponsiveStyle) => JSON.stringify(['desktop', 'tablet', 'mobile'].map((bp) => {
    const s = (r as Record<string, Style | undefined>)[bp] ?? {};
    return Object.keys(s).sort().map((k) => [k, (s as Record<string, unknown>)[k]]);
  }));
  return norm(mine) !== norm(theirs);
}

export function setTheme(ydoc: Y.Doc, theme: Theme) {
  tx(ydoc, () => docRoot(ydoc).meta.set('theme', JSON.parse(JSON.stringify(theme))));
}

export function setPage(ydoc: Y.Doc, page: InviteDoc['page']) {
  tx(ydoc, () => docRoot(ydoc).meta.set('page', JSON.parse(JSON.stringify(page))));
}

/** Junta fontes próprias ao documento (ex.: secção copiada de um template), sem repetir. */
export function addCustomFonts(ydoc: Y.Doc, fonts: NonNullable<InviteDoc['customFonts']>) {
  if (!fonts.length) return;
  const meta = docRoot(ydoc).meta;
  const current = (meta.get('customFonts') as InviteDoc['customFonts']) ?? [];
  const key = (f: (typeof fonts)[number]) => `${f.family}|${f.weight}|${f.style}`;
  const have = new Set(current.map(key));
  const added = fonts.filter((f) => !have.has(key(f)));
  if (added.length) tx(ydoc, () => meta.set('customFonts', JSON.parse(JSON.stringify([...current, ...added]))));
}

export function setMeta(ydoc: Y.Doc, meta: InviteDoc['meta']) {
  tx(ydoc, () => docRoot(ydoc).meta.set('meta', JSON.parse(JSON.stringify(meta))));
}

/** Frame inicial de uma decoração: centrada na largura da tela do breakpoint. */
export function centeredFrame(bp: Breakpoint, w: number, h: number, y = 40): Frame {
  return { ...defaultFrame(), anchorX: 'center', x: 0, y, w, h };
}

export { newId, BREAKPOINT_CANVAS };
