// Conversão de uma página do Elementor (JSON _elementor_data) num documento de convite.
//
// Princípios:
//  - Fidelidade visual primeiro: cores e medidas convertidas para valores reais; as mais
//    usadas viram tema no fim (tokenize), para a troca de tema funcionar.
//  - Ids estáveis: cada nó usa o id do Elementor (reimportar dá os mesmos ids).
//  - Nada inseguro passa: scripts e CSS dos widgets HTML ficam de fora (relatório).
//  - Tudo o que não é convertido fica no relatório, para revisão.
import type { Accordion, Action, Animation, Breakpoint, Divider, Fill, Frame, InviteDoc, Node, NodeOf, Spacing, Style } from '../../documento/schema';
import { BREAKPOINTS, BREAKPOINT_CANVAS, SCHEMA_VERSION } from '../../documento/schema';
import { DEFAULT_THEME } from '../../documento/factory';
import { parsePhpOrJson, type WordPressData, type WpPost } from '../wordpress';
import { cleanClassName } from '../../render/customCss';
import { iconImageUrl, iconSvg, type ElementorIcon } from './icons';
import {
  color, dimensions, get, isYes, readKit, sliderPx, sliderToLength, textAlign, typography,
  type Kit, type Settings,
} from './values';

export interface ElementorElement {
  id: string;
  elType: 'container' | 'section' | 'column' | 'widget';
  widgetType?: string;
  settings?: Settings;
  elements?: ElementorElement[];
}

export interface ImportReport {
  wpId: number;
  slug: string;
  titulo: string;
  nos: number;
  convertidos: Record<string, number>;
  ignorados: Record<string, number>;
  avisos: string[];
  fontesPersonalizadas: string[];
  musica?: string;
  /** Regras de CSS adicional trazidas (página e elementos). */
  cssPersonalizado?: number;
}

interface Ctx {
  wp: WordPressData;
  kit: Kit;
  nodes: Record<string, Node>;
  report: ImportReport;
  music?: string;
  sectionWidth: Record<Breakpoint, number>;
  /** A converter o conteúdo do ecrã de abertura (os botões sem ligação passam a "Abrir o convite"). */
  inCover?: boolean;
  /** Ficheiros copiados para o nosso armazenamento: URL do WordPress → URL novo. */
  assetMap: Record<string, string>;
  /** O convite tinha o bloqueio "ver no telemóvel" (QR code no computador). */
  desktopLock?: boolean;
  /** CSS dos elementos ("selector" já trocado pela classe do elemento). */
  css: string[];
}

export interface ConvertOptions {
  /** URL do WordPress → URL da cópia (ex.: animações Lottie copiadas para o Sanity). */
  assetMap?: Record<string, string>;
}

const JUSTIFY: Record<string, Style['justify']> = {
  'flex-start': 'start', start: 'start', center: 'center', 'flex-end': 'end', end: 'end',
  'space-between': 'space-between', 'space-around': 'space-around', 'space-evenly': 'space-evenly',
};
const ALIGN: Record<string, Style['align']> = { 'flex-start': 'start', start: 'start', center: 'center', 'flex-end': 'end', end: 'end', stretch: 'stretch' };
const ALIGN_SELF: Record<string, Style['alignSelf']> = { 'flex-start': 'start', start: 'start', center: 'center', 'flex-end': 'end', end: 'end', stretch: 'stretch', left: 'start', right: 'end' };

const bump = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1; };

// ─── Estilos comuns ───────────────────────────────────────────────────────────

type RStyle = Partial<Record<Breakpoint, Style>>;

function merge(...parts: RStyle[]): NodeOf<'text'>['style'] {
  const out: RStyle = {};
  for (const p of parts) for (const bp of BREAKPOINTS) if (p[bp] && Object.keys(p[bp]!).length) out[bp] = { ...out[bp], ...p[bp] };
  return { desktop: out.desktop ?? {}, ...(out.tablet ? { tablet: out.tablet } : {}), ...(out.mobile ? { mobile: out.mobile } : {}) };
}

function perBp(fn: (bp: Breakpoint) => Style | undefined): RStyle {
  const out: RStyle = {};
  for (const bp of BREAKPOINTS) {
    const v = fn(bp);
    if (v && Object.values(v).some((x) => x !== undefined)) out[bp] = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) as Style;
  }
  return out;
}

/** URL de uma imagem do Elementor ({url,id}), corrigindo endereços de ambientes antigos pelo id. */
function imageUrl(v: unknown, ctx: Ctx): string | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const img = v as { url?: string; id?: number | string };
  const id = Number(img.id);
  if (id && ctx.wp.attachments.has(id)) return ctx.wp.attachments.get(id);
  if (!img.url) return undefined;
  const local = /^https?:\/\/site\.local\//.test(img.url);
  const path = img.url.match(/\/wp-content\/uploads\/(.+)$/)?.[1];
  if (path && ctx.wp.attachmentByPath.has(path)) return ctx.wp.attachments.get(ctx.wp.attachmentByPath.get(path)!);
  if (local) return undefined;
  return img.url.replace(/^http:\/\/(?!localhost)/, 'https://');
}

function imageSize(v: unknown, ctx: Ctx): { w: number; h: number } | undefined {
  const id = Number((v as { id?: number } | undefined)?.id);
  return id ? ctx.wp.attachmentSizes.get(id) : undefined;
}

/** Fundo (prefixo "background" ou "_background"). */
function background(s: Settings, prefix: string, ctx: Ctx, bp: Breakpoint): Fill | undefined {
  const type = s[`${prefix}_background`];
  if (type === 'gradient') {
    const a = color(s, `${prefix}_color`, ctx.kit) ?? 'transparent';
    const b = color(s, `${prefix}_color_b`, ctx.kit) ?? 'transparent';
    const at = (k: string, d: number) => Number((s[k] as { size?: number } | undefined)?.size ?? d);
    if (bp !== 'desktop') return undefined;
    return {
      kind: 'gradient',
      type: s[`${prefix}_gradient_type`] === 'radial' ? 'radial' : 'linear',
      angle: at(`${prefix}_gradient_angle`, 180),
      stops: [{ color: a, at: at(`${prefix}_color_stop`, 0) }, { color: b, at: at(`${prefix}_color_b_stop`, 100) }],
    };
  }
  if (type === 'slideshow') {
    if (bp !== 'desktop') return undefined;
    const first = (s[`${prefix}_slideshow_gallery`] as unknown[] | undefined)?.[0];
    const src = imageUrl(first, ctx);
    return src ? { kind: 'image', src, size: 'cover', position: 'center center', repeat: false } : undefined;
  }
  if (type !== 'classic') return undefined;
  const img = imageUrl(get(s, `${prefix}_image`, bp), ctx);
  const col = color(s, `${prefix}_color`, ctx.kit, bp);
  if (img) {
    const size = get(s, `${prefix}_size`, bp) ?? s[`${prefix}_size`];
    const pos = get(s, `${prefix}_position`, bp) ?? s[`${prefix}_position`];
    return {
      kind: 'image',
      src: img,
      size: customBgSize(s, prefix, bp, size) ?? (size === 'contain' ? 'contain' : size === 'auto' ? 'auto' : 'cover'),
      position: customBgPosition(s, prefix, bp, pos) ?? (typeof pos === 'string' && pos && pos !== 'initial' ? pos : 'center center'),
      repeat: (get(s, `${prefix}_repeat`, bp) ?? s[`${prefix}_repeat`]) === 'repeat',
      fixed: s[`${prefix}_attachment`] === 'fixed' ? true : undefined,
      backColor: col,
    };
  }
  if (col && bp === 'desktop') return { kind: 'color', color: col };
  if (col) return { kind: 'color', color: col };
  return undefined;
}

const notEmpty = (v: unknown) => v !== undefined && v !== '' && !(typeof v === 'object' && v !== null && (v as { size?: unknown }).size === '');

/** Valor com herança: o do aparelho ou o do maior acima dele. */
function inherited(s: Settings, key: string, bp: Breakpoint): unknown {
  for (const b of BREAKPOINTS.slice(0, BREAKPOINTS.indexOf(bp) + 1).reverse()) {
    const v = get(s, key, b);
    if (notEmpty(v)) return v;
  }
  return undefined;
}

const OVERLAY_RESPONSIVE = ['opacity', 'color_stop', 'color_b_stop', 'gradient_angle'].map((k) => `background_overlay_${k}`);
/** O aparelho muda a sobreposição (no telemóvel é muitas vezes mais suave ou mais curta). */
const overlayOverride = (s: Settings, bp: Breakpoint) => bp !== 'desktop' && OVERLAY_RESPONSIVE.some((k) => notEmpty(get(s, k, bp)));

/** Sobreposição (cor ou degradê) por cima do fundo (background_overlay_*). */
/** Tamanho "à medida" do Elementor (ex.: 237px de largura). */
function customBgSize(s: Settings, prefix: string, bp: Breakpoint, size: unknown): string | undefined {
  if (size !== 'initial') return undefined;
  const w = inherited(s, `${prefix}_bg_width`, bp) as { size?: unknown; unit?: string } | undefined;
  return Number(w?.size) > 0 ? `${Number(w!.size)}${w!.unit ?? 'px'} auto` : undefined;
}

/** Posição "à medida" do Elementor (x e y). */
function customBgPosition(s: Settings, prefix: string, bp: Breakpoint, pos: unknown): string | undefined {
  if (pos !== 'initial') return undefined;
  const at = (k: string) => {
    const v = inherited(s, `${prefix}_${k}pos`, bp) as { size?: unknown; unit?: string } | undefined;
    return v && v.size !== '' && v.size !== undefined ? `${Number(v.size)}${v.unit ?? 'px'}` : '0';
  };
  return `${at('x')} ${at('y')}`;
}

/** Imagem de sobreposição (padrão por cima do fundo, com transparência): uma camada atrás do conteúdo. */
function overlayImageCss(id: string, s: Settings, ctx: Ctx): void {
  if (s.background_overlay_background !== 'classic') return;
  // (as imagens trazem "size": "", por isso a herança comum não as vê)
  const src = ['mobile', 'tablet', 'desktop'].map((bp) => imageUrl(get(s, 'background_overlay_image', bp as Breakpoint), ctx)).find(Boolean);
  if (!src || src.includes('[uc_local]')) return; // ficheiro interno de um plugin: não se via
  const size = inherited(s, 'background_overlay_size', 'mobile');
  const pos = inherited(s, 'background_overlay_position', 'mobile');
  const repeat = inherited(s, 'background_overlay_repeat', 'mobile');
  const op = Number((inherited(s, 'background_overlay_opacity', 'mobile') as { size?: unknown } | undefined)?.size);
  const sel = `.inv-n-e${id}`;
  ctx.css.push(`${sel}{isolation:isolate;position:relative}`);
  ctx.css.push(`${sel}::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;background-image:url("${src}");background-size:${customBgSize(s, 'background_overlay', 'mobile', size) ?? (typeof size === 'string' && size !== 'initial' && size ? size : 'cover')};background-position:${customBgPosition(s, 'background_overlay', 'mobile', pos) ?? (typeof pos === 'string' && pos ? pos : 'center center')};background-repeat:${typeof repeat === 'string' && repeat ? repeat : 'repeat'};opacity:${Number.isFinite(op) ? op : 0.5}}`);
}

function withOverlay(fill: Fill | undefined, s: Settings, ctx: Ctx, bp: Breakpoint = 'desktop'): Fill | undefined {
  const kind = s.background_overlay_background;
  if (kind !== 'gradient' && kind !== 'classic') return fill;
  const num = (key: string, d: number) => {
    const n = Number((inherited(s, key, bp) as { size?: number } | undefined)?.size);
    return Number.isFinite(n) ? n : d;
  };
  const op = num('background_overlay_opacity', 0.5);
  if (op <= 0) return fill;
  const isImage = fill?.kind === 'image';
  // fora do computador, um fundo sem imagem herda a sobreposição: só se repete se mudar
  if (!isImage && bp !== 'desktop' && !overlayOverride(s, bp)) return fill;
  const a = color(s, 'background_overlay_color', ctx.kit);
  if (kind === 'gradient') {
    const stops = [
      { color: applyOpacity(a ?? 'transparent', op), at: num('background_overlay_color_stop', 0) },
      { color: applyOpacity(color(s, 'background_overlay_color_b', ctx.kit) ?? 'transparent', op), at: num('background_overlay_color_b_stop', 100) },
    ];
    const angle = num('background_overlay_gradient_angle', 180);
    if (isImage) return { ...fill, overlayGradient: { angle, stops } };
    // uma cor sólida por baixo de um degradê translúcido continua a ser o que se vê
    if (fill?.kind === 'color' && !isTransparent(fill.color) && op < 1) return fill;
    return { kind: 'gradient', type: s.background_overlay_gradient_type === 'radial' ? 'radial' : 'linear', angle, stops };
  }
  if (!a || isTransparent(a)) return fill;
  const solid = applyOpacity(a, op);
  // sobreposição opaca: a imagem por baixo nunca se via (muitas vezes já nem existe)
  if (isImage) return alphaOf(solid) >= 1 ? { kind: 'color', color: a } : { ...fill, overlay: solid };
  return { kind: 'color', color: fill?.kind === 'color' ? blend(fill.color, solid) : solid };
}

