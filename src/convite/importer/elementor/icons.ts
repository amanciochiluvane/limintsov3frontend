// Ícones do Elementor (Font Awesome 5) → SVG, a partir do react-icons/fa (mesmo conjunto).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
// o importador precisa da coleção toda: usa a cópia CommonJS, senão (sendo o mesmo módulo) todas as
// páginas que usam um ícone levavam os 1600
import * as FaModulo from '../../../../node_modules/react-icons/fa/index.js';

const Fa = ((FaModulo as { default?: unknown }).default ?? FaModulo) as Record<string, unknown>;

export interface ElementorIcon { value?: unknown; library?: string }

const pascal = (s: string) => s.split('-').filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('');

/** Ícones do ElementsKit ("icon icon-email1") → equivalente no Font Awesome. */
const EKIT: Record<string, string> = {
  email1: 'FaRegEnvelopeOpen', dollar: 'FaDollarSign', envelope: 'FaRegEnvelope', envelope1: 'FaRegEnvelope', envelope2: 'FaEnvelope', 'heart-shape-outline': 'FaRegHeart', heart: 'FaHeart',
  tshirt: 'FaTshirt', gift: 'FaGift', edit1: 'FaRegEdit', edit: 'FaRegEdit', comment2: 'FaRegComment', comment: 'FaRegComment', 'message-1': 'FaRegCommentDots',
  rings: 'FaRing', 'right-mark': 'FaCheck', 'photo-camera': 'FaCamera', camera: 'FaCamera', 'down-arrow1': 'FaArrowDown', 'down-arrow': 'FaArrowDown',
  phone: 'FaPhoneAlt', 'phone-call': 'FaPhoneAlt', location: 'FaMapMarkerAlt', 'map-marker': 'FaMapMarkerAlt', calendar: 'FaRegCalendarAlt', clock: 'FaRegClock',
  music: 'FaMusic', play: 'FaPlay', whatsapp: 'FaWhatsapp', instagram: 'FaInstagram', facebook: 'FaFacebookF', star: 'FaStar',
};

/** Nome do componente do react-icons para um ícone do Elementor ("far fa-heart" → FaRegHeart). */
export function faComponentName(icon: ElementorIcon): string | null {
  if (typeof icon.value !== 'string' || !icon.value) return null;
  const ekit = icon.value.match(/^icon icon-(.+)$/);
  if (ekit) return EKIT[ekit[1]] ?? null;
  const [style, name] = icon.value.split(/\s+/);
  if (!name?.startsWith('fa-')) return null;
  const base = pascal(name.slice(3));
  return style === 'far' ? `FaReg${base}` : `Fa${base}`;
}

const cache = new Map<string, string | null>();

/** SVG do ícone, ou null se não for um ícone Font Awesome conhecido. */
export function iconSvg(icon: ElementorIcon | undefined): string | null {
  if (!icon) return null;
  const name = faComponentName(icon);
  if (!name) return null;
  if (cache.has(name)) return cache.get(name)!;
  // ícones "regular" que o react-icons não tem: usa a versão sólida
  const comp = Fa[name] ?? Fa[name.replace(/^FaReg/, 'Fa')];
  const svg = typeof comp === 'function'
    ? renderToStaticMarkup(createElement(comp as never, { size: '100%' })).replace(/ style="[^"]*"/, '')
    : null;
  cache.set(name, svg);
  return svg;
}

/** Ícone carregado como imagem SVG (library "svg"): devolve o URL. */
export function iconImageUrl(icon: ElementorIcon | undefined): string | null {
  // ícones carregados como ficheiro vêm como {url, id} (biblioteca "svg" ou sem biblioteca)
  if (!icon || !icon.value || typeof icon.value !== 'object') return null;
  const v = icon.value as { url?: string };
  return v.url || null;
}
