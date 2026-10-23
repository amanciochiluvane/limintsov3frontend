// Conversão do documento em CSS.
//
// Cada nó recebe a classe .inv-n-<id>. As regras de tablet e telemóvel ficam dentro de
// container queries sobre o elemento raiz do convite (container "inv"): o convite responde
// à largura do seu contentor e não à da janela, por isso a tela do editor com 390 px de
// largura mostra exatamente o que um telemóvel mostra, sem iframes.
import type { Breakpoint, Fill, Frame, InviteDoc, Node, Spacing, Style, Theme } from '../documento/schema';
import { BREAKPOINT_MAX } from '../documento/schema';

export const nodeClass = (id: string) => `inv-n-${id}`;

// "vh" passa por --inv-vh: no convite publicado vale 1svh (altura real do ecrã); no editor
// vale 1% da altura do aparelho simulado, para "ecrã inteiro" ter o tamanho certo na tela.
const px = (v: number | string) => {
  if (typeof v === 'number') return `${v}px`;
  const vh = v.match(/^(-?\d+(?:\.\d+)?)vh$/);
  return vh ? `calc(var(--inv-vh, 1svh) * ${vh[1]})` : v;
};
const spacing = (s: Spacing) => s.map((v) => `${v}px`).join(' ');

/** Resolve "$primary" → var(--inv-c-primary); outros valores passam como estão. */
export function color(value: string): string {
  return value.startsWith('$') ? `var(--inv-c-${value.slice(1)})` : value;
}

export function font(value: string): string {
  if (value.startsWith('$')) return `var(--inv-f-${value.slice(1)})`;
  return `'${value.replace(/'/g, '')}', serif`;
}

export function fillToCss(fill: Fill): string {
  switch (fill.kind) {
    case 'none': return 'none';
    case 'color': return color(fill.color);
    case 'gradient': {
      const stops = fill.stops.map((s) => `${color(s.color)} ${s.at}%`).join(', ');
      return fill.type === 'linear' ? `linear-gradient(${fill.angle}deg, ${stops})` : `radial-gradient(circle, ${stops})`;
    }
    case 'image': {
      const img = `url("${encodeURI(fill.src)}") ${fill.position} / ${fill.size} ${fill.repeat ? 'repeat' : 'no-repeat'}`;
      return fill.overlay ? `linear-gradient(${color(fill.overlay)}, ${color(fill.overlay)}), ${img}` : img;
    }
  }
}

const JUSTIFY: Record<string, string> = { start: 'flex-start', end: 'flex-end', center: 'center', 'space-between': 'space-between', 'space-around': 'space-around', 'space-evenly': 'space-evenly' };
const ALIGN: Record<string, string> = { start: 'flex-start', end: 'flex-end', center: 'center', stretch: 'stretch', baseline: 'baseline', auto: 'auto' };

type Decls = Record<string, string>;

/** Propriedades de caixa e aparência (aplicam-se ao elemento do nó). */
function boxDecls(s: Style, decls: Decls) {
  if (s.width !== undefined) decls.width = px(s.width);
  if (s.maxWidth !== undefined) decls['max-width'] = px(s.maxWidth);
  if (s.height !== undefined) decls.height = px(s.height);
  if (s.minHeight !== undefined) decls['min-height'] = px(s.minHeight);
  if (s.margin) decls.margin = spacing(s.margin);
  if (s.alignSelf) decls['align-self'] = ALIGN[s.alignSelf];
  if (s.grow !== undefined) decls['flex-grow'] = String(s.grow);
  if (s.background) decls.background = fillToCss(s.background);
  if (s.color) decls.color = color(s.color);
  if (s.opacity !== undefined) decls.opacity = String(s.opacity);
  if (s.radius !== undefined) decls['border-radius'] = typeof s.radius === 'number' ? `${s.radius}px` : spacing(s.radius);
  if (s.border) decls.border = s.border.width ? `${s.border.width}px ${s.border.style} ${color(s.border.color)}` : 'none';
  if (s.shadow) decls['box-shadow'] = `${s.shadow.x}px ${s.shadow.y}px ${s.shadow.blur}px ${s.shadow.spread}px ${color(s.shadow.color)}`;
  if (s.blur) decls.filter = `blur(${s.blur}px)`;
  if (s.blendMode) decls['mix-blend-mode'] = s.blendMode;
  if (s.overflow) decls.overflow = s.overflow;
  if (s.fontFamily) decls['font-family'] = font(s.fontFamily);
  if (s.fontSize !== undefined) decls['font-size'] = `${s.fontSize}px`;
  if (s.fontWeight !== undefined) decls['font-weight'] = String(s.fontWeight);
  if (s.fontStyle) decls['font-style'] = s.fontStyle;
  if (s.lineHeight !== undefined) decls['line-height'] = String(s.lineHeight);
  if (s.letterSpacing !== undefined) decls['letter-spacing'] = `${s.letterSpacing}px`;
  if (s.textAlign) decls['text-align'] = s.textAlign;
  if (s.textTransform) decls['text-transform'] = s.textTransform;
  if (s.textDecoration) decls['text-decoration'] = s.textDecoration;
  if (s.textShadow) decls['text-shadow'] = `${s.textShadow.x}px ${s.textShadow.y}px ${s.textShadow.blur}px ${color(s.textShadow.color)}`;
  if (s.aspectRatio) decls['aspect-ratio'] = s.aspectRatio;
  if (s.hidden !== undefined) decls.display = s.hidden ? 'none' : '';
}

