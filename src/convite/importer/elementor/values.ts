// Leitura dos valores do Elementor: medidas, espaçamentos, cores globais e tipografia.
import type { Breakpoint, Length, Spacing, Style } from '../../documento/schema';

export type Settings = Record<string, unknown>;

/** Sufixos do Elementor para cada um dos nossos breakpoints. */
export const BP_SUFFIX: Record<Breakpoint, string> = { desktop: '', tablet: '_tablet', mobile: '_mobile' };

export interface Slider { unit?: string; size?: number | string }
export interface Dimensions { unit?: string; top?: string | number; right?: string | number; bottom?: string | number; left?: string | number }

const num = (v: unknown): number | null => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function get(s: Settings, key: string, bp: Breakpoint): unknown {
  return s[key + BP_SUFFIX[bp]];
}

/** Slider → comprimento (px como número; outras unidades como texto). */
export function sliderToLength(v: unknown, opts: { allowPercent?: boolean } = {}): Length | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const sl = v as Slider;
  const size = num(sl.size);
  if (size === null) return undefined;
  const unit = sl.unit || 'px';
  if (unit === 'px') return Math.round(size * 100) / 100;
  if (unit === '%' && opts.allowPercent === false) return undefined;
  if (['%', 'vh', 'vw', 'em', 'rem'].includes(unit)) return `${size}${unit}`;
  return undefined;
}

/** Slider em px (ou em/rem convertidos pela base indicada). */
export function sliderPx(v: unknown, emBase = 16): number | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const sl = v as Slider;
  const size = num(sl.size);
  if (size === null) return undefined;
  const unit = sl.unit || 'px';
  if (unit === 'px') return size;
  if (unit === 'em' || unit === 'rem') return Math.round(size * emBase * 10) / 10;
  if (unit === 'vw') return Math.round((size / 100) * 1280);
  return undefined;
}

/**
 * Dimensões (margens/padding/raio) → [cima, direita, baixo, esquerda] em px.
 * `pctBase`: largura de referência para valores em % (a largura do aparelho).
 */
export function dimensions(v: unknown, emBase = 16, pctBase = 0): Spacing | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const d = v as Dimensions;
  const vals = [d.top, d.right, d.bottom, d.left].map(num);
  if (vals.every((x) => x === null)) return undefined;
  const unit = d.unit || 'px';
  const factor = unit === 'em' || unit === 'rem' ? emBase : unit === '%' ? pctBase / 100 : unit === 'vw' ? 12.8 : 1;
  if (factor === 0) return undefined;
  return vals.map((x) => Math.round((x ?? 0) * factor)) as Spacing;
}

/** Line-height do Elementor (em, px ou sem unidade) → número sem unidade. */
export function lineHeight(v: unknown, fontSize?: number): number | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const sl = v as Slider;
  const size = num(sl.size);
  if (size === null) return undefined;
  if (!sl.unit || sl.unit === 'em' || sl.unit === '') return size;
  const abs = lineHeightPx(v);
  if (abs !== undefined && fontSize) return Math.round((abs / fontSize) * 100) / 100;
  return undefined;
}

/** Line-height absoluto (px ou rem) em px; undefined se for relativo à letra (em ou sem unidade). */
function lineHeightPx(v: unknown): number | undefined {
  const sl = v as Slider | undefined;
  const size = num(sl?.size);
  if (size === null || !sl) return undefined;
  if (sl.unit === 'px') return size;
  if (sl.unit === 'rem') return size * 16;
  return undefined;
}

export function fontWeight(v: unknown): number | undefined {
  if (v === 'bold') return 700;
  if (v === 'normal') return 400;
  const n = num(v);
  return n && n >= 100 && n <= 900 ? n : undefined;
}

// ─── Globais (kit) ────────────────────────────────────────────────────────────

export interface Kit {
  colors: Map<string, string>; // id → cor
  typography: Map<string, Settings>; // id → definições de tipografia (typography_*)
  raw: Settings;
}

export function readKit(raw: Settings | null): Kit {
  const colors = new Map<string, string>();
  const typography = new Map<string, Settings>();
  for (const c of [...((raw?.system_colors as Settings[]) ?? []), ...((raw?.custom_colors as Settings[]) ?? [])]) {
    if (c._id && typeof c.color === 'string') colors.set(String(c._id), c.color);
  }
  for (const t of [...((raw?.system_typography as Settings[]) ?? []), ...((raw?.custom_typography as Settings[]) ?? [])]) {
    if (t._id) typography.set(String(t._id), t);
  }
  return { colors, typography, raw: raw ?? {} };
}