const alphaOf = (c: string) => Number(c.match(/^rgba\([^)]*,\s*([\d.]+)\s*\)$/)?.[1] ?? 1);

/** Cor resultante de pôr uma cor translúcida por cima de outra. */
function blend(under: string, over: string): string {
  const rgb = (c: string) => {
    const hex = c.match(/^#([0-9a-f]{6})/i);
    if (hex) { const n = parseInt(hex[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    return m ? m[1].split(',').slice(0, 3).map(Number) : null;
  };
  const u = rgb(under);
  const o = rgb(over);
  if (!u || !o || isTransparent(under)) return over;
  const al = alphaOf(over);
  const [r, g, b] = u.map((x, i) => Math.round(x * (1 - al) + o[i] * al));
  return `rgb(${r},${g},${b})`;
}

/** Cor sem opacidade (#rrggbb00, rgba(...,0), "transparent"). */
const isTransparent = (c: string) => /^transparent$/i.test(c) || /^#[0-9a-f]{6}00$/i.test(c) || /^rgba\([^)]*,\s*0(\.0+)?\s*\)$/i.test(c);

function applyOpacity(c: string, op: number): string {
  const hex = c.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    const a = (hex[2] ? parseInt(hex[2], 16) / 255 : 1) * op;
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.round(a * 100) / 100})`;
  }
  const rgba = c.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, a = '1'] = rgba[1].split(',').map((x) => x.trim());
    return `rgba(${r},${g},${b},${Math.round(Number(a) * op * 100) / 100})`;
  }
  return c;
}

/** Borda (a largura por omissão do CSS é 3px e a cor é a do texto, herdada do kit). */
function border(s: Settings, prefix: string, ctx: Ctx, bp: Breakpoint = 'desktop'): Style['border'] | undefined {
  const style = s[`${prefix}_border`];
  if (!style || style === 'none') return undefined;
  const w = dimensions(get(s, `${prefix}_width`, bp));
  if (!w && bp !== 'desktop') return undefined;
  const width = w ? Math.max(0, ...w) : 3;
  return {
    width,
    style: (['solid', 'dashed', 'dotted', 'double'].includes(String(style)) ? style : 'solid') as 'solid',
    color: color(s, `${prefix}_color`, ctx.kit) ?? color(ctx.kit.raw, 'body_color', ctx.kit) ?? '#000000',
    ...(w && w.some((x) => x !== w[0]) ? { sides: w } : {}),
  };
}

function shadow(s: Settings, key: string, _ctx?: Ctx): Style['shadow'] | undefined {
  // o Elementor guarda o valor mesmo com a sombra desligada: só conta com o interruptor ativo
  if (s[`${key}_type`] !== 'yes') return undefined;
  const v = s[key] as { horizontal?: number; vertical?: number; blur?: number; spread?: number; color?: string } | undefined;
  if (!v) return undefined;
  return { x: Number(v.horizontal ?? 0), y: Number(v.vertical ?? 0), blur: Number(v.blur ?? 10), spread: Number(v.spread ?? 0), color: v.color ?? 'rgba(0,0,0,.15)' };
}

/** Separador "Avançado" dos widgets (prefixo "_") e dos contentores (sem prefixo). */
function advanced(s: Settings, ctx: Ctx, isContainer: boolean): RStyle {
  const p = isContainer ? '' : '_';
  return perBp((bp) => {
    const W = ctx.sectionWidth[bp];
    const st: Style = {
      margin: dimensions(get(s, `${p}margin`, bp), 16, W),
      padding: isContainer ? undefined : dimensions(get(s, '_padding', bp), 16, W),
      radius: (() => { const r = dimensions(get(s, isContainer ? 'border_radius' : '_border_radius', bp)); return r ? (r.every((x) => x === r[0]) ? r[0] : r) : undefined; })(),
    };
    // largura do widget dentro do contentor
    if (!isContainer) {
      const mode = get(s, '_element_width', bp);
      if (mode === 'initial') st.width = sliderToLength(get(s, '_element_custom_width', bp)) ?? undefined;
      else if (mode === 'auto') st.width = 'auto';
      else if (mode === 'inherit') st.width = '100%'; // "Largura total (100%)"
      const self = get(s, '_flex_align_self', bp);
      if (typeof self === 'string' && ALIGN_SELF[self]) st.alignSelf = ALIGN_SELF[self];
      if (get(s, '_flex_size', bp) === 'grow') st.grow = 1;
    }
    // ordem entre irmãos (Elementor: "início" / "fim" / número), com herança como o nosso estilo
    const order = get(s, '_flex_order', bp);
    if (order === 'start') st.order = -99999;
    else if (order === 'end') st.order = 99999;
    else if (order === 'custom') {
      const n = Number(get(s, '_flex_order_custom', bp));
      st.order = Number.isFinite(n) ? Math.round(n) : 0;
    }
    if (bp === 'desktop') {
      if (!isContainer) {
        const bg = background(s, '_background', ctx, bp);
        if (bg) st.background = bg;
        st.border = border(s, '_border', ctx);
        st.shadow = shadow(s, '_box_shadow_box_shadow', ctx);
      }
      const op = Number((s._opacity as { size?: number } | undefined)?.size);
      if (op >= 0 && op < 1) st.opacity = op;
    }
    const z = Number(get(s, isContainer ? 'z_index' : '_z_index', bp));
    if (get(s, isContainer ? 'z_index' : '_z_index', bp) !== undefined && get(s, isContainer ? 'z_index' : '_z_index', bp) !== '' && Number.isFinite(z)) st.zIndex = z;
    // o Elementor esconde só no aparelho indicado; no nosso modelo o tablet e o telemóvel
    // herdam do computador, por isso grava-se o valor de cada um quando algum está escondido
    if (s.hide_desktop || s.hide_tablet || s.hide_mobile) st.hidden = !!s[`hide_${bp}`];
    return st;
  });
}

const ENTRANCE: Record<string, Animation['entrance']> = {
  fadeIn: 'fade', fadeInUp: 'fade-up', fadeInDown: 'fade-down', fadeInLeft: 'fade-right', fadeInRight: 'fade-left',
  zoomIn: 'zoom', zoomInUp: 'zoom', zoomInDown: 'zoom', bounceIn: 'zoom', slideInUp: 'slide-up', slideInDown: 'fade-down',
  slideInLeft: 'fade-right', slideInRight: 'fade-left', flipInX: 'flip', flipInY: 'flip', lightSpeedIn: 'fade-left', rollIn: 'fade-right',
};

function animation(s: Settings, isContainer: boolean): Animation | undefined {
  const name = s[isContainer ? 'animation' : '_animation'];
  if (typeof name !== 'string' || !name || name === 'none') return undefined;
  const speed = s.animation_duration;
  return {
    entrance: ENTRANCE[name] ?? 'fade',
    duration: speed === 'slow' ? 2000 : speed === 'fast' ? 750 : 1250,
    delay: Number(s[isContainer ? 'animation_delay' : '_animation_delay'] ?? 0) || 0,
  };
}

function linkAction(link: unknown): Action | undefined {
  const url = (link as { url?: string } | undefined)?.url?.trim();
  if (!url) return undefined;
  if (url.startsWith('#')) return { kind: 'scroll', target: url.slice(1) };
  return { kind: 'url', href: url, newTab: (link as { is_external?: unknown }).is_external === 'on' || (link as { is_external?: unknown }).is_external === 'true' || true };
}

// ─── Posição livre (absoluta/fixa) ────────────────────────────────────────────

function freeFrames(s: Settings, isContainer: boolean, ctx: Ctx, size: { w?: number; h?: number }): NonNullable<Node['frame']> | null {
  const p = isContainer ? '' : '_';
  const pos = s[`${p}position`];
  if (pos !== 'absolute' && pos !== 'fixed') return null;
  // os deslocamentos têm sempre "_" (também nos contentores, onde a posição não tem)
  const o = Object.keys(s).some((k) => k.startsWith('_offset_')) ? '_' : p;
  const frames: Partial<Record<Breakpoint, Frame>> = {};
  let prev: Frame | undefined;
  // contentor absoluto sem largura: no Elementor ocupa a largura toda (width: 100%), e a altura
  // vem do conteúdo (min_height é só o mínimo). Ex.: contagem decrescente por cima da capa.
  const emptySize = (v: unknown) => { const sl = v as { size?: unknown } | undefined; return sl?.size === undefined || sl.size === ''; };
  const stretch = isContainer && BREAKPOINTS.every((bp) => emptySize(get(s, 'width', bp)));
  for (const bp of BREAKPOINTS) {
    const W = ctx.sectionWidth[bp];
    const toPx = (v: unknown, base: number) => {
      const sl = v as { unit?: string; size?: number | string } | undefined;
      const n = Number(sl?.size);
      if (sl?.size === '' || sl?.size === undefined || !Number.isFinite(n)) return undefined;
      if (sl.unit === '%') return (n / 100) * base;
      if (sl.unit === 'vw') return (n / 100) * W;
      if (sl.unit === 'vh') return (n / 100) * 800;
      return n;
    };
    const orientH = s[`${o}offset_orientation_h`] === 'end' ? 'end' : 'start';
    const orientV = s[`${o}offset_orientation_v`] === 'end' ? 'end' : 'start';
    const x = toPx(get(s, orientH === 'end' ? `${o}offset_x_end` : `${o}offset_x`, bp), W);
    const y = toPx(get(s, orientV === 'end' ? `${o}offset_y_end` : `${o}offset_y`, bp), 800);
    const wRaw = isContainer ? get(s, 'width', bp) : get(s, '_element_custom_width', bp);
    let w = toPx(wRaw, W) ?? (bp === 'desktop' ? size.w : undefined);
    const rot = Number((get(s, `${p}transform_rotateZ_effect`, bp) as { size?: number } | undefined)?.size);
    if (x === undefined && y === undefined && w === undefined && !Number.isFinite(rot) && prev) continue;
    w = w ?? prev?.w ?? 160;
    const ratio = size.w && size.h ? size.h / size.w : prev ? prev.h / prev.w : 1;
    const f: Frame = {
      anchorX: orientH === 'end' ? 'right' : 'left',
      ...(orientV === 'end' ? { anchorY: 'bottom' as const } : {}),
      x: Math.round(x ?? prev?.x ?? 0),
      y: Math.round(y ?? prev?.y ?? 0),
      w: Math.round(w),
      h: Math.round(size.h && !prev ? w * ratio : w * ratio),
      rotation: Number.isFinite(rot) ? rot : prev?.rotation ?? 0,
      z: Number(s[`${p}z_index`] ?? 1) || 1,
      ...(isYes(s[`${p}transform_flipX_effect`]) ? { flipX: true } : {}),
      ...(isYes(s[`${p}transform_flipY_effect`]) ? { flipY: true } : {}),
    };
    if (stretch) Object.assign(f, { anchorX: 'left', x: 0, w: W, stretch: true });
    if (isContainer) {
      const minH = get(s, 'min_height', bp) as { unit?: string; size?: number | string } | undefined;
      const h = minH?.unit === 'px' && Number(minH.size) > 0 ? Number(minH.size) : prev?.h ?? 100;
      Object.assign(f, { h: Math.round(h), autoHeight: true });
    }
    frames[bp] = f;
    prev = f;
  }
  if (!frames.desktop) return null;
  return frames as NonNullable<Node['frame']>;
}

// ─── Construção dos nós ───────────────────────────────────────────────────────

function add<T extends Node>(ctx: Ctx, node: T): T {
  // ids do Elementor podem repetir-se em páginas duplicadas à mão: garante unicidade
  let id = node.id;
  let i = 1;
  while (ctx.nodes[id]) id = `${node.id}-${i++}`;
  node.id = id;
  ctx.nodes[id] = node;
  return node;
}

function base<T extends Node['type']>(el: ElementorElement, type: T, parent: string | null, style: NodeOf<T>['style'], props: NodeOf<T>['props'], extra: Partial<Node> = {}): NodeOf<T> {
  return { id: `e${el.id}`, type, parent, position: 'flow', style, props, ...extra } as unknown as NodeOf<T>;
}

/** Converte um elemento e os filhos. Devolve os ids criados (um widget pode dar vários). */
function convertElement(el: ElementorElement, parent: string, ctx: Ctx, sectionId: string): string[] {
  const s = el.settings ?? {};
  if (hiddenByCss(s)) { bump(ctx.report.ignorados, `${el.widgetType ?? el.elType} escondido por CSS`); return []; }
  if (el.elType === 'container' || el.elType === 'section' || el.elType === 'column') {
    return [classesAndCss(el, convertContainer(el, parent, ctx, sectionId), ctx)];
  }
  if (el.elType !== 'widget' || !el.widgetType) return [];
  const created = convertWidget(el, s, parent, ctx, sectionId);
  if (created.length) {
    bump(ctx.report.convertidos, el.widgetType);
    classesAndCss(el, created[0], ctx);
  }
  return created;
}

const sameColor = (a: string | undefined, b: string | undefined) => {
  const hex = (c: string) => {
    const t = c.trim().toLowerCase();
    const short = t.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);
    if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
    const rgb = t.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
    if (rgb && (rgb[4] === undefined || Number(rgb[4]) === 1)) return `#${[rgb[1], rgb[2], rgb[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
    return t.replace(/^(#[0-9a-f]{6})ff$/, '$1');
  };
  return !!a && !!b && hex(a) === hex(b);
};

/**
 * Secções que só têm um texto da cor da página, sem fundo em nenhum aparelho nem classes
 * (ex.: um título branco sobre branco no fim de muitos convites): no original não se viam.
 * Só neste caso: noutros sítios o fundo pode vir de vídeo, slideshow ou CSS que não vemos.
 */
function dropInvisibleTexts(ctx: Ctx, root: string[], pageBg: Fill | undefined) {
  const pageColor = !pageBg ? '#ffffff' : pageBg.kind === 'color' ? pageBg.color : undefined;
  if (!pageColor) return;
  const plainBox = (n: Node) => !n.className && BREAKPOINTS.every((bp) => !n.style[bp]?.background || n.style[bp]!.background!.kind === 'none');
  for (const secId of root) {
    const sec = ctx.nodes[secId] as NodeOf<'section'>;
    if (!plainBox(sec)) continue;
    // desce pelos contentores sem fundo até ao único texto
    let n: Node | undefined = sec;
    const chain: Node[] = [];
    while (n && (n.type === 'section' || n.type === 'container') && n.children.length === 1 && plainBox(n)) {
      chain.push(n);
      n = ctx.nodes[n.children[0]];
    }
    if (!n || n.type !== 'text' || !plainBox(n)) continue;
    const colors = BREAKPOINTS.map((bp) => n!.style[bp]?.color).filter(Boolean);
    if (!colors.length || !colors.every((c) => sameColor(c, pageColor))) continue;
    delete ctx.nodes[n.id];
    (chain[chain.length - 1] as NodeOf<'container'>).children = [];
    for (const c of chain.slice(1)) delete ctx.nodes[c.id];
    sec.children = [];
    bump(ctx.report.ignorados, 'texto da cor do fundo (invisível)');
  }
}

/** CSS do elemento que só o esconde ("selector { display: none }"): nunca aparecia no convite. */
const hiddenByCss = (s: Settings) =>
  typeof s.custom_css === 'string' && /^\s*selector\s*\{\s*display\s*:\s*none\s*;?\s*\}\s*$/i.test(s.custom_css);

// widgets cujo CSS era para o HTML do próprio plugin (substituídos por blocos nossos)
const CSS_OF_REPLACED_WIDGETS = new Set(['eael-post-grid', 'pp-formidable-forms', 'html']);

/**
 * Classes do elemento (Avançado > Classes CSS) e o seu CSS próprio (Elementor Pro), que
 * passa para o CSS adicional da página com "selector" trocado por uma classe do elemento.
 */
function classesAndCss(el: ElementorElement, nodeId: string, ctx: Ctx): string {
  const s = el.settings ?? {};
  const node = ctx.nodes[nodeId];
  if (!node) return nodeId;
  const classes = cleanClassName(String(s.css_classes ?? s._css_classes ?? '')).split(' ').filter(Boolean);
  const css = typeof s.custom_css === 'string' ? s.custom_css.trim() : '';
  if (css && !CSS_OF_REPLACED_WIDGETS.has(el.widgetType ?? '')) {
    const own = `lx-${el.id}`;
    classes.push(own);
    ctx.css.push(css.replace(/\bselector\b/g, `.${own}`));
  }
  if (classes.length) node.className = [...new Set(classes)].join(' ');
  return nodeId;
}

function containerLayout(s: Settings, ctx: Ctx, top: boolean): RStyle {
  const kitPad = dimensions(ctx.kit.raw.container_padding) ?? [10, 10, 10, 10];
  return perBp((bp) => {
    const dir = get(s, 'flex_direction', bp);
    const gap = get(s, 'flex_gap', bp) as { size?: number | string; column?: string; row?: string; unit?: string } | undefined;
    const gapPx = gap ? Number(gap.size !== '' && gap.size !== undefined ? gap.size : gap.row ?? gap.column) : NaN;
    const justify = get(s, 'flex_justify_content', bp);
    const align = get(s, 'flex_align_items', bp);
    const wrap = get(s, 'flex_wrap', bp);
    const minH = sliderToLength(get(s, 'min_height', bp));
    // padding negativo: o Elementor junta os quatro lados numa declaração, que fica inválida (= 0)
    // em %, o valor herdado do computador recalcula-se para a largura deste aparelho
    const padSource = BREAKPOINTS.slice(0, BREAKPOINTS.indexOf(bp) + 1).reverse().map((b) => get(s, 'padding', b) as { unit?: string } | undefined).find((v) => dimensions(v, 16, 1));
    const padRaw = dimensions(get(s, 'padding', bp), 16, ctx.sectionWidth[bp]) ?? (padSource?.unit === '%' ? dimensions(padSource, 16, ctx.sectionWidth[bp]) : undefined);
    const pad = padRaw?.some((v) => v < 0) ? ([0, 0, 0, 0] as Spacing) : padRaw;
    const st: Style = {
      direction: dir === 'row' || dir === 'column' || dir === 'row-reverse' || dir === 'column-reverse' ? dir : bp === 'desktop' ? 'column' : undefined,
      justify: typeof justify === 'string' ? JUSTIFY[justify] : undefined,
      align: typeof align === 'string' ? ALIGN[align] : undefined,
      gap: Number.isFinite(gapPx) ? gapPx : bp === 'desktop' ? Number((ctx.kit.raw.space_between_widgets as { size?: number } | undefined)?.size ?? 20) : undefined,
      // regra do Elementor: no telemóvel as linhas quebram (e os contentores ocupam 100%)
      // salvo indicação em contrário — é assim que os cartões lado a lado ficam empilhados
      wrap: wrap === 'wrap' ? true : wrap === 'nowrap' ? false : bp === 'mobile' ? true : undefined,
      columns: (() => {
        if (s.container_type !== 'grid') return undefined;
        const n = Number((get(s, 'grid_columns_grid', bp) as { size?: unknown } | undefined)?.size);
        if (n >= 1 && n <= 12) return Math.round(n);
        return bp === 'mobile' ? 1 : undefined; // no telemóvel a grelha tem uma coluna por omissão
      })(),
      minHeight: minH,
      padding: pad ?? (bp === 'desktop' ? kitPad : undefined),
    };
    if (!top) {
      const cw = s.content_width;
      const width = sliderToLength(get(s, 'width', bp));
      // no telemóvel o Elementor põe os contentores a 100% (".e-con.e-flex { --width: 100% }"),
      // salvo largura própria para o telemóvel
      st.width = width ?? (bp === 'desktop' ? '100%' : bp === 'mobile' && hasWidth(s) ? '100%' : undefined);
      if (cw === 'boxed') st.maxWidth = sliderToLength(get(s, 'boxed_width', bp));
      else if (cw !== 'full') {
        // sem content_width = "boxed" (valor por omissão): o conteúdo fica numa caixa centrada
        // com boxed_width; em % equivale a margens interiores iguais dos dois lados
        const bw = get(s, 'boxed_width', bp) as { unit?: string; size?: number | string } | undefined;
        const pct = bw?.unit === '%' ? Number(bw.size) : NaN;
        if (pct > 0 && pct < 100) {
          const side = Math.round(((100 - pct) / 200) * ctx.sectionWidth[bp]);
          const prevPad = BREAKPOINTS.slice(0, BREAKPOINTS.indexOf(bp) + 1).reverse()
            .map((b) => dimensions(get(s, 'padding', b), 16, ctx.sectionWidth[b])).find(Boolean) ?? kitPad;
          st.padding = [prevPad[0], prevPad[1] + side, prevPad[2], prevPad[3] + side];
        }
      }
    } else if (s.content_width !== 'full') {
      st.maxWidth = sliderToLength(get(s, 'boxed_width', bp));
    }
    return st;
  });
}

/** O contentor tem largura própria no computador ou no tablet. */
const hasWidth = (s: Settings) => ['width', 'width_tablet'].some((k) => sliderToLength(s[k]) !== undefined);

function convertContainer(el: ElementorElement, parent: string | null, ctx: Ctx, sectionId: string | null): string {
  const s = el.settings ?? {};
  const top = parent === null;
  const fill = perBp((bp) => {
    let own = background(s, 'background', ctx, bp);
    // o fundo vem do computador e só a sobreposição muda neste aparelho
    if (!own && overlayOverride(s, bp)) own = background(s, 'background', ctx, 'desktop');
    return { background: withOverlay(own, s, ctx, bp) };
  });
  const look: RStyle = mergeR(
    { desktop: { shadow: shadow(s, 'box_shadow_box_shadow', ctx), overflow: s.overflow === 'hidden' ? 'hidden' : undefined } },
    perBp((bp) => ({ border: border(s, 'border', ctx, bp) })),
  );
  const style = merge(containerLayout(s, ctx, top), fill, look, advanced(s, ctx, true));
  for (const bp of BREAKPOINTS) if (style[bp]) style[bp] = Object.fromEntries(Object.entries(style[bp]!).filter(([, v]) => v !== undefined)) as Style;

  // contentor de topo fixo que ocupa o ecrã inteiro = ecrã de abertura (o script do convite
  // escondia-o ao carregar no botão). Outros contentores fixos (ex.: botão de música) não.
  const vh = (v: unknown) => { const sl = v as { unit?: string; size?: number } | undefined; return sl?.unit === 'vh' ? Number(sl.size) : 0; };
  const cover = top && s.position === 'fixed' && Math.max(vh(s.min_height), vh(s.min_height_mobile)) >= 80;
  if (cover) {
    style.desktop = { ...style.desktop, minHeight: style.desktop.minHeight ?? '100vh' };
    ctx.inCover = true;
  }
  overlayImageCss(el.id, s, ctx);
  const dividers = readDividers(s, ctx);
  // contentor fixo que não é capa (ex.: barra de navegação): fica preso em cima ou em baixo
  const pct = (v: unknown) => { const sl = v as { unit?: string; size?: number | string } | undefined; return sl?.unit === '%' && sl.size !== '' ? Number(sl.size) : NaN; };
  const yPct = Math.max(...['_offset_y', '_offset_y_tablet', '_offset_y_mobile', 'offset_y', 'offset_y_mobile'].map((k) => pct(s[k])).filter(Number.isFinite), -Infinity);
  const pinned = top && s.position === 'fixed' && !cover
    ? (s._offset_orientation_v === 'end' || (Number.isFinite(yPct) && yPct > 50) ? 'bottom' : 'top')
    : undefined;
  if (dividers || pinned) {
    // os recortes saem para fora do contentor: precisa de posição relativa (já tem) e de esconder o excesso
    style.desktop = { ...style.desktop, ...(dividers ? { overflow: 'hidden' as const } : {}) };
  }
  const node = top
    ? add(ctx, base(el, 'section', null, style, {
        contentWidth: s.content_width === 'full' ? 'full' : 'boxed',
        anchor: typeof s._element_id === 'string' && s._element_id ? s._element_id : undefined,
        ...(cover ? { cover: true } : {}),
        ...(pinned ? { pinned } : {}),
        // efeito de deslocamento ao rolar: a barra entra quando o convidado desce
        ...(pinned && isYes(s.motion_fx_motion_fx_scrolling) && isYes(s.motion_fx_translateY_effect) ? { pinnedReveal: true } : {}),
        ...(dividers ? { dividers } : {}),
      }, { children: [] } as Partial<Node>))
    : add(ctx, base(el, 'container', parent, style, dividers ? { dividers } : {}, { children: [] } as Partial<Node>));
  const anim = animation(s, true);
  if (anim) node.animation = anim;
  if (!top) {
    const frames = freeFrames(s, true, ctx, {});
    if (frames && sectionId) {
      node.position = 'free';
      node.frame = frames;
      node.parent = sectionId;
      // largura toda + altura pelo conteúdo reproduz o Elementor; com largura própria, é aproximado
      if (!frames.desktop.stretch) ctx.report.avisos.push(`contentor ${el.id} com posição absoluta: posição aproximada`);
    }
  }
  const secId = top ? node.id : sectionId!;
  const children: string[] = [];
  for (const child of el.elements ?? []) {
    const ids = convertElement(child, node.id, ctx, secId);
    if (child.elType === 'widget' && child.settings?._element_width !== 'initial') autoWidthInRows(style, ids.map((id) => ctx.nodes[id]));
    for (const id of ids) {
      const n = ctx.nodes[id];
      // elementos livres ficam sempre na secção (as posições são relativas a ela)
      if (n.position === 'free' && node.id !== secId) {
        n.parent = secId;
        (ctx.nodes[secId] as NodeOf<'section'>).children.push(id);
      } else children.push(id);
    }
  }
  (node as NodeOf<'container'>).children.push(...children);
  if (cover) ctx.inCover = false;
  return node.id;
}

/**
 * No Elementor, um widget num contentor em linha tem a largura do conteúdo (só ocupa a linha
 * toda numa coluna). Os nossos widgets compostos (caixas de ícone, listas...) vêm com 100%:
 * nos aparelhos em que o pai está em linha passam a "auto".
 */
function autoWidthInRows(parent: RStyle, nodes: Node[]) {
  const resolved = (n: Node, bp: Breakpoint) =>
    BREAKPOINTS.slice(0, BREAKPOINTS.indexOf(bp) + 1).reduce<Style['width']>((w, b) => n.style[b]?.width ?? w, undefined);
  for (const n of nodes) {
    if (!n || n.position === 'free') continue;
    const original = Object.fromEntries(BREAKPOINTS.map((bp) => [bp, resolved(n, bp)])) as Record<Breakpoint, Style['width']>;
    let dir = 'column';
    for (const bp of BREAKPOINTS) {
      dir = parent[bp]?.direction ?? dir;
      if (original[bp] !== '100%') continue;
      const want = dir === 'row' ? 'auto' : '100%';
      if (resolved(n, bp) !== want) n.style[bp] = { ...n.style[bp], width: want };
    }
  }
}

function textStyle(s: Settings, ctx: Ctx, prefix: string, colorKey: string, alignKey: string): RStyle {
  const typo = typography(s, prefix, ctx.kit);
  const col = perBp((bp) => ({ color: color(s, colorKey, ctx.kit, bp), textAlign: textAlign(s, alignKey, bp) }));
  const ts = s.text_shadow_text_shadow as { horizontal?: number; vertical?: number; blur?: number; color?: string } | undefined;
  const shadowSt: RStyle = s.text_shadow_text_shadow_type === 'yes' && ts
    ? { desktop: { textShadow: { x: Number(ts.horizontal ?? 0), y: Number(ts.vertical ?? 0), blur: Number(ts.blur ?? 10), spread: 0, color: ts.color ?? 'rgba(0,0,0,.3)' } } }
    : {};
  return { ...mergeR(typo, col, shadowSt) };
}

/**
 * Valores por omissão (kit, tema) por baixo dos do elemento. Como no CSS do Elementor, um valor do
 * elemento num aparelho maior ganha ao do kit num menor (a regra do elemento não tem @media).
 */
function underlay(base: RStyle, own: RStyle): RStyle {
  const out: RStyle = {};
  const ownKeys = new Set<string>();
  for (const bp of BREAKPOINTS) {
    for (const k of Object.keys(own[bp] ?? {})) ownKeys.add(k);
    const kept = Object.fromEntries(Object.entries(base[bp] ?? {}).filter(([k]) => !ownKeys.has(k)));
    out[bp] = { ...kept, ...own[bp] } as Style;
  }
  return out;
}

/** Tipografia e cor do kit para um prefixo ("body", "h2", ...). */
function kitText(ctx: Ctx, prefix: string): RStyle {
  return mergeR(typography(ctx.kit.raw, `${prefix}_typography`, ctx.kit), { desktop: { color: color(ctx.kit.raw, `${prefix}_color`, ctx.kit) } });
}

/**
 * Texto corrido do Elementor: o corpo do kit, com a entrelinha 1.5 do tema (hello-elementor) e o
 * espaço depois de cada parágrafo do kit (paragraph_spacing).
 */
function kitBody(ctx: Ctx): RStyle {
  const sp = ctx.kit.raw.paragraph_spacing as { unit?: string; size?: number | string } | undefined;
  const em = Number(sp?.size);
  const spacing = sp?.size !== '' && Number.isFinite(em) ? (sp?.unit === 'px' ? Math.round((em / 16) * 100) / 100 : em) : undefined;
  return mergeR({ desktop: { lineHeight: 1.5, ...(spacing !== undefined ? { paragraphSpacing: spacing } : {}) } }, kitText(ctx, 'body'));
}

function mergeR(...parts: RStyle[]): RStyle {
  const out: RStyle = {};
  for (const p of parts) for (const bp of BREAKPOINTS) if (p[bp]) out[bp] = { ...out[bp], ...p[bp] };
  return out;
}

function withFree<T extends Node>(node: T, s: Settings, ctx: Ctx, size: { w?: number; h?: number }, sectionId: string): T {
  const frames = freeFrames(s, false, ctx, size);
  if (frames) {
    node.position = 'free';
    node.frame = frames;
    node.parent = sectionId;
    // largura/margens do fluxo não se aplicam a um elemento livre
    for (const bp of BREAKPOINTS) {
      const st = node.style[bp];
      if (st) { delete st.width; delete st.margin; delete st.alignSelf; }
    }
  }
  return node;
}

function convertWidget(el: ElementorElement, s: Settings, parent: string, ctx: Ctx, sectionId: string): string[] {
  const adv = advanced(s, ctx, false);
  const anim = animation(s, false);
  const finish = <T extends Node>(n: T, size: { w?: number; h?: number } = {}): string[] => {
    if (anim) n.animation = anim;
    withFree(n, s, ctx, size, sectionId);
    add(ctx, n);
    return [n.id];
  };

  switch (el.widgetType) {
    case 'heading':
    case 'elementskit-heading':
    case 'animated-headline': {
      const tagRaw = String(s.header_size ?? 'h2');
      const tag = (['h1', 'h2', 'h3', 'h4'].includes(tagRaw) ? tagRaw : tagRaw === 'p' || tagRaw === 'span' ? 'p' : tagRaw.startsWith('h') ? 'h4' : 'div') as 'h1';
      const title = String(s.title ?? s.ekit_heading_title ?? [s.before_text, s.highlighted_text ?? s.rotating_text, s.after_text].filter(Boolean).join(' ') ?? '');
      // .elementor-heading-title tem line-height 1; os estilos do kit para h1–h6 sobrepõem-se
      const kitHeading = /^h[1-6]$/.test(tagRaw) ? kitText(ctx, tagRaw) : {};
      const own = textStyle(s, ctx, 'typography', 'title_color', 'align');
      return finish(base(el, 'text', parent, merge(underlay(mergeR({ desktop: { lineHeight: 1 } }, kitHeading), own), adv), { html: title.replace(/<br\s*\/?>\s*\r?\n/gi, '<br>').replace(/\r?\n/g, '<br>'), tag }));
    }
    case 'text-editor':
      return finish(base(el, 'text', parent, merge(underlay(kitBody(ctx), textStyle(s, ctx, 'typography', 'text_color', 'align')), adv), { html: String(s.editor ?? ''), tag: 'div' }));
    case 'blockquote':
      return convertBlockquote(el, s, parent, ctx, adv, anim);
    case 'image': {
      const filtro = cssFilter(s);
      if (filtro) ctx.css.push(`.inv-n-e${el.id} img,img.inv-n-e${el.id}{filter:${filtro}}`);
      const src = imageUrl(s.image, ctx) ?? '';
      const size = imageSize(s.image, ctx);
      const st = mergeR(
        perBp((bp) => ({
          width: sliderToLength(get(s, 'width', bp)),
          maxWidth: sliderToLength(get(s, 'space', bp)),
          height: sliderToLength(get(s, 'height', bp)),
          objectFit: get(s, 'object-fit', bp) === 'contain' ? 'contain' : get(s, 'object-fit', bp) === 'cover' ? 'cover' : undefined,
          alignSelf: (() => { const a = get(s, 'align', bp); return typeof a === 'string' ? ALIGN_SELF[a] : undefined; })(),
          radius: (() => { const r = dimensions(get(s, 'image_border_radius', bp)); return r ? (r.every((x) => x === r[0]) ? r[0] : r) : undefined; })(),
          opacity: bp === 'desktop' ? (() => { const o = Number((s.opacity as { size?: number } | undefined)?.size); return o >= 0 && o < 1 ? o : undefined; })() : undefined,
        })),
        perBp((bp) => ({ border: border(s, 'image_border', ctx, bp) })),
        adv,
      );
      // no Elementor o invólucro ocupa a linha e a imagem fica centrada, no seu tamanho natural
      if (!BREAKPOINTS.some((bp) => st[bp]?.width !== undefined)) st.desktop = { ...st.desktop, width: '100%', ...(size && !/\.svg/i.test(src) && st.desktop?.maxWidth === undefined ? { maxWidth: size.w } : {}) };
      if (!BREAKPOINTS.some((bp) => st[bp]?.alignSelf)) st.desktop = { ...st.desktop, alignSelf: 'center' };
      const action = s.link_to === 'custom' ? linkAction(s.link) : undefined;
      const isFree = s._position === 'absolute' || s._position === 'fixed';
      // imagens soltas por cima do conteúdo (flores, ramos...) são decorações
      if (isFree) {
        const w = sliderPx(s._element_custom_width) ?? sliderPx(s.width) ?? size?.w ?? 200;
        return finish(base(el, 'decoration', parent, merge(st), { src }), { w, h: size ? (w * size.h) / size.w : w });
      }
      return finish(base(el, 'image', parent, merge(st), { src, alt: String((s.image as { alt?: string } | undefined)?.alt ?? ''), mask: 'none', ...(action ? { action } : {}) }));
    }
    case 'button':
    case 'elementskit-button':
    case 'elementskit-creative-button': {
      const label = String(s.text ?? s.ekit_btn_text ?? 'Botão');
      const kitBg = color(ctx.kit.raw, 'button_background_color', ctx.kit);
      const bg = s.background_background === 'gradient'
        ? background(s, 'background', ctx, 'desktop')
        : (() => { const c = color(s, 'background_color', ctx.kit) ?? kitBg; return c ? ({ kind: 'color', color: c } as Fill) : undefined; })();
      const st = mergeR(
        kitButton(ctx),
        typography(s, 'typography', ctx.kit),
        perBp((bp) => ({
          color: color(s, 'button_text_color', ctx.kit, bp),
          padding: dimensions(get(s, 'text_padding', bp)),
          radius: (() => { const r = dimensions(get(s, 'border_radius', bp)); return r ? (r.every((x) => x === r[0]) ? r[0] : r) : undefined; })(),
          alignSelf: (() => { const a = get(s, 'align', bp); return a === 'justify' ? 'stretch' : typeof a === 'string' ? ALIGN_SELF[a] : undefined; })(),
        })),
        { desktop: { background: bg, border: border(s, 'border', ctx), shadow: shadow(s, 'button_box_shadow_box_shadow', ctx) } },
        wrapperPaddingAsMargin(adv),
      );
      const action = linkAction(s.link) ?? (ctx.inCover ? ({ kind: 'open' } as Action) : ({ kind: 'none' } as Action));
      const icon = iconSvg(s.selected_icon as ElementorIcon);
      return finish(base(el, 'button', parent, merge(st), { label, action, ...(icon ? { icon } : {}) }));
    }
    case 'divider': {
      const look = String(s.style ?? 'solid');
      const icon = s.look === 'line_icon' ? iconSvg(s.icon as ElementorIcon) ?? iconImageUrl(s.icon as ElementorIcon) : null;
      const variant = icon ? 'icon' : look === 'double' ? 'double' : look === 'dotted' ? 'dots' : 'line';
      // o espaço por cima e por baixo da linha (15px por omissão) soma-se ao padding do invólucro
      let gap = 15;
      let wrap: Spacing = [0, 0, 0, 0];
      const pad = perBp((bp) => {
        const g = sliderPx(get(s, 'gap', bp));
        const w = adv[bp]?.padding;
        if (g === undefined && !w && bp !== 'desktop') return undefined;
        gap = g ?? gap;
        wrap = w ?? wrap;
        return { padding: [wrap[0] + gap, wrap[1], wrap[2] + gap, wrap[3]] as Spacing };
      });
      const advNoPad = Object.fromEntries(Object.entries(adv).map(([bp, st]) => [bp, { ...st, padding: undefined }])) as RStyle;
      const st = mergeR(
        perBp((bp) => ({
          width: sliderToLength(get(s, 'width', bp)),
          alignSelf: (() => { const a = get(s, 'align', bp); return typeof a === 'string' ? ALIGN_SELF[a] : undefined; })(),
        })),
        // cor por omissão do widget: #0c0d0e
        { desktop: { color: color(s, 'color', ctx.kit) ?? '#0c0d0e' } },
        advNoPad,
        pad,
      );
      const weight = sliderPx(s.weight);
      const iconSize = sliderPx(s.icon_size);
      return finish(base(el, 'divider', parent, merge(st), {
        variant,
        ...(icon ? { icon, iconSize: iconSize ?? 20 } : {}),
        ...(weight && weight !== 1 ? { thickness: Math.min(20, weight) } : {}),
      }));
    }
    case 'spacer': {
      const st = mergeR(perBp((bp) => ({ height: sliderPx(get(s, 'space', bp)) })), adv);
      if (!st.desktop?.height) st.desktop = { ...st.desktop, height: 50 };
      return finish(base(el, 'spacer', parent, merge(st), {}));
    }
    case 'icon': {
      const icon = s.selected_icon as ElementorIcon | undefined;
      const sizeR = perBp((bp) => { const v = sliderPx(get(s, 'size', bp)); return { width: v, height: v }; });
      const st = mergeR(sizeR, { desktop: { color: color(s, 'primary_color', ctx.kit), alignSelf: 'center' } }, adv);
      // botão de música fixo no ecrã: substituído pelo leitor de música do convite
      if (s._position === 'fixed') { bump(ctx.report.ignorados, 'icon (botão fixo de música)'); return []; }
      const img = iconImageUrl(icon);
      const px = sliderPx(s.size) ?? 50;
      if (img) return finish(base(el, 'image', parent, merge(wrapperPaddingAsMargin(st)), { src: img, alt: '', mask: 'none' }), { w: px, h: px });
      const svg = iconSvg(icon);
      if (!svg) { bump(ctx.report.ignorados, `icon (${String(icon?.value ?? 'vazio')})`); return []; }
      if (!st.desktop?.width) st.desktop = { ...st.desktop, width: px, height: px };
      return finish(base(el, 'icon', parent, merge(st), { svg, ...(linkAction(s.link) ? { action: linkAction(s.link) } : {}) }), { w: px, h: px });
    }
    case 'icon-box':
    case 'elementskit-image-box':
    case 'call-to-action':
      return convertBox(el, s, parent, ctx, adv, anim);
    case 'social-icons':
    case 'elementskit-social-media': {
      const list = (s.social_icon_list as Settings[] | undefined) ?? [];
      const box = add(ctx, base(el, 'container', parent, merge(
        { desktop: { direction: 'row', justify: 'center', gap: 5, width: 'auto', padding: [0, 0, 0, 0] } },
        perBp((bp) => ({ gap: sliderPx(get(s, 'icon_spacing', bp)) })),
        adv,
      ), {}, { children: [] } as Partial<Node>));
      // a forma à volta do ícone: tamanho + padding (relativo ao tamanho do ícone), fundo e cantos
      const custom = s.icon_color === 'custom';
      const fg = custom ? color(s, 'icon_secondary_color', ctx.kit) ?? '#ffffff' : color(s, 'icon_primary_color', ctx.kit);
      const bgc = custom ? color(s, 'icon_primary_color', ctx.kit) : undefined;
      const iconStyle = perBp((bp) => {
        const r = dimensions(get(s, 'border_radius', bp));
        if (bp !== 'desktop' && !notEmpty(get(s, 'icon_size', bp)) && !notEmpty(get(s, 'icon_padding', bp)) && !r) return undefined;
        const size = sliderPx(inherited(s, 'icon_size', bp)) ?? 25;
        const raw = inherited(s, 'icon_padding', bp) as { unit?: string; size?: number | string } | undefined;
        const pad = raw && raw.size !== undefined ? (raw.unit === 'px' ? Number(raw.size) : Number(raw.size) * size) : 0.5 * size;
        const total = Math.round(size + pad * 2);
        return { width: total, height: total, padding: [pad, pad, pad, pad] as Spacing, ...(r ? { radius: r[0] } : {}) };
      });
      list.forEach((item, i) => {
        const svg = iconSvg(item.social_icon as ElementorIcon);
        if (!svg) return;
        const n = add(ctx, base({ ...el, id: `${el.id}-${i}` }, 'icon', box.id, merge(iconStyle, { desktop: { ...(fg ? { color: fg } : {}), ...(bgc ? { background: { kind: 'color', color: bgc } as Fill } : {}) } }), { svg, ...(linkAction(item.link) ? { action: linkAction(item.link) } : {}) }));
        (box as NodeOf<'container'>).children.push(n.id);
      });
      return [box.id];
    }
    case 'countdown': {
      const st = mergeR(
        typography(s, 'digits_typography', ctx.kit),
        perBp((bp) => ({ gap: sliderPx(get(s, 'box_spacing', bp)) })),
        { desktop: { color: color(s, 'digits_color', ctx.kit) } },
        adv,
      );
      const boxed = !!(s.box_background_color || s.box_border_border);
      ctx.css.push(countdownCss(el.id, s, ctx));
      const labels = s.show_labels === '' ? { days: '', hours: '', minutes: '', seconds: '' } : {
        days: String(s.label_days || 'Dias'), hours: String(s.label_hours || 'Horas'), minutes: String(s.label_minutes || 'Minutos'), seconds: String(s.label_seconds || 'Segundos'),
      };
      return finish(base(el, 'countdown', parent, merge(st), {
        target: 'evento', // nos templates a contagem segue a data do evento de quem os usa
        show: { days: s.show_days !== '', hours: s.show_hours !== '', minutes: s.show_minutes !== '', seconds: s.show_seconds !== '' },
        labels, variant: boxed ? 'boxes' : 'minimal', finishedText: String(s.message_after_expire ?? ''),
      }));
    }
    case 'gallery':
    case 'image-gallery':
    case 'image-carousel':
    case 'media-carousel':
    case 'slides':
    case 'elementskit-gallery': {
      const raw = (s.gallery ?? s.wp_gallery ?? s.carousel ?? s.slides ?? []) as Settings[];
      const images = raw.map((g) => ({ src: imageUrl(g.image ?? g.background_image ?? g, ctx) ?? '', alt: '' })).filter((g) => g.src);
      const carousel = el.widgetType !== 'gallery' && el.widgetType !== 'image-gallery' && el.widgetType !== 'elementskit-gallery';
      const cols = Number(s.columns ?? s.gallery_columns ?? 3) || 3;
      const st = mergeR(perBp((bp) => ({ gap: sliderPx(get(s, 'image_spacing_custom', bp) ?? get(s, 'gap', bp)) })), { desktop: { width: '100%' } }, adv);
      return finish(base(el, 'gallery', parent, merge(st), { source: 'custom', images, layout: carousel ? 'carousel' : 'grid', columns: Math.min(6, Math.max(1, cols)) }));
    }
    case 'video': {
      const type = String(s.video_type ?? 'youtube');
      const url = String(type === 'hosted' ? (s.hosted_url as { url?: string } | undefined)?.url ?? '' : s[`${type}_url`] ?? s.youtube_url ?? '');
      return finish(base(el, 'video', parent, merge({ desktop: { width: '100%', aspectRatio: '16 / 9' } }, adv), {
        url, autoplay: isYes(s.autoplay), muted: isYes(s.mute), loop: isYes(s.loop), controls: s.controls !== '',
      }));
    }
    case 'lottie':
    case 'elementskit-lottie': {
      const original = imageUrl(s.source_json, ctx) ?? (s.source_external_url as { url?: string } | undefined)?.url ?? '';
      // widget Lottie deixado vazio no Elementor aponta para a imagem de exemplo do plugin
      if (!original || /\/elementor\/assets\/images\/placeholder\.png$/.test(original)) { bump(ctx.report.ignorados, 'lottie (sem ficheiro)'); return []; }
      const src = ctx.assetMap[original] ?? original;
      const st = mergeR(perBp((bp) => ({ width: sliderToLength(get(s, 'width', bp)) })), { desktop: { aspectRatio: '1 / 1', alignSelf: 'center' } }, adv);
      if (!st.desktop?.width) st.desktop = { ...st.desktop, width: 120 };
      const w = sliderPx(s.width) ?? 120;
      return finish(base(el, 'lottie', parent, merge(st), { src, loop: s.loop !== '', speed: 1 }), { w, h: w });
    }
    case 'pp-formidable-forms':
    case 'formidable':
    case 'form': {
      // o formulário do convite antigo era o das felicitações: passa a ser o bloco nativo
      ctx.css.push(guestbookCss(el.id, s, ctx));
      return finish(base(el, 'guestbook', parent, merge({ desktop: { width: '100%', maxWidth: 560 } }, adv), {
        title: '', buttonLabel: 'Enviar', showMessages: true,
        nameLabel: 'Digite o seu nome e apelido *', messageLabel: 'Por favor, digite uma mensagem de felicitação aos noivos. *', namePlaceholder: 'Ex.: António João',
      }));
    }
    case 'eael-post-grid':
      bump(ctx.report.ignorados, 'eael-post-grid (lista de felicitações: incluída no bloco Felicitações)');
      return [];
    case 'nested-accordion':
      return convertAccordion(el, s, parent, ctx, sectionId, adv);
    case 'nested-tabs':
    case 'nested-carousel': {
      // conteúdo aberto num contentor (o acordeão nativo fica para depois)
      const children = el.elements ?? [];
      const meaningful = children.flatMap((c) => c.elements ?? []).some((g) => g.widgetType !== 'eael-post-grid');
      if (!meaningful) { bump(ctx.report.ignorados, `${el.widgetType} (só com a lista de felicitações)`); return []; }
      ctx.report.avisos.push(`${el.widgetType} ${el.id}: conteúdo mostrado aberto`);
      const box = add(ctx, base(el, 'container', parent, merge({ desktop: { direction: 'column', gap: 16, width: '100%', padding: [0, 0, 0, 0] } }, adv), {}, { children: [] } as Partial<Node>));
      for (const c of children) for (const id of convertElement(c, box.id, ctx, sectionId)) {
        if (ctx.nodes[id].position === 'free') { ctx.nodes[id].parent = sectionId; (ctx.nodes[sectionId] as NodeOf<'section'>).children.push(id); }
        else (box as NodeOf<'container'>).children.push(id);
      }
      return [box.id];
    }
    case 'html':
      return convertHtml(el, s, parent, ctx, adv);
    case 'shortcode':
      bump(ctx.report.ignorados, `shortcode ${String(s.shortcode ?? '').slice(0, 30)}`);
      return [];
    default:
      bump(ctx.report.ignorados, `widget ${el.widgetType}`);
      return [];
  }
}

/**
 * O CSS da página tem efeitos de desenho? O mais comum ("html, body { overflow-x: hidden }",
 * para não haver deslocamento lateral) já é o comportamento do convite e não conta.
 */
export function hasDesignCss(css: string): boolean {
  const harmless = (decls: string) => decls.split(';').every((d) => !d.trim() || /^\s*(max-width|overflow(-x)?)\s*:/.test(d));
  const rest = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // "@supports not (overflow: clip) { html, body { overflow-x: hidden } }"
    .replace(/@supports[^{]*\{\s*[^{}]*\{([^{}]*)\}\s*\}/g, (all, decls: string) => (harmless(decls) ? '' : all))
    .replace(/(^|\})\s*(?:html|body)\s*(?:,\s*(?:html|body)\s*)*\{([^}]*)\}/g, (all, before: string, decls: string) => (harmless(decls) ? before : all))
    .trim();
  return /\{[^}]*:[^}]*\}/.test(rest);
}

