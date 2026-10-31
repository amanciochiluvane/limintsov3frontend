// Pequena linguagem para montar modelos de convite em código: h('container', init, filhos).
// Os nós saem iguais aos que o editor cria (createNode), por isso abrem e editam-se normalmente.
import { createNode } from '../../src/convite/documento/factory';
import type { Animation, Frame, Node, NodeOf, Style } from '../../src/convite/documento/schema';
import { BUILTIN_DECORATIONS, insertColors } from '../../src/convite/editor/library/decorations';

export interface Arvore { rootId: string; nodes: Record<string, Node> }
type Bp = { desktop?: Style; tablet?: Style; mobile?: Style };
type Init = { name?: string; props?: Record<string, unknown>; style?: Bp; animation?: Animation; position?: 'flow' | 'free'; frame?: Node['frame'] };

/** Nó com filhos (secção ou contentor) ou folha. */
export function h(type: Node['type'], init: Init = {}, filhos: (Arvore | null | false | undefined)[] = []): Arvore {
  const { style, ...resto } = init;
  const node = createNode(type as never, { ...resto, style: { desktop: {}, ...(style ?? {}) } } as never) as Node;
  const nodes: Record<string, Node> = { [node.id]: node };
  const validos = filhos.filter(Boolean) as Arvore[];
  if (node.type === 'section' || node.type === 'container') {
    const c = node as NodeOf<'container'>;
    c.children = validos.map((f) => f.rootId);
    for (const f of validos) {
      Object.assign(nodes, f.nodes);
      nodes[f.rootId] = { ...f.nodes[f.rootId], parent: node.id } as Node;
    }
  }
  return { rootId: node.id, nodes };
}

/** Texto: estilo de computador e (opcional) de telemóvel. */
export const t = (html: string, desktop: Style, extra: { tag?: 'p' | 'h1' | 'h2' | 'h3' | 'div'; mobile?: Style; anim?: Animation; name?: string } = {}) =>
  h('text', {
    name: extra.name,
    props: { html, tag: extra.tag ?? 'p' },
    style: { desktop: { textAlign: 'center', ...desktop }, ...(extra.mobile ? { mobile: extra.mobile } : {}) },
    animation: extra.anim,
  });

/** Contentor flexível. */
export const caixa = (desktop: Style, filhos: (Arvore | null | false | undefined)[], extra: { mobile?: Style; tablet?: Style; anim?: Animation; name?: string } = {}) =>
  h('container', {
    name: extra.name,
    style: {
      desktop: { direction: 'column', align: 'center', gap: 16, padding: [0, 0, 0, 0], width: '100%', ...desktop },
      ...(extra.tablet ? { tablet: extra.tablet } : {}),
      ...(extra.mobile ? { mobile: extra.mobile } : {}),
    },
    animation: extra.anim,
  }, filhos);

export const anim = (entrance: Animation['entrance'], delay = 0, duration = 900): Animation => ({ entrance, delay, duration });
export const flutuar = (entrance: Animation['entrance'] = 'fade', delay = 0): Animation => ({ entrance, delay, duration: 1200, loop: 'float' });

/** Decoração da biblioteca do editor; a cor base segue a cor de destaque do tema. */
export function deco(key: string, width: number, extra: { cor?: string; free?: { desktop: Partial<Frame>; mobile?: Partial<Frame> | null }; anim?: Animation; style?: Style } = {}): Arvore {
  const d = BUILTIN_DECORATIONS.find((x) => x.key === key);
  if (!d) throw new Error(`decoração desconhecida: ${key}`);
  const height = Math.round((width * d.h) / d.w);
  const colors = d.tint ? { [d.tint.toLowerCase()]: extra.cor ?? '$accent' } : insertColors(d);
  if (extra.free) {
    const f = (p: Partial<Frame>, w: number): Frame => ({ anchorX: 'left', x: 0, y: 0, w, h: Math.round((w * d.h) / d.w), rotation: 0, z: -1, ...p });
    const desktop = f(extra.free.desktop, width);
    const mobileW = extra.free.mobile?.w ?? Math.round(width * 0.62);
    return h('decoration', {
      name: d.name,
      position: 'free',
      frame: { desktop, ...(extra.free.mobile !== null ? { mobile: f({ ...extra.free.desktop, ...(extra.free.mobile ?? {}), w: mobileW }, mobileW) } : {}) },
      props: { svg: d.svg, colors },
      style: { desktop: { ...(extra.style ?? {}) } },
      animation: extra.anim,
    });
  }
  return h('decoration', { name: d.name, props: { svg: d.svg, colors }, style: { desktop: { width, height, ...(extra.style ?? {}) } }, animation: extra.anim });
}

/** Imagem no fluxo. */
export const foto = (src: string, desktop: Style, extra: { mask?: 'none' | 'circle' | 'rounded' | 'arch' | 'oval'; mobile?: Style; anim?: Animation; alt?: string } = {}) =>
  h('image', {
    props: { src, alt: extra.alt ?? '', mask: extra.mask ?? 'none' },
    style: { desktop: { objectFit: 'cover', ...desktop }, ...(extra.mobile ? { mobile: extra.mobile } : {}) },
    animation: extra.anim,
  });