/** Valor de cor: global (__globals__) tem prioridade sobre o valor guardado. */
export function color(s: Settings, key: string, kit: Kit, bp: Breakpoint = 'desktop'): string | undefined {
  const k = key + BP_SUFFIX[bp];
  const g = (s.__globals__ as Settings | undefined)?.[k];
  if (typeof g === 'string' && g.startsWith('globals/colors?id=')) {
    const c = kit.colors.get(g.slice('globals/colors?id='.length));
    if (c) return normColor(c);
  }
  const v = s[k];
  return typeof v === 'string' && v ? normColor(v) : undefined;
}

function normColor(c: string): string {
  const t = c.trim();
  if (/^#[0-9a-f]{8}$/i.test(t) && t.slice(7).toLowerCase() === 'ff') return t.slice(0, 7); // alfa 100%
  return t;
}

/**
 * Tipografia com um prefixo (ex.: "typography", "title_typography", "digits_typography").
 * Resolve a tipografia global e devolve o estilo para cada breakpoint.
 */
export function typography(s: Settings, prefix: string, kit: Kit): Partial<Record<Breakpoint, Style>> {
  const globalRef = (s.__globals__ as Settings | undefined)?.[`${prefix}_typography`];
  let src: Settings = s;
  const p = prefix;
  if (typeof globalRef === 'string' && globalRef.startsWith('globals/typography?id=')) {
    const g = kit.typography.get(globalRef.slice('globals/typography?id='.length));
    // o global dá a base; os valores explícitos do elemento sobrepõem-se
    if (g) {
      src = { ...Object.fromEntries(Object.entries(g).map(([k, v]) => [k.replace(/^typography_/, `${prefix}_`), v])), ...s };
    }
  } else if (s[`${prefix}_typography`] !== 'custom') {
    return {};
  }

  const out: Partial<Record<Breakpoint, Style>> = {};
  // um line-height em px/rem fica igual quando a letra muda noutro aparelho; o nosso é relativo
  let absLh: number | undefined;
  for (const bp of ['desktop', 'tablet', 'mobile'] as Breakpoint[]) {
    const st: Style = {};
    const suf = BP_SUFFIX[bp];
    if (bp === 'desktop') {
      const fam = src[`${p}_font_family`];
      if (typeof fam === 'string' && fam) st.fontFamily = fam;
      const w = fontWeight(src[`${p}_font_weight`]);
      if (w) st.fontWeight = w;
      const tt = src[`${p}_text_transform`];
      if (tt === 'uppercase' || tt === 'lowercase' || tt === 'capitalize' || tt === 'none') st.textTransform = tt;
      const fs = src[`${p}_font_style`];
      if (fs === 'italic' || fs === 'normal') st.fontStyle = fs;
      const td = src[`${p}_text_decoration`];
      if (td === 'underline' || td === 'line-through' || td === 'none') st.textDecoration = td;
    }
    const size = sliderPx(src[`${p}_font_size${suf}`]);
    if (size) st.fontSize = Math.round(size * 10) / 10;
    const lhRaw = src[`${p}_line_height${suf}`];
    const lh = lineHeight(lhRaw, size ?? sliderPx(src[`${p}_font_size`]));
    if (lh) {
      st.lineHeight = lh;
      absLh = lineHeightPx(lhRaw);
    } else if (size && absLh !== undefined) st.lineHeight = Math.round((absLh / size) * 100) / 100;
    const ls = sliderPx(src[`${p}_letter_spacing${suf}`], size ?? 16);
    if (ls !== undefined) st.letterSpacing = ls;
    const ws = sliderPx(src[`${p}_word_spacing${suf}`], size ?? sliderPx(src[`${p}_font_size`]) ?? 16);
    if (ws !== undefined) st.wordSpacing = ws;
    if (Object.keys(st).length) out[bp] = st;
  }
  return out;
}

/** Alinhamento de texto por breakpoint. */
export function textAlign(s: Settings, key: string, bp: Breakpoint): Style['textAlign'] | undefined {
  const v = get(s, key, bp);
  if (v === 'left' || v === 'center' || v === 'right' || v === 'justify') return v;
  if (v === 'start') return 'left';
  if (v === 'end') return 'right';
  return undefined;
}

export const isYes = (v: unknown) => v === 'yes' || v === true;