/** A cor só conta com o tipo de borda definido; sem ele o Elementor usa a sua borda cinzenta. */
const accordionBorder = (s: Settings, ctx: Ctx): string =>
  (s.accordion_border_normal_border ? color(s, 'accordion_border_normal_color', ctx.kit) : undefined) ?? '#D5D8DC';

/** Filtro de imagem do Elementor (brilho, contraste, saturação, desfoque, matiz). */
function cssFilter(s: Settings): string | undefined {
  if (s.css_filters_css_filter !== 'custom') return undefined;
  const v = (key: string, def: number) => {
    const n = Number((s[`css_filters_${key}`] as { size?: unknown } | undefined)?.size);
    return Number.isFinite(n) ? n : def;
  };
  return `brightness(${v('brightness', 100)}%) contrast(${v('contrast', 100)}%) saturate(${v('saturate', 100)}%) blur(${v('blur', 0)}px) hue-rotate(${v('hue', 0)}deg)`;
}

/** Só tem a lista de felicitações (eael-post-grid), sem mais nada. */
const onlyGuestbookList = (el: ElementorElement): boolean =>
  el.widgetType === 'eael-post-grid' ||
  (!el.widgetType || el.widgetType === 'nested-accordion') && (el.elements ?? []).length > 0 && (el.elements ?? []).every(onlyGuestbookList);