/** Layout flex dos filhos (contentores e interior das secções). */
function flexDecls(s: Style, decls: Decls) {
  if (s.direction) decls['flex-direction'] = s.direction;
  if (s.justify) decls['justify-content'] = JUSTIFY[s.justify];
  if (s.align) decls['align-items'] = ALIGN[s.align];
  if (s.gap !== undefined) decls.gap = `${s.gap}px`;
  if (s.wrap !== undefined) decls['flex-wrap'] = s.wrap ? 'wrap' : 'nowrap';
}

function frameDecls(f: Frame, decls: Decls) {
  decls.position = 'absolute';
  decls.top = `${f.y}px`;
  decls.width = `${f.w}px`;
  decls.height = `${f.h}px`;
  decls['z-index'] = String(f.z);
  const flip = `${f.flipX ? ' scaleX(-1)' : ''}${f.flipY ? ' scaleY(-1)' : ''}`;
  if (f.anchorX === 'left') {
    decls.left = `${f.x}px`;
    decls.right = 'auto';
    decls.transform = `rotate(${f.rotation}deg)${flip}`;
  } else if (f.anchorX === 'right') {
    decls.right = `${f.x}px`;
    decls.left = 'auto';
    decls.transform = `rotate(${f.rotation}deg)${flip}`;
  } else {
    decls.left = `calc(50% + ${f.x}px)`;
    decls.right = 'auto';
    decls.transform = `translateX(-50%) rotate(${f.rotation}deg)${flip}`;
  }
}

const block = (selector: string, decls: Decls) => {
  const body = Object.entries(decls)
    .filter(([, v]) => v !== '')
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
  return body ? `${selector}{${body}}` : '';
};

/** Regras de um nó para um breakpoint (só o que esse breakpoint define). */
function nodeRules(n: Node, bp: Breakpoint, contentWidth: number): string {
  const s: Style = n.style[bp] ?? {};
  const cls = `.${nodeClass(n.id)}`;
  const out: string[] = [];

  if (n.type === 'section') {
    const outer: Decls = {};
    boxDecls({ ...s, width: undefined, maxWidth: undefined }, outer);
    if (s.padding) outer.padding = spacing(s.padding);
    out.push(block(cls, outer));
    const inner: Decls = {};
    flexDecls(s, inner);
    if (bp === 'desktop') inner['max-width'] = n.props.contentWidth === 'boxed' ? `${contentWidth}px` : 'none';
    if (s.maxWidth !== undefined) inner['max-width'] = px(s.maxWidth);
    out.push(block(`${cls}>.inv-sec-inner`, inner));
  } else {
    const d: Decls = {};
    boxDecls(s, d);
    if (s.padding) d.padding = spacing(s.padding);
    if (n.type === 'container') flexDecls(s, d);
    if (n.type === 'image' || n.type === 'video') {
      if (s.objectFit) d['--inv-fit'] = s.objectFit;
      if (s.objectPosition) d['--inv-pos'] = s.objectPosition;
    }
    if (n.type === 'gallery' && s.gap !== undefined) d['--inv-gap'] = `${s.gap}px`;
    if (n.type === 'countdown' && s.gap !== undefined) d.gap = `${s.gap}px`;
    out.push(block(cls, d));
  }

  const frame = n.position === 'free' ? n.frame?.[bp] : undefined;
  if (frame) {
    const d: Decls = {};
    frameDecls(frame, d);
    out.push(block(`.inv-root ${cls}`, d)); // mais específico que as regras de caixa
  }
  return out.join('');
}

export function themeCss(theme: Theme): string {
  const vars = [
    ...Object.entries(theme.colors).map(([k, v]) => `--inv-c-${k}:${v}`),
    ...Object.entries(theme.fonts).map(([k, v]) => `--inv-f-${k}:'${v.replace(/'/g, '')}', serif`),
  ];
  return `.inv-root{${vars.join(';')}}`;
}

/** Folha de estilos completa do documento. */
export function documentCss(doc: InviteDoc): string {
  const nodes = Object.values(doc.nodes);
  const parts = [themeCss(doc.theme), `.inv-root{background:${fillToCss(doc.page.background)}}`];
  parts.push(nodes.map((n) => nodeRules(n, 'desktop', doc.page.contentWidth)).join(''));
  for (const bp of ['tablet', 'mobile'] as const) {
    const rules = nodes.map((n) => (n.style[bp] || n.frame?.[bp] ? nodeRules(n, bp, doc.page.contentWidth) : '')).join('');
    if (rules) parts.push(`@container inv (max-width:${BREAKPOINT_MAX[bp]}px){${rules}}`);
  }
  return parts.join('\n');
}

/** Fontes usadas no documento (para carregar do Google Fonts). */
export function usedFonts(doc: InviteDoc): string[] {
  const set = new Set<string>(Object.values(doc.theme.fonts));
  for (const n of Object.values(doc.nodes)) {
    for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
      const f = n.style[bp]?.fontFamily;
      if (f && !f.startsWith('$')) set.add(f);
    }
    if (n.type === 'text') {
      for (const m of n.props.html.matchAll(/font-family:\s*['"]?([^;'"]+)/g)) set.add(m[1].trim());
    }
  }
  return [...set].filter(Boolean);
}
