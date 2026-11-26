// Conversão do documento em CSS.
//
// Cada nó recebe a classe .inv-n-<id>. As regras de tablet e telemóvel ficam dentro de
// container queries sobre o elemento raiz do convite (container "inv"): o convite responde
// à largura do seu contentor e não à da janela, por isso a tela do editor com 390 px de
// largura mostra exatamente o que um telemóvel mostra, sem iframes.
import type { Breakpoint, Fill, Frame, InviteDoc, Node, Spacing, Style, Theme } from '../documento/schema';
import { BREAKPOINT_MAX } from '../documento/schema';
import { scopeCss } from './customCss';
import { corsSafeUrl } from './media';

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
      return fill.type === 'linear' ? `linear-gradient(${fill.angle}deg, ${stops})` : `radial-gradient(ellipse at center, ${stops})`;
    }
    case 'image': {
      const img = `url("${encodeURI(fill.src)}") ${fill.position} / ${fill.size} ${fill.repeat ? 'repeat' : 'no-repeat'}${fill.fixed ? ' fixed' : ''}${fill.backColor ? ` ${color(fill.backColor)}` : ''}`;
      const layers: string[] = [];
      if (fill.overlayGradient) layers.push(`linear-gradient(${fill.overlayGradient.angle}deg, ${fill.overlayGradient.stops.map((s) => `${color(s.color)} ${s.at}%`).join(', ')})`);
      if (fill.overlay) layers.push(`linear-gradient(${color(fill.overlay)}, ${color(fill.overlay)})`);
      return [...layers, img].join(', ');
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
  if (s.order !== undefined) decls.order = String(s.order);
  if (s.zIndex !== undefined) decls['z-index'] = String(s.zIndex);
  if (s.background) decls.background = fillToCss(s.background);
  if (s.color) decls.color = color(s.color);
  if (s.opacity !== undefined) decls.opacity = String(s.opacity);
  if (s.radius !== undefined) decls['border-radius'] = typeof s.radius === 'number' ? `${s.radius}px` : spacing(s.radius);
  if (s.border) {
    decls.border = s.border.width ? `${s.border.width}px ${s.border.style} ${color(s.border.color)}` : 'none';
    if (s.border.width && s.border.sides) decls['border-width'] = spacing(s.border.sides);
  }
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
  if (s.wordSpacing !== undefined) decls['word-spacing'] = `${s.wordSpacing}px`;
  if (s.textAlign) decls['text-align'] = s.textAlign;
  if (s.textTransform) decls['text-transform'] = s.textTransform;
  if (s.textDecoration) decls['text-decoration'] = s.textDecoration;
  if (s.textShadow) decls['text-shadow'] = `${s.textShadow.x}px ${s.textShadow.y}px ${s.textShadow.blur}px ${color(s.textShadow.color)}`;
  if (s.aspectRatio) decls['aspect-ratio'] = s.aspectRatio;
  // "hidden" não entra aqui: ver hiddenRules (regras por intervalo de largura)
}

/** Declarações CSS de um estilo (para os modelos estilizarem partes de um bloco a partir de um nó). */
export function styleDeclarations(s: Style): string {
  const d: Decls = {};
  boxDecls(s, d);
  if (s.padding) d.padding = spacing(s.padding);
  return Object.entries(d).map(([k, v]) => `${k}:${v}`).join(';');
}

/** Layout flex dos filhos (contentores e interior das secções). */
function flexDecls(s: Style, decls: Decls) {
  if (s.direction) decls['flex-direction'] = s.direction;
  if (s.justify) decls['justify-content'] = JUSTIFY[s.justify];
  if (s.align) decls['align-items'] = ALIGN[s.align];
  if (s.gap !== undefined) decls.gap = `${s.gap}px`;
  if (s.wrap !== undefined) decls['flex-wrap'] = s.wrap ? 'wrap' : 'nowrap';
  if (s.columns) {
    decls.display = 'grid';
    decls['grid-template-columns'] = `repeat(${s.columns}, minmax(0, 1fr))`;
  }
}

function frameDecls(f: Frame, decls: Decls) {
  decls.position = 'absolute';
  if (f.anchorY === 'bottom') {
    decls.bottom = `${f.y}px`;
    decls.top = 'auto';
  } else {
    decls.top = `${f.y}px`;
    decls.bottom = 'auto';
  }
  decls.width = f.stretch ? 'auto' : `${f.w}px`;
  decls.height = f.autoHeight ? 'auto' : `${f.h}px`;
  decls['z-index'] = String(f.z);
  const flip = `${f.flipX ? ' scaleX(-1)' : ''}${f.flipY ? ' scaleY(-1)' : ''}`;
  if (f.stretch) {
    decls.left = '0';
    decls.right = '0';
    decls.transform = `rotate(${f.rotation}deg)${flip}`;
  } else if (f.anchorX === 'left') {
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
    if (n.type === 'divider' && bp === 'desktop') {
      if (n.props.thickness) d['--inv-dv-w'] = `${n.props.thickness}px`;
      if (n.props.iconSize) d['--inv-dv-icon'] = `${n.props.iconSize}px`;
    }
    out.push(block(cls, d));
    if (s.paragraphSpacing !== undefined) out.push(block(`${cls} p`, { 'margin-bottom': `${s.paragraphSpacing}em` }));
  }

  const frame = n.position === 'free' ? n.frame?.[bp] : undefined;
  if (frame) {
    const d: Decls = {};
    frameDecls(frame, d);
    out.push(block(`.inv-root ${cls}`, d)); // mais específico que as regras de caixa
  }
  return out.join('');
}