/**
 * Acordeão do Elementor → acordeão nativo: cada item é um contentor com o seu título.
 * Os itens que só tinham a lista de felicitações saem (o bloco Felicitações já mostra as mensagens).
 */
function convertAccordion(el: ElementorElement, s: Settings, parent: string, ctx: Ctx, sectionId: string, adv: RStyle): string[] {
  const titles = ((s.items as { item_title?: string }[] | undefined) ?? []).map((it) => String(it.item_title ?? '').trim());
  const items = (el.elements ?? []).map((child, i) => ({ child, title: titles[i] || `Item ${i + 1}` }))
    .filter(({ child }) => (child.elements ?? []).length > 0 && !onlyGuestbookList(child));
  if (items.length === 0) {
    bump(ctx.report.ignorados, 'nested-accordion (só com a lista de felicitações)');
    const radius = dimensions(inherited(s, 'accordion_border_radius', 'mobile'))?.[0];
    const fill = background(s, 'accordion_background_normal', ctx, 'desktop');
    // o botão "Ver felicitações" fica no sítio do acordeão (o formulário é outro bloco)
    ctx.css.push(`.inv-n-e${el.id} .inv-guestbook-ver{${[
      `color:${color(s, 'normal_title_color', ctx.kit) ?? 'inherit'}`,
      fill?.kind === 'color' ? `background:${fill.color}` : 'background:transparent',
      radius !== undefined ? `border-radius:${radius}px` : '',
      `border:1px solid ${accordionBorder(s, ctx)}`,
      typographyCss(typography(s, 'title_typography', ctx.kit).desktop),
    ].filter(Boolean).join(';')}}`);
    return [add(ctx, base(el, 'guestbook', parent, merge({ desktop: { width: '100%' } }, adv), {
      title: '', buttonLabel: '', showMessages: true, mode: 'messages',
      messagesToggle: titles[0] || 'Ver felicitações',
      messagesToggleIcon: iconSvg(s.accordion_item_title_icon as ElementorIcon) ?? undefined,
    })).id];
  }

  const icon = String((s.accordion_item_title_icon as { value?: string } | undefined)?.value ?? '');
  const radius = dimensions(inherited(s, 'accordion_border_radius', 'mobile'))?.[0];
  const accordion: Accordion = {
    titles: items.map((it) => it.title),
    open: s.default_state === 'all_collapsed' ? 'none' : 'first',
    icon: /plus/.test(icon) ? 'plus' : 'chevron',
    ...(icon && !/plus|chevron|angle|caret/.test(icon) ? { leadIcon: iconSvg({ value: icon }) ?? undefined } : {}),
    ...(['center'].includes(String(inherited(s, 'accordion_item_title_position_horizontal', 'mobile'))) ? { centered: true } : {}),
    ...(inherited(s, 'accordion_item_title_icon_position', 'mobile') === 'end' ? { leadIconEnd: true } : {}),
    headerColor: color(s, 'normal_title_color', ctx.kit),
    headerFill: background(s, 'accordion_background_normal', ctx, 'desktop'),
    borderColor: accordionBorder(s, ctx),
    ...(radius !== undefined ? { radius: Math.min(60, Math.max(0, radius)) } : {}),
  };
  const st = mergeR({ desktop: { direction: 'column', gap: 10, width: '100%', padding: [0, 0, 0, 0] } }, typography(s, 'title_typography', ctx.kit), adv);
  const box = add(ctx, base(el, 'container', parent, merge(st), { accordion }, { children: [] } as Partial<Node>));
  bump(ctx.report.convertidos, 'nested-accordion (acordeão)');
  for (const { child } of items) {
    for (const id of convertElement(child, box.id, ctx, sectionId)) {
      if (ctx.nodes[id].position === 'free') { ctx.nodes[id].parent = sectionId; (ctx.nodes[sectionId] as NodeOf<'section'>).children.push(id); }
      else (box as NodeOf<'container'>).children.push(id);
    }
  }
  // um item pode ter dado mais (ou menos) do que um nó: os títulos acompanham os filhos que ficaram
  const nChildren = (box as NodeOf<'container'>).children.length;
  accordion.titles = Array.from({ length: nChildren }, (_, i) => accordion.titles[i] ?? `Item ${i + 1}`);
  return [box.id];
}

