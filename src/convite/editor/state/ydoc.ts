// Documento colaborativo (Yjs).
//
//   meta   Y.Map   schemaVersion, meta, theme, page, customFonts, styles (valores JSON simples)
//   root   Y.Array ids das secções, de cima para baixo
//   nodes  Y.Map   id → Y.Map do nó
//
// Cada nó é um Y.Map com granularidade suficiente para duas pessoas editarem o mesmo
// elemento sem se pisarem: estilo por breakpoint e por propriedade, props por chave,
// frame por breakpoint e filhos num Y.Array.
import * as Y from 'yjs';
import type { Breakpoint, InviteDoc, Node } from '../../documento/schema';
import { BREAKPOINTS } from '../../documento/schema';

export type YNode = Y.Map<unknown>;

const clone = <T,>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

export function docRoot(ydoc: Y.Doc) {
  return {
    meta: ydoc.getMap<unknown>('meta'),
    root: ydoc.getArray<string>('root'),
    nodes: ydoc.getMap<YNode>('nodes'),
  };
}

export function nodeToY(n: Node): YNode {
  const m = new Y.Map<unknown>();
  for (const [k, v] of Object.entries(n)) {
    if (v === undefined) continue;
    if (k === 'style') {
      const style = new Y.Map<Y.Map<unknown>>();
      for (const bp of BREAKPOINTS) {
        const s = n.style[bp];
        if (!s) continue;
        const sm = new Y.Map<unknown>();
        for (const [sk, sv] of Object.entries(s)) if (sv !== undefined) sm.set(sk, clone(sv));
        style.set(bp, sm);
      }
      m.set('style', style);
    } else if (k === 'props') {
      const props = new Y.Map<unknown>();
      for (const [pk, pv] of Object.entries(n.props)) if (pv !== undefined) props.set(pk, clone(pv));
      m.set('props', props);
    } else if (k === 'frame' && n.frame) {
      const frame = new Y.Map<unknown>();
      for (const bp of BREAKPOINTS) if (n.frame[bp]) frame.set(bp, clone(n.frame[bp]));
      m.set('frame', frame);
    } else if (k === 'children') {
      const arr = new Y.Array<string>();
      arr.push([...(v as string[])]);
      m.set('children', arr);
    } else {
      m.set(k, clone(v));
    }
  }
  return m;
}

export function yToNode(m: YNode): Node {
  const o: Record<string, unknown> = {};
  m.forEach((v, k) => {
    if (k === 'style') {
      const style: Record<string, unknown> = {};
      (v as Y.Map<Y.Map<unknown>>).forEach((sm, bp) => { style[bp] = sm.toJSON(); });
      if (!style.desktop) style.desktop = {};
      o.style = style;
    } else if (v instanceof Y.Map) o[k] = v.toJSON();
    else if (v instanceof Y.Array) o[k] = v.toArray();
    else o[k] = clone(v);
  });
  return o as unknown as Node;
}

/** Substitui todo o conteúdo do Y.Doc por um documento (carregar, restaurar versão). */
export function writeDoc(ydoc: Y.Doc, doc: InviteDoc, origin: unknown = 'system') {
  const r = docRoot(ydoc);
  ydoc.transact(() => {
    r.meta.set('schemaVersion', doc.schemaVersion);
    r.meta.set('meta', clone(doc.meta));
    r.meta.set('theme', clone(doc.theme));
    r.meta.set('page', clone(doc.page));
    if (doc.customFonts?.length) r.meta.set('customFonts', clone(doc.customFonts));
    else r.meta.delete('customFonts');
    if (doc.styles?.length) r.meta.set('styles', clone(doc.styles));
    else r.meta.delete('styles');
    r.root.delete(0, r.root.length);
    r.root.push([...doc.root]);
    for (const k of [...r.nodes.keys()]) r.nodes.delete(k);
    for (const n of Object.values(doc.nodes)) r.nodes.set(n.id, nodeToY(n));
  }, origin);
}

export function readDoc(ydoc: Y.Doc): InviteDoc | null {
  const r = docRoot(ydoc);
  if (r.meta.get('schemaVersion') === undefined) return null;
  const nodes: Record<string, Node> = {};
  r.nodes.forEach((m, id) => { nodes[id] = yToNode(m); });
  return {
    schemaVersion: r.meta.get('schemaVersion') as 1,
    meta: clone(r.meta.get('meta')) as InviteDoc['meta'],
    theme: clone(r.meta.get('theme')) as InviteDoc['theme'],
    page: clone(r.meta.get('page')) as InviteDoc['page'],
    ...customFontsOf(r.meta),
    ...savedStylesOf(r.meta),
    root: r.root.toArray(),
    nodes,
  };
}

/** Fontes próprias do documento (só presentes quando existem, como no esquema). */
export function customFontsOf(meta: Y.Map<unknown>): Pick<InviteDoc, 'customFonts'> {
  const fonts = meta.get('customFonts') as InviteDoc['customFonts'] | undefined;
  return fonts?.length ? { customFonts: clone(fonts) } : {};
}

/** Estilos guardados do documento (só presentes quando existem, como no esquema). */
export function savedStylesOf(meta: Y.Map<unknown>): Pick<InviteDoc, 'styles'> {
  const styles = meta.get('styles') as InviteDoc['styles'] | undefined;
  return styles?.length ? { styles: clone(styles) } : {};
}

export function styleMap(m: YNode, bp: Breakpoint, create: boolean): Y.Map<unknown> | undefined {
  const style = m.get('style') as Y.Map<Y.Map<unknown>>;
  let sm = style.get(bp);
  if (!sm && create) {
    sm = new Y.Map<unknown>();
    style.set(bp, sm);
  }
  return sm;
}