/** @font-face das fontes personalizadas (as que não existem no Google Fonts). */
export function customFontsCss(fonts: InviteDoc['customFonts']): string {
  if (!fonts?.length) return '';
  return fonts
    .filter((f) => /^https?:\/\//.test(f.src))
    .map((f) => {
      // o endereço pela rota de CORS já vem codificado; só um endereço direto precisa de encodeURI
      const proxied = corsSafeUrl(f.src);
      const url = proxied === f.src ? encodeURI(f.src) : proxied;
      return `@font-face{font-family:'${f.family.replace(/'/g, '')}';src:url("${url.replace(/"/g, '%22')}");font-weight:${f.weight};font-style:${f.style};font-display:swap}`;
    })
    .join('');
}

export function themeCss(theme: Theme): string {
  const vars = [
    ...Object.entries(theme.colors).map(([k, v]) => `--inv-c-${k}:${v}`),
    ...Object.entries(theme.fonts).map(([k, v]) => `--inv-f-${k}:'${v.replace(/'/g, '')}', serif`),
  ];
  // .inv-opening: a abertura em envelope fica fora de .inv-root (fixa ao ecrã), com as mesmas cores
  return `.inv-root,.inv-opening{${vars.join(';')}}`;
}

/** Intervalos de largura de cada aparelho (para esconder só nesse aparelho). */
const BP_RANGE: Record<Breakpoint, string> = {
  desktop: `(min-width:${BREAKPOINT_MAX.tablet + 1}px)`,
  tablet: `(min-width:${BREAKPOINT_MAX.mobile + 1}px) and (max-width:${BREAKPOINT_MAX.tablet}px)`,
  mobile: `(max-width:${BREAKPOINT_MAX.mobile}px)`,
};

/** Nós escondidos por aparelho, com herança (tablet herda do computador, telemóvel do tablet). */
function hiddenRules(nodes: Node[]): string {
  const byBp: Record<Breakpoint, string[]> = { desktop: [], tablet: [], mobile: [] };
  for (const n of nodes) {
    let hidden = false;
    for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
      const v = n.style[bp]?.hidden;
      if (v !== undefined) hidden = v;
      if (hidden) byBp[bp].push(`.inv-root .${nodeClass(n.id)}`);
    }
  }
  return (['desktop', 'tablet', 'mobile'] as const)
    .filter((bp) => byBp[bp].length)
    .map((bp) => `@container inv ${BP_RANGE[bp]}{${byBp[bp].join(',')}{display:none!important}}`)
    .join('');
}

/** Folha de estilos completa do documento. */
export function documentCss(doc: InviteDoc): string {
  const nodes = Object.values(doc.nodes);
  const parts = [customFontsCss(doc.customFonts), themeCss(doc.theme), `.inv-root{background:${fillToCss(doc.page.background)}}`];
  parts.push(nodes.map((n) => nodeRules(n, 'desktop', doc.page.contentWidth)).join(''));
  for (const bp of ['tablet', 'mobile'] as const) {
    const rules = nodes.map((n) => (n.style[bp] || n.frame?.[bp] ? nodeRules(n, bp, doc.page.contentWidth) : '')).join('');
    if (rules) parts.push(`@container inv (max-width:${BREAKPOINT_MAX[bp]}px){${rules}}`);
  }
  parts.push(hiddenRules(nodes));
  // por último: o CSS adicional pode ajustar o que está acima
  parts.push(scopeCss(doc.page.customCss));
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
    if (n.type === 'rsvp' || n.type === 'guestbook') {
      for (const p of Object.values(n.props.parts ?? {})) if (p?.fontFamily && !p.fontFamily.startsWith('$')) set.add(p.fontFamily);
    }
    if (n.type === 'text') {
      for (const m of n.props.html.matchAll(/font-family:\s*['"]?([^;'"]+)/g)) set.add(m[1].trim());
    }
  }
  // fontes que só o CSS adicional usa (ex.: os textos do programa num modelo)
  for (const m of (doc.page.customCss ?? '').matchAll(/font-family:\s*['"]?([^;'",}]+)/g)) set.add(m[1].trim());
  // as personalizadas vêm por @font-face, não do Google Fonts
  const custom = new Set((doc.customFonts ?? []).map((f) => f.family));
  return [...set].filter((f) => f && !custom.has(f));
}