/**
 * No Elementor o "padding" do separador Avançado é do invólucro do widget, não do botão.
 * Num botão o nosso padding é o interior, por isso esse espaçamento passa a margem.
 */
function wrapperPaddingAsMargin(adv: RStyle): RStyle {
  const out: RStyle = {};
  for (const bp of BREAKPOINTS) {
    const st = adv[bp];
    if (!st) continue;
    const { padding, ...rest } = st;
    out[bp] = padding && padding.some((v) => v)
      ? { ...rest, margin: (rest.margin ?? [0, 0, 0, 0]).map((m, i) => m + padding[i]) as Spacing }
      : rest;
  }
  return out;
}

const DIVIDER_SHAPES: Record<string, Divider['shape']> = {
  curve: 'curve', 'curve-asymmetrical': 'curve-asymmetrical', 'waves-pattern': 'waves', waves: 'waves', 'wave-brush': 'waves',
  tilt: 'tilt', 'opacity-tilt': 'tilt', triangle: 'triangle', 'triangle-asymmetrical': 'triangle', arrow: 'triangle', zigzag: 'zigzag',
  'opacity-fan': 'curve', mountains: 'waves', clouds: 'waves', book: 'curve', split: 'triangle', pyramids: 'triangle',
};

/** Recortes do Elementor (shape_divider_top/bottom) → recortes nativos. */
function readDividers(s: Settings, ctx: Ctx): { top?: Divider; bottom?: Divider } | undefined {
  const one = (edge: 'top' | 'bottom'): Divider | undefined => {
    const shape = s[`shape_divider_${edge}`];
    if (typeof shape !== 'string' || !shape) return undefined;
    const mapped = DIVIDER_SHAPES[shape];
    if (!mapped) { bump(ctx.report.ignorados, `recorte ${shape}`); return undefined; }
    const clamp = (v: number) => Math.min(600, Math.max(0, Math.round(v)));
    const h = sliderPx(s[`shape_divider_${edge}_height`]) ?? 60;
    const ht = sliderPx(s[`shape_divider_${edge}_height_tablet`]);
    const hm = sliderPx(s[`shape_divider_${edge}_height_mobile`]);
    const w = Number((s[`shape_divider_${edge}_width`] as { size?: number } | undefined)?.size) || 100;
    return {
      shape: mapped,
      color: color(s, `shape_divider_${edge}_color`, ctx.kit) ?? '#ffffff', // branco é o valor por omissão do Elementor
      height: clamp(h),
      ...(ht !== undefined ? { heightTablet: clamp(ht) } : {}),
      ...(hm !== undefined ? { heightMobile: clamp(hm) } : {}),
      width: Math.min(300, Math.max(100, w)),
      ...(isYes(s[`shape_divider_${edge}_flip`]) ? { flip: true } : {}),
      ...(isYes(s[`shape_divider_${edge}_negative`]) ? { negative: true } : {}),
      ...(isYes(s[`shape_divider_${edge}_above_content`]) ? { front: true } : {}),
    };
  };
  const top = one('top');
  const bottom = one('bottom');
  return top || bottom ? { ...(top ? { top } : {}), ...(bottom ? { bottom } : {}) } : undefined;
}

/** Estilos de botão definidos no tema global do Elementor (kit), base de todos os botões. */
function kitButton(ctx: Ctx): RStyle {
  const k = ctx.kit.raw;
  const pad = dimensions(k.button_padding) ?? [12, 24, 12, 24];
  const r = dimensions(k.button_border_radius);
  return mergeR(
    typography(k, 'button_typography', ctx.kit),
    { desktop: { padding: pad, color: color(k, 'button_text_color', ctx.kit), radius: r ? r[0] : undefined, border: border(k, 'button_border', ctx), fontSize: 15 } },
  );
}

/** Caixa de ícone / imagem / chamada à ação → contentor com ícone, título, texto e botão. */
function convertBox(el: ElementorElement, s: Settings, parent: string, ctx: Ctx, adv: RStyle, anim?: Animation): string[] {
  const pos = String(s.position ?? 'top');
  const align = textAlign(s, 'text_align', 'desktop') ?? textAlign(s, 'alignment', 'desktop') ?? 'center';
  const box = add(ctx, base(el, 'container', parent, merge({
    desktop: { direction: pos === 'left' || pos === 'right' ? 'row' : 'column', gap: sliderPx(s.icon_space) ?? 12, align: align === 'left' ? 'start' : align === 'right' ? 'end' : 'center', padding: [0, 0, 0, 0], width: '100%' },
  }, adv, el.widgetType === 'call-to-action' ? { desktop: { background: background(s, 'bg', ctx, 'desktop') ?? (imageUrl(s.bg_image, ctx) ? { kind: 'image', src: imageUrl(s.bg_image, ctx)!, size: 'cover', position: 'center center', repeat: false } : undefined), padding: [32, 24, 32, 24] } } : {}), {}, { children: [] } as Partial<Node>));
  if (anim) box.animation = anim;
  const kids = (box as NodeOf<'container'>).children;
  const link = linkAction(s.link);

  const svg = iconSvg(s.selected_icon as ElementorIcon);
  const img = imageUrl(s.image, ctx);
  if (svg) {
    const px = sliderPx(s.icon_size) ?? 40;
    kids.push(add(ctx, base({ ...el, id: `${el.id}-i` }, 'icon', box.id, { desktop: { width: px, height: px, color: color(s, 'primary_color', ctx.kit) ?? color(s, 'icon_primary_color', ctx.kit) } }, { svg, ...(link ? { action: link } : {}) })).id);
  } else if (img) {
    kids.push(add(ctx, base({ ...el, id: `${el.id}-i` }, 'image', box.id, { desktop: { width: sliderToLength(s.image_size) ?? 120 } }, { src: img, alt: '', mask: 'none' })).id);
  }
  const titleText = s.title_text ?? s.title ?? s.ekit_image_box_title_text;
  if (titleText) {
    kids.push(add(ctx, base({ ...el, id: `${el.id}-t` }, 'text', box.id, merge(textStyle(s, ctx, 'title_typography', 'title_color', 'text_align')), { html: String(titleText), tag: 'h3' })).id);
  }
  const desc = s.description_text ?? s.description ?? s.ekit_image_box_description_text;
  if (desc) {
    kids.push(add(ctx, base({ ...el, id: `${el.id}-d` }, 'text', box.id, merge(textStyle(s, ctx, 'description_typography', 'description_color', 'text_align')), { html: String(desc), tag: 'p' })).id);
  }
  if (s.button) {
    kids.push(add(ctx, base({ ...el, id: `${el.id}-b` }, 'button', box.id, merge(typography(s, 'button_typography', ctx.kit), { desktop: { color: color(s, 'button_text_color', ctx.kit), background: (() => { const c = color(s, 'button_background_color', ctx.kit); return c ? ({ kind: 'color', color: c } as Fill) : undefined; })(), padding: [12, 28, 12, 28], radius: 999 } }), { label: String(s.button), action: link ?? { kind: 'none' } })).id);
  }
  return [box.id];
}

/** Estilo escrito por extenso (a tipografia de um prefixo do Elementor). */
function typographyCss(st: Style | undefined): string {
  return [
    st?.fontFamily && `font-family:'${st.fontFamily}',sans-serif`,
    st?.fontSize && `font-size:${st.fontSize}px`,
    st?.fontWeight && `font-weight:${st.fontWeight}`,
    st?.fontStyle && `font-style:${st.fontStyle}`,
    st?.lineHeight && `line-height:${st.lineHeight}`,
    st?.letterSpacing !== undefined && `letter-spacing:${st.letterSpacing}px`,
    st?.textTransform && `text-transform:${st.textTransform}`,
  ].filter(Boolean).join(';');
}

/** Formulário de felicitações como no original: rótulos, campos e botão com as cores do widget. */
function guestbookCss(id: string, s: Settings, ctx: Ctx): string {
  const sel = `.inv-n-e${id}`;
  const label = color(s, 'text_color_label', ctx.kit);
  const b = border(s, 'field_border', ctx);
  const fieldBg = color(s, 'field_bg_color', ctx.kit);
  const fieldText = color(s, 'field_text_color', ctx.kit);
  const btnBg = color(s, 'button_bg_color_normal', ctx.kit) ?? '#000000';
  const btnFg = color(s, 'button_text_color_normal', ctx.kit) ?? '#ffffff';
  const r = dimensions(s.button_border_radius);
  return [
    `${sel} .inv-guestbook-form{gap:6px;margin:0 0 16px}`,
    `${sel} .inv-guestbook-label{${[label && `color:${label}`, typographyCss({ ...typography(s, 'typography_label', ctx.kit).desktop, lineHeight: undefined })].filter(Boolean).join(';')}}`,
    `${sel} .inv-guestbook-form input,${sel} .inv-guestbook-form textarea{border-radius:0;margin-bottom:8px;${[
      b ? `border:${b.width}px ${b.style} ${b.color}` : '', fieldBg && `background:${fieldBg}`, fieldText && `color:${fieldText}`, typographyCss(typography(s, 'field_typography', ctx.kit).desktop),
    ].filter(Boolean).join(';')}}`,
    `${sel} .inv-guestbook-form .inv-rsvp-btn{align-self:stretch;border:0;background:${btnBg};color:${btnFg};border-radius:${r ? `${r[0]}px` : '0'};${typographyCss(typography(s, 'button_typography', ctx.kit).desktop)}}`,
  ].join('\n');
}

/** Caixas da contagem como no Elementor: a largura repartida, fundo, borda e etiquetas próprias. */
function countdownCss(id: string, s: Settings, ctx: Ctx): string {
  const sel = `.inv-n-e${id}`;
  const box = (bp: Breakpoint) => {
    const b = border(s, 'box_border', ctx, bp);
    const pad = dimensions(get(s, 'box_padding', bp));
    const r = dimensions(get(s, 'box_border_radius', bp));
    return [
      b && (b.width ? `border:${b.width}px ${b.style} ${b.color}` : 'border:0'),
      pad && `padding:${pad.map((v) => `${v}px`).join(' ')}`,
      r && `border-radius:${r.map((v) => `${v}px`).join(' ')}`,
    ].filter(Boolean).join(';');
  };
  const label = typography(s, 'label_typography', ctx.kit);
  const labelCss = (st: Style | undefined) => [
    st?.fontFamily && `font-family:'${st.fontFamily}',sans-serif`,
    st?.fontSize && `font-size:${st.fontSize}px`,
    st?.fontWeight && `font-weight:${st.fontWeight}`,
    st?.letterSpacing !== undefined && `letter-spacing:${st.letterSpacing}px`,
    st?.textTransform && `text-transform:${st.textTransform}`,
  ].filter(Boolean).join(';');
  const bg = color(s, 'box_background_color', ctx.kit);
  const rules = [
    `${sel} .inv-countdown-unit{flex:1 1 0;min-width:0;max-width:none;padding:20px 0;border:0;border-radius:0;background:${bg ?? 'transparent'};${box('desktop')}}`,
    `${sel} .inv-countdown-label{font-size:.4em;letter-spacing:0;text-transform:none;opacity:1;margin-top:0;line-height:1.5;color:${color(s, 'label_color', ctx.kit) ?? 'inherit'};${labelCss(label.desktop)}}`,
  ];
  const mobile = [box('mobile') && `${sel} .inv-countdown-unit{${box('mobile')}}`, labelCss(label.mobile) && `${sel} .inv-countdown-label{${labelCss(label.mobile)}}`].filter(Boolean).join('');
  if (mobile) rules.push(`@container inv (max-width:767px){${mobile}}`);
  return rules.join('\n');
}

/**
 * Citação do Elementor → contentor com as aspas (estilo "quotation"), o texto e o autor, com as
 * medidas do widget: aspas de 100px em Times, texto a content_gap das aspas, autor a negrito.
 */
function convertBlockquote(el: ElementorElement, s: Settings, parent: string, ctx: Ctx, adv: RStyle, anim?: Animation): string[] {
  const skin = String(s.blockquote_skin ?? 'border');
  const align = textAlign(s, 'alignment', 'desktop') ?? 'left';
  const boxed = skin === 'boxed' ? { background: { kind: 'color', color: color(s, 'background_color', ctx.kit) ?? '#f9fafa' } as Fill, padding: [30, 30, 30, 30] as Spacing } : {};
  const bordered = skin === 'border' ? { border: { width: 7, style: 'solid' as const, color: color(s, 'border_color', ctx.kit) ?? '#f9fafa' }, padding: [0, 0, 0, 20] as Spacing } : {};
  const box = add(ctx, base(el, 'container', parent, merge(
    { desktop: { direction: 'column', gap: 0, padding: [0, 0, 0, 0], width: '100%', align: align === 'center' ? 'center' : align === 'right' ? 'end' : 'start', ...boxed, ...bordered } },
    // o padding do separador Avançado é do invólucro: no contentor é o interior
    adv,
  ), {}, { children: [] } as Partial<Node>));
  if (anim) box.animation = anim;
  const kids = (box as NodeOf<'container'>).children;
  const child = (suffix: string, html: string, style: RStyle) =>
    kids.push(add(ctx, base({ ...el, id: `${el.id}-${suffix}` }, 'text', box.id, merge(style), { html, tag: 'p' })).id);
  // o texto é simples, mas as quebras de linha (<br> ou Enter) mostravam-se no convite original
  const breaks = (v: unknown) => escapeHtml(String(v ?? '').trim()).replace(/&lt;br\s*\/?\??&gt;/gi, '<br>').replace(/\r?\n/g, '');
  if (skin === 'quotation') {
    child('q', '“', { desktop: { fontFamily: 'Times New Roman', fontSize: 100, fontWeight: 900, lineHeight: 1, height: 60, color: color(s, 'quote_text_color', ctx.kit) ?? '#f9fafa', textAlign: align } });
  }
  const gap = sliderPx(s.content_gap) ?? (skin === 'quotation' ? 15 : 0);
  child('c', breaks(s.blockquote_content), mergeR(
    { desktop: { color: '#3f444b', lineHeight: 1.5, textAlign: align, margin: [gap, 0, 0, 0], width: '100%' } },
    textStyle(s, ctx, 'content_typography', 'content_text_color', 'alignment'),
  ));
  if (s.author_name) {
    child('a', breaks(s.author_name), mergeR(
      { desktop: { fontWeight: 700, lineHeight: 1.5, textAlign: align, margin: [12, 0, 0, 0], width: '100%' } },
      textStyle(s, ctx, 'author_typography', 'author_text_color', 'alignment'),
    ));
  }
  return [box.id];
}

/** Estilo de uma parte do bloco de boas-vindas (#guestName, #guestNameWelcome), para o texto. */
function guestCss(html: string, id: string): string {
  const rule = html.match(new RegExp(`#${id}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  const prop = (name: string) => rule.match(new RegExp(`(?:^|[;\\s])${name}\\s*:\\s*([^;]+)`))?.[1]?.trim();
  const family = prop('font-family')?.split(',')[0].replace(/['"]/g, '').replace(/\b\w/g, (c) => c.toUpperCase());
  return [
    family && `font-family:${family}`,
    prop('font-size') && `font-size:${prop('font-size')}`,
    prop('font-weight') && `font-weight:${prop('font-weight')}`,
    prop('color') && `color:${prop('color')}`,
  ].filter(Boolean).join(';');
}

/** Aparência do bloco de confirmação da Limïntso, com as cores lidas do próprio HTML. */
export function rsvpCss(sel: string, html: string): string {
  const css = html.match(/<style[\s\S]*?<\/style>/i)?.[0] ?? '';
  const prop = (cls: string, name: string, d: string) =>
    css.match(new RegExp(`\\.${cls}\\s*\\{[^}]*?(?:^|[;\\s{])${name}\\s*:\\s*([^;}!]+)`))?.[1]?.trim() ?? d;
  return [
    `${sel} .inv-rsvp-title{font-family:'Josefin Sans',sans-serif;font-size:20px;font-weight:700;color:${prop('guest-name', 'color', '#000000')};margin-bottom:20px}`,
    `${sel} .inv-rsvp-title:empty{display:none}`,
    `${sel} .inv-rsvp-sub{font-family:'Josefin Sans',sans-serif;font-size:17px;color:${prop('guest-instruction', 'color', '#000000')};opacity:1;margin:20px 0 0}`,
    `${sel} .inv-rsvp-done{font-family:'Josefin Sans',sans-serif;font-size:17px;color:${prop('guest-instruction', 'color', '#000000')}}`,
    `${sel} .inv-rsvp-actions{flex-direction:column;gap:10px;margin:20px 0}`,
    `${sel} .inv-rsvp-btn{font-family:'Quicksand',sans-serif;font-size:16px;font-weight:700;letter-spacing:1px;text-transform:uppercase;line-height:1.2;color:#FFFFFF;border:0;border-radius:5px;padding:20px 0;width:95%;margin:auto}`,
    `${sel} .inv-rsvp-btn.primary{background:${prop('confirm-button', 'background', '#E9BE5D')}}`,
    `${sel} .inv-rsvp-btn:not(.primary){background:${prop('reject-button', 'background', '#000000')}}`,
  ].join('\n');
}

/** Widget HTML: só a música e SVGs passam; scripts e estilos ficam de fora. */
function convertHtml(el: ElementorElement, s: Settings, parent: string, ctx: Ctx, adv: RStyle): string[] {
  const html = String(s.html ?? '');
  // bloco "ver no telemóvel" com QR code (só aparecia no computador) → opção nativa do convite
  if (/limintso-qr-block|QRCodeStyling/i.test(html)) {
    ctx.desktopLock = true;
    bump(ctx.report.convertidos, 'html (bloqueio no computador)');
    return [];
  }
  const audio = html.match(/<audio[^>]*\ssrc=["']([^"']+)["']/i)?.[1] ?? html.match(/<source[^>]*\ssrc=["']([^"']+\.(?:mp3|m4a|ogg|wav))["']/i)?.[1];
  if (audio) {
    ctx.music = audio.replace(/^http:\/\//, 'https://');
    bump(ctx.report.convertidos, 'html (música de fundo)');
    return [];
  }
  const svg = html.match(/<svg[\s\S]*<\/svg>/i)?.[0];
  if (svg && !/<script/i.test(html)) {
    const n = base(el, 'decoration', parent, merge({ desktop: { width: 120, height: 120 } }, adv), { svg });
    add(ctx, n);
    bump(ctx.report.convertidos, 'html (svg)');
    return [n.id];
  }
  // "Bem-vindo/a <nome do convidado>" preenchido por script a partir do token → variável nativa
  if (/guestName|verificar-convite/i.test(html) && !/confirmar-presenca/i.test(html)) {
    const welcome = html.match(/<p[^>]*guestNameWelcome[^>]*>([^<]*)</i)?.[1]?.trim() || 'Bem-vindo/a';
    // o CSS do próprio bloco: o nome é um h2, por isso herda do kit as maiúsculas e o espaçamento
    const kitH2 = ctx.kit.raw.h2_typography_text_transform === 'uppercase' ? 'text-transform:uppercase;letter-spacing:0.6px;' : '';
    const n = base(el, 'text', parent, merge({ desktop: { textAlign: 'center', color: '#ffffff', fontSize: 20, lineHeight: 1.5, paragraphSpacing: 1.2 } }, adv), {
      html: `<p style="${guestCss(html, 'guestNameWelcome')}">${escapeHtml(welcome)}</p><p style="${kitH2}line-height:1.2;${guestCss(html, 'guestName')}">{{convidado.nome}}</p>`,
      tag: 'div',
    });
    add(ctx, n);
    bump(ctx.report.convertidos, 'html (nome do convidado)');
    return [n.id];
  }
  if (/confirm|presen|rsvp/i.test(html)) {
    // o bloco da Limïntso: o nome do convidado por cima e os dois botões, um por baixo do outro
    const block = /guest-name/.test(html);
    const n = base(el, 'rsvp', parent, merge({ desktop: { width: '100%', maxWidth: 520 } }, adv), block
      ? { variant: 'inline', title: '{{convidado.nome}}' }
      : { variant: 'card', title: 'Confirme a sua presença' });
    if (block) ctx.css.push(rsvpCss(`.inv-n-${n.id}`, html));
    add(ctx, n);
    bump(ctx.report.convertidos, 'html (confirmação de presença)');
    return [n.id];
  }
  bump(ctx.report.ignorados, `html (${/<script/i.test(html) ? 'script' : /<style/i.test(html) ? 'css' : 'outro'})`);
  return [];
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ─── Tema e fontes ────────────────────────────────────────────────────────────

const SCRIPT_FONT = /script|vibes|signature|brush|hand|calligraph|parisienne|allura|sacramento|tangerine|italianno|pinyon|satisfy|dancing|alex|lovelyn|whisper|brunella|santoshi|seasons|cheri/i;

/** Tema a partir do que a página usa: as cores e fontes mais frequentes. */
function deriveTheme(nodes: Record<string, Node>, kit: Kit): InviteDoc['theme'] {
  const count = (m: Map<string, number>, k: string | undefined, w = 1) => { if (k) m.set(k, (m.get(k) ?? 0) + w); };
  const headColors = new Map<string, number>();
  const bodyColors = new Map<string, number>();
  const bgColors = new Map<string, number>();
  const headFonts = new Map<string, number>();
  const bodyFonts = new Map<string, number>();
  const scriptFonts = new Map<string, number>();
  for (const n of Object.values(nodes)) {
    const st = n.style.desktop;
    if (n.type === 'text') {
      const isHeading = n.props.tag !== 'div' && n.props.tag !== 'p';
      count(isHeading ? headColors : bodyColors, st.color);
      if (st.fontFamily) count(SCRIPT_FONT.test(st.fontFamily) ? scriptFonts : isHeading ? headFonts : bodyFonts, st.fontFamily, isHeading ? 2 : 1);
    }
    if ((n.type === 'section' || n.type === 'container') && st.background?.kind === 'color') count(bgColors, st.background.color);
  }
  const top = (m: Map<string, number>, fallback: string) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? fallback;
  const kitColor = (id: string, d: string) => kit.colors.get(id) ?? d;
  return {
    colors: {
      primary: top(headColors, kitColor('primary', DEFAULT_THEME.colors.primary)),
      secondary: [...bgColors.keys()].find((c) => !/^#?f/i.test(c.replace('#', ''))) ?? kitColor('secondary', DEFAULT_THEME.colors.secondary),
      accent: kitColor('accent', DEFAULT_THEME.colors.accent),
      text: top(bodyColors, kitColor('text', DEFAULT_THEME.colors.text)),
      muted: DEFAULT_THEME.colors.muted,
      background: top(bgColors, '#ffffff'),
    },
    fonts: {
      heading: top(headFonts, DEFAULT_THEME.fonts.heading),
      body: top(bodyFonts, DEFAULT_THEME.fonts.body),
      script: top(scriptFonts, DEFAULT_THEME.fonts.script),
    },
  };
}

/** Troca os valores iguais aos do tema pelos tokens ($primary, $heading...) para a troca de tema funcionar. */
function tokenize(nodes: Record<string, Node>, theme: InviteDoc['theme']) {
  const colorTok = new Map(Object.entries(theme.colors).map(([k, v]) => [v.toLowerCase(), `$${k}`]));
  const fontTok = new Map([[theme.fonts.heading, '$heading'], [theme.fonts.body, '$body'], [theme.fonts.script, '$script']]);
  for (const n of Object.values(nodes)) {
    for (const bp of BREAKPOINTS) {
      const st = n.style[bp];
      if (!st) continue;
      if (st.color && colorTok.has(st.color.toLowerCase())) st.color = colorTok.get(st.color.toLowerCase())!;
      if (st.fontFamily && fontTok.has(st.fontFamily)) st.fontFamily = fontTok.get(st.fontFamily)!;
      if (st.background?.kind === 'color' && colorTok.has(st.background.color.toLowerCase())) st.background = { kind: 'color', color: colorTok.get(st.background.color.toLowerCase())! };
    }
  }
}

// ─── Página ───────────────────────────────────────────────────────────────────

export function convertElementorPage(post: WpPost, wp: WordPressData, opts: ConvertOptions = {}): { doc: InviteDoc; report: ImportReport } {
  const report: ImportReport = { wpId: post.id, slug: post.slug, titulo: post.title, nos: 0, convertidos: {}, ignorados: {}, avisos: [], fontesPersonalizadas: [] };
  const kit = readKit(wp.kit);
  const boxed = Number((kit.raw.container_width as { size?: number } | undefined)?.size ?? 1140) || 1140;
  const ctx: Ctx = {
    wp, kit, nodes: {}, report, assetMap: opts.assetMap ?? {}, css: [],
    sectionWidth: { desktop: BREAKPOINT_CANVAS.desktop, tablet: BREAKPOINT_CANVAS.tablet, mobile: BREAKPOINT_CANVAS.mobile },
  };

  const data = JSON.parse(post.meta._elementor_data) as ElementorElement[];
  const root: string[] = [];
  /** Secções que tinham elementos no original. */
  const hadContent = new Set<string>();
  for (const el of data) {
    if (el.elType === 'widget') {
      // widget solto na raiz: embrulha numa secção
      const sec = add(ctx, base({ ...el, id: `${el.id}-s` }, 'section', null, { desktop: { direction: 'column', padding: [0, 0, 0, 0] } }, { contentWidth: 'full' }, { children: [] } as Partial<Node>));
      for (const id of convertElement(el, sec.id, ctx, sec.id)) (sec as NodeOf<'section'>).children.push(id);
      if ((sec as NodeOf<'section'>).children.length) root.push(sec.id); else delete ctx.nodes[sec.id];
      continue;
    }
    // contentor fixo de topo que não é ecrã de abertura (ex.: só o botão de música): o leitor
    // de música do convite substitui-o; se tiver outro conteúdo, fica no fluxo
    if ((el.settings ?? {}).position === 'fixed') {
      const id = convertContainer(el, null, ctx, null);
      const sec = ctx.nodes[id] as NodeOf<'section'>;
      // só com um ícone (o botão de "play" do convite antigo): o leitor do convite substitui-o
      const leaves: string[] = [];
      const visit = (nid: string) => { const n = ctx.nodes[nid]; if (n?.type === 'section' || n?.type === 'container') n.children.forEach(visit); else leaves.push(nid); };
      visit(id);
      const leaf = ctx.nodes[leaves[0]];
      const onlyIcon = leaves.length === 1 && (leaf.type === 'icon' || (leaf.type === 'image' && /\.svg/i.test(leaf.props.src)));
      if (!sec.props.cover && (sec.children.length === 0 || onlyIcon)) {
        const drop = (nid: string) => { const n = ctx.nodes[nid]; if (n?.type === 'section' || n?.type === 'container') n.children.forEach(drop); delete ctx.nodes[nid]; };
        drop(id);
        bump(ctx.report.ignorados, 'contentor fixo (música)');
        continue;
      }
      root.push(classesAndCss(el, id, ctx));
      continue;
    }
    if (hiddenByCss(el.settings ?? {})) { bump(ctx.report.ignorados, 'secção escondida por CSS'); continue; }
    const id = classesAndCss(el, convertContainer(el, null, ctx, null), ctx);
    if ((el.elements ?? []).length > 0) hadContent.add(id);
    root.push(id);
  }

  const pageSettings = (post.meta._elementor_page_settings ? parsePhpOrJson(post.meta._elementor_page_settings) : null) ?? {};
  const pageBg = withOverlay(background(pageSettings, 'background', ctx, 'desktop'), pageSettings, ctx)
    ?? background(kit.raw, 'body_background', ctx, 'desktop');

  // textos da cor do fundo onde estão (ex.: um título branco sobre branco no fim de muitos
  // convites): no original não se viam
  dropInvisibleTexts(ctx, root, pageBg);

  // secções vazias saem: as que não têm fundo, e as que só tinham o que a conversão absorveu
  // (o QR code do "ver no telemóvel", scripts) — dessas fica só a que tem fotografia ou
  // gradiente, que é conteúdo. As faixas de cor que já eram vazias no original ficam.
  const finalRoot = root.filter((id) => {
    const sec = ctx.nodes[id] as NodeOf<'section'>;
    if (sec.children.length > 0) return true;
    const bg = sec.style.desktop.background?.kind;
    const keep = hadContent.has(id) ? bg === 'image' || bg === 'gradient' : !!bg && bg !== 'none';
    if (keep) return true;
    bump(ctx.report.ignorados, 'secção vazia depois da conversão');
    delete ctx.nodes[id];
    return false;
  });

  // convites "só para telemóvel": no Elementor tudo estava escondido no computador menos o QR
  // code. O bloqueio no computador (nativo) já mostra o QR ao convidado; o conteúdo passa a
  // aparecer no computador, para se poder editar e para o convite funcionar sem bloqueio.
  if (ctx.desktopLock && finalRoot.length && finalRoot.some((id) => ctx.nodes[id].style.desktop.hidden)) {
    for (const n of Object.values(ctx.nodes)) {
      const { desktop, tablet, mobile } = n.style;
      if (desktop.hidden && (tablet?.hidden === false || mobile?.hidden === false)) {
        delete desktop.hidden;
        // o tablet herdava o "escondido" do computador: fica com o valor que tinha
        if (tablet?.hidden === undefined) n.style.tablet = { ...tablet, hidden: true };
      }
    }
    bump(report.ignorados, 'escondido no computador (só telemóvel): passa a aparecer');
  }

  // com um bloco só para as mensagens, o formulário deixa de as mostrar
  const livros = Object.values(ctx.nodes).filter((n): n is NodeOf<'guestbook'> => n.type === 'guestbook');
  if (livros.some((n) => n.props.mode === 'messages')) {
    for (const n of livros) if (n.props.mode !== 'messages') n.props.showMessages = false;
  }

  const theme = deriveTheme(ctx.nodes, kit);
  tokenize(ctx.nodes, theme);

  // fontes que não estão no Google Fonts
  const used = new Set<string>([theme.fonts.heading, theme.fonts.body, theme.fonts.script]);
  for (const n of Object.values(ctx.nodes)) for (const bp of BREAKPOINTS) { const f = n.style[bp]?.fontFamily; if (f && !f.startsWith('$')) used.add(f); }
  const customFonts = [...used].flatMap((family) => (wp.customFonts.get(family) ?? []).map((f) => ({ family, src: f.url, weight: f.weight, style: f.style })));
  report.fontesPersonalizadas = [...new Set(customFonts.map((f) => f.family))];

  // fundo da página: definições da página (PHP serializado) ou, na falta delas, o fundo global do tema
  // CSS adicional: o da página (se fizer mais do que evitar o deslocamento horizontal) e o dos elementos
  const pageCss = typeof pageSettings.custom_css === 'string' && hasDesignCss(pageSettings.custom_css) ? pageSettings.custom_css.trim() : '';
  const customCss = [pageCss, ...ctx.css].filter(Boolean).join('\n\n');
  if (customCss) report.cssPersonalizado = (customCss.match(/\{/g) ?? []).length;

  if (ctx.music) report.musica = ctx.music;
  report.nos = Object.keys(ctx.nodes).length;

  const doc: InviteDoc = {
    schemaVersion: SCHEMA_VERSION,
    meta: { title: decodeEntities(post.title) || post.slug, locale: 'pt' },
    theme,
    page: {
      background: pageBg ?? { kind: 'color', color: '#ffffff' },
      contentWidth: boxed,
      ...(ctx.music ? { music: { src: ctx.music, autoplay: true } } : {}),
      ...(ctx.desktopLock ? { desktopLock: true } : {}),
      ...(customCss ? { customCss } : {}),
    },
    root: finalRoot,
    nodes: ctx.nodes,
    ...(customFonts.length ? { customFonts } : {}),
  };
  return { doc, report };
}

const decodeEntities = (s: string) => s.replace(/&amp;/g, '&').replace(/&#8211;/g, '–').replace(/&#8217;/g, '’').replace(/&quot;/g, '"');
