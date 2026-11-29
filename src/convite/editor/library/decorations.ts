// Biblioteca de decorações do editor: SVG próprio, nítido em qualquer tamanho, com as cores editáveis.
// As de linha fina usam a cor base #b08d57 ("tint"), que ao inserir passa a seguir a cor de destaque
// do tema: mudar a paleta do convite muda também as decorações.
// As do catálogo (enviadas pelo admin) vêm de /api/convites/assets.
import { ILLUSTRATED_DECORATIONS } from './decorations-ilustradas';

export type DecorationCategory =
  | 'flores' | 'folhas' | 'aneis' | 'molduras' | 'ornamentos' | 'celebracao' | 'simbolos' | 'seccoes' | 'africa' | 'bebe';

export const DECORATION_CATEGORIES: { key: DecorationCategory; label: string }[] = [
  { key: 'flores', label: 'Flores' },
  { key: 'folhas', label: 'Folhas e ramos' },
  { key: 'aneis', label: 'Alianças e anéis' },
  { key: 'molduras', label: 'Molduras e cantos' },
  { key: 'ornamentos', label: 'Divisores e ornamentos' },
  { key: 'celebracao', label: 'Celebração' },
  { key: 'simbolos', label: 'Símbolos' },
  { key: 'seccoes', label: 'Ícones para secções' },
  { key: 'africa', label: 'Moçambique' },
  { key: 'bebe', label: 'Bebé e criança' },
];

export interface BuiltinDecoration {
  key: string;
  name: string;
  category: DecorationCategory;
  /** Palavras extra para a procura. */
  tags?: string[];
  w: number;
  h: number;
  svg: string;
  /** Cor do SVG que passa a seguir a cor de destaque do tema ao inserir. */
  tint?: string;
}

const G = '#b08d57';
const LAUREL = 'M34 60c-12-4-18-14-16-24 12 2 18 12 16 24zM30 86c-12-2-20-12-20-22 12 0 20 10 20 22zM34 112c-12 0-22-8-24-18 12-2 22 6 24 18zM46 136c-12 2-22-4-26-14 10-4 22 2 26 14zM64 154c-10 4-22 0-28-8 10-6 22-2 28 8zM34 60c10-6 12-18 6-26-10 6-12 18-6 26zM32 86c10-6 14-16 10-26-10 4-14 16-10 26zM38 112c8-8 10-18 4-26-8 6-10 18-4 26z';
const svg = (viewBox: string, body: string, attrs = `fill="none" stroke="${G}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${attrs}>${body}</svg>`;
/** Folha em gota entre dois pontos (para ramos). */
const leaf = (x: number, y: number, len: number, angle: number, width = 0.42) => {
  const rad = (angle * Math.PI) / 180;
  const ex = x + len * Math.cos(rad), ey = y + len * Math.sin(rad);
  const nx = -Math.sin(rad) * len * width, ny = Math.cos(rad) * len * width;
  const mx = (x + ex) / 2, my = (y + ey) / 2;
  const f = (n: number) => n.toFixed(1);
  return `M${f(x)} ${f(y)}Q${f(mx + nx)} ${f(my + ny)} ${f(ex)} ${f(ey)}Q${f(mx - nx)} ${f(my - ny)} ${f(x)} ${f(y)}Z`;
};

const LINE_ART: BuiltinDecoration[] = [
  // ── Alianças ──
  {
    key: 'aneis', name: 'Alianças', category: 'aneis', tags: ['casamento'], w: 180, h: 120, tint: G,
    svg: svg('0 0 180 120', `<circle cx="68" cy="70" r="38"/><circle cx="68" cy="70" r="31" stroke-width="1"/>
      <circle cx="112" cy="70" r="38"/><circle cx="112" cy="70" r="31" stroke-width="1"/>
      <path d="M68 32l-9-12h18zM59 20l9-8 9 8"/><path d="M64 20l4 12 4-12" stroke-width="1"/>`, `fill="none" stroke="${G}" stroke-width="2.4" stroke-linejoin="round"`),
  },
  {
    key: 'coracao-aneis', name: 'Coração duplo', category: 'simbolos', tags: ['amor'], w: 120, h: 110, tint: G,
    svg: svg('0 0 120 110', `<path d="M60 100S8 68 8 36C8 20 20 8 36 8c11 0 19 6 24 15 5-9 13-15 24-15 16 0 28 12 28 28 0 32-52 64-52 64z"/>
      <path d="M60 88S20 62 20 38c0-10 8-18 18-18 9 0 15 6 22 15 7-9 13-15 22-15 10 0 18 8 18 18 0 24-40 50-40 50z" stroke-width="1" opacity=".7"/>`, `fill="none" stroke="${G}" stroke-width="2"`),
  },
  // ── Flores ──
  {
    key: 'canto-floral', name: 'Canto floral', category: 'flores', tags: ['canto'], w: 220, h: 220, tint: G,
    svg: svg('0 0 220 220', `<path d="M8 212C40 150 80 104 150 70s58-58 62-62"/>
      <path d="M44 150c-18-6-30-22-28-40 18 0 32 14 28 40zM70 118c-6-18 0-36 16-44 8 16 2 36-16 44zM104 92c-2-18 10-32 28-34 2 18-10 32-28 34zM140 70c4-16 20-26 36-22-4 16-20 26-36 22z"/>
      <path d="M44 150c14 8 34 6 44-8-14-10-34-8-44 8zM70 118c16 6 34-2 40-18-16-4-34 2-40 18zM104 92c16 6 32 0 38-14"/>
      <circle cx="176" cy="40" r="14"/><circle cx="176" cy="40" r="7"/><path d="M176 26c6 4 8 10 0 14-8-4-6-10 0-14zM190 40c-4 6-10 8-14 0 4-8 10-6 14 0zM176 54c-6-4-8-10 0-14 8 4 6 10 0 14zM162 40c4-6 10-8 14 0-4 8-10 6-14 0z" stroke-width="1.1"/>
      <circle cx="30" cy="186" r="9"/><circle cx="30" cy="186" r="3"/>`),
  },
  {
    key: 'rosa-linha', name: 'Rosa (linha)', category: 'flores', tags: ['rosa'], w: 140, h: 140, tint: G,
    svg: svg('0 0 140 140', `<path d="M70 46c10 0 18 8 18 18s-8 18-18 18-18-8-18-18 8-18 18-18z"/>
      <path d="M70 56c5 0 8 4 8 8s-4 8-8 8-8-3-8-8M60 50c-14-2-26 8-26 22s14 26 36 26 36-12 36-26-12-24-26-22"/>
      <path d="M34 72c-10 10-8 30 10 38M106 72c10 10 8 30-10 38M70 98v34M70 116c-12-8-26-6-30 2 10 8 22 6 30-2zM70 110c12-8 26-6 30 2-10 8-22 6-30-2z"/>`, `fill="none" stroke="${G}" stroke-width="1.8" stroke-linecap="round"`),
  },
  {
    key: 'peonia', name: 'Peónia', category: 'flores', tags: ['peónia', 'flor', 'rosa claro'], w: 170, h: 150,
    svg: svg('0 0 170 150', `
      <path d="${leaf(70, 110, 58, 160)}" fill="#a9bba4"/><path d="${leaf(100, 110, 58, 20)}" fill="#a9bba4"/>
      <path d="${leaf(84, 118, 40, 100, .36)}" fill="#93a88e"/>
      <path d="M85 26c18-10 40 0 42 18 18 2 28 20 18 36 10 16-2 36-20 36-6 16-28 22-40 10-12 12-34 6-40-10-18 0-30-20-20-36-10-16 0-34 18-36 2-18 24-28 42-18z" fill="#f2d3cf" stroke="#d9a8a2" stroke-width="1.2"/>
      <path d="M85 40c14-6 30 2 30 16 12 4 16 18 8 28 4 14-8 24-20 22-6 12-24 12-30 0-12 2-24-8-20-22-8-10-4-24 8-28 0-14 16-22 24-16z" fill="#ecbfba" stroke="#d29a93" stroke-width="1.1"/>
      <path d="M85 56c10-4 20 2 20 12 8 4 8 14 2 20-2 10-14 14-22 8-8 6-20 2-22-8-6-6-6-16 2-20 0-10 10-16 20-12z" fill="#e3aaa4" stroke="#c98a83" stroke-width="1"/>
      <path d="M78 74c4-8 14-8 16 0M74 82c6 6 18 6 24 0M80 66c2-4 8-4 10 0" fill="none" stroke="#b9746d" stroke-width="1.1"/>`, ''),
  },
  {
    key: 'gipsofila', name: 'Gipsófila', category: 'flores', tags: ['gipsófila', 'flores brancas', 'delicado'], w: 140, h: 170, tint: G,
    svg: svg('0 0 140 170', `<path d="M70 166C68 120 60 90 40 56M70 166c2-46 12-80 34-108M70 166V40M52 92c-12-8-22-10-34-8M90 96c12-8 24-10 34-6M58 70c-6-14-6-26 0-38M84 72c8-12 12-24 10-36"/>
      ${[[40, 56], [34, 50], [46, 48], [104, 58], [110, 50], [98, 50], [70, 40], [64, 32], [76, 32], [18, 84], [12, 78], [124, 90], [130, 84], [58, 32], [52, 26], [94, 36], [100, 28], [70, 24]]
        .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 4.5 : 3.2}" fill="#fff"/>`).join('')}`),
  },
  {
    key: 'arco-floral', name: 'Arco floral', category: 'flores', tags: ['arco', 'moldura', 'cerimónia'], w: 240, h: 300, tint: G,
    svg: svg('0 0 240 300', `<path d="M20 296V120C20 64 65 20 120 20s100 44 100 100v176" stroke-width="1.2"/>
      <path d="M30 120c4-40 30-74 66-86M210 120c-4-40-30-74-66-86" stroke-width="1"/>
      ${[[22, 150, 210], [22, 190, 200], [218, 150, -30], [218, 190, -20], [40, 70, 230], [200, 70, -50]]
        .map(([x, y, a]) => `<path d="${leaf(x, y, 30, a)}"/>`).join('')}
      <path d="M96 30c-6-10-2-22 10-24 4 12-2 22-10 24zM144 30c6-10 2-22-10-24-4 12 2 22 10 24z"/>
      <circle cx="120" cy="18" r="12"/><circle cx="120" cy="18" r="5"/>
      <path d="M120 6c5 4 6 9 0 12-6-3-5-8 0-12zM132 18c-4 5-9 6-12 0 3-6 8-5 12 0zM108 18c4-5 9-6 12 0-3 6-8 5-12 0z" stroke-width="1"/>
      <circle cx="40" cy="100" r="8"/><circle cx="40" cy="100" r="3"/><circle cx="200" cy="100" r="8"/><circle cx="200" cy="100" r="3"/>`),
  },
  {
    key: 'petalas', name: 'Pétalas', category: 'flores', tags: ['pétalas', 'rosa'], w: 160, h: 160,
    svg: svg('0 0 160 160', `<path d="M30 30c14-6 26 2 24 16-14 6-26-2-24-16z"/><path d="M110 24c10 10 8 24-6 28-10-10-8-24 6-28z"/>
      <path d="M70 90c14-4 24 6 20 18-14 4-24-6-20-18z"/><path d="M128 110c4 14-6 24-18 20-4-14 6-24 18-20z"/>
      <path d="M24 120c12 2 18 14 10 22-12-2-18-14-10-22z"/>`, `fill="#e8c4c4" stroke="${G}" stroke-width=".8"`),
  },
  // ── Folhas ──
  {
    key: 'ramo', name: 'Ramo de folhas', category: 'folhas', w: 240, h: 90, tint: G,
    svg: svg('0 0 240 90', `<path d="M10 70C70 60 150 40 230 14"/>
      <path d="M50 64c-4-14 4-28 18-32 4 14-4 28-18 32zM50 64c10 10 26 12 36 4-10-10-26-12-36-4zM100 52c-4-16 6-30 22-32 2 16-6 30-22 32zM100 52c12 8 28 8 36-2-12-8-28-8-36 2zM150 38c-2-16 8-28 24-28 0 16-10 28-24 28zM150 38c12 6 26 4 34-6-12-6-26-4-34 6zM196 24c0-12 8-20 20-20 0 12-8 20-20 20z"/>`),
  },
  {
    key: 'eucalipto', name: 'Eucalipto', category: 'folhas', tags: ['eucalipto', 'verde', 'folhas redondas'], w: 120, h: 220,
    svg: svg('0 0 120 220', `<path d="M62 216C58 160 64 100 56 8" fill="none" stroke="#7f957f" stroke-width="1.6"/>
      ${[[58, 30, 12], [56, 58, 15], [62, 88, 17], [58, 120, 19], [64, 152, 20], [60, 186, 18]]
        .map(([x, y, r], i) => `<circle cx="${i % 2 ? x + r * .9 : x - r * .9}" cy="${y}" r="${r}" fill="#a7b9a5" fill-opacity=".85" stroke="#7f957f" stroke-width="1"/>`).join('')}
      ${[[58, 44, 10], [60, 74, 13], [60, 104, 15], [62, 136, 16], [62, 170, 17]]
        .map(([x, y, r], i) => `<circle cx="${i % 2 ? x - r * .95 : x + r * .95}" cy="${y}" r="${r}" fill="#bccbb9" fill-opacity=".9" stroke="#7f957f" stroke-width="1"/>`).join('')}`, ''),
  },
  {
    key: 'louros', name: 'Coroa de louros', category: 'folhas', tags: ['louros', 'coroa'], w: 200, h: 180, tint: G,
    svg: svg('0 0 200 180', `<path d="M92 168C40 150 18 100 30 40M108 168c52-18 74-68 62-128"/>
      <path d="${LAUREL}"/><path d="${LAUREL}" transform="matrix(-1 0 0 1 200 0)"/>`),
  },
  {
    key: 'coroa-folhas', name: 'Coroa de folhas', category: 'folhas', tags: ['grinalda', 'círculo', 'monograma'], w: 200, h: 200, tint: G,
    svg: svg('0 0 200 200', `<circle cx="100" cy="100" r="78" stroke-width="1.2"/>
      ${Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * 360 - 90;
        const rad = (a * Math.PI) / 180;
        const x = 100 + 78 * Math.cos(rad), y = 100 + 78 * Math.sin(rad);
        return `<path d="${leaf(x, y, 20, a + (i % 2 ? 60 : 120), .4)}"/>`;
      }).join('')}`),
  },
  // ── Molduras e cantos ──
  {
    key: 'moldura-arco', name: 'Moldura em arco', category: 'molduras', w: 260, h: 340, tint: G,
    svg: svg('0 0 260 340', `<path d="M10 330V130C10 64 64 10 130 10s120 54 120 120v200z"/>
      <path d="M22 318V132C22 72 70 22 130 22s108 50 108 110v186z" stroke-width="1"/>`, `fill="none" stroke="${G}" stroke-width="2"`),
  },
  {
    key: 'moldura-oval', name: 'Moldura oval', category: 'molduras', w: 240, h: 300, tint: G,
    svg: svg('0 0 240 300', `<ellipse cx="120" cy="150" rx="110" ry="140"/><ellipse cx="120" cy="150" rx="100" ry="130" stroke-width="1" stroke-dasharray="2 5"/>`, `fill="none" stroke="${G}" stroke-width="2"`),
  },
  {
    key: 'moldura-ornamentada', name: 'Moldura ornamentada', category: 'molduras', tags: ['retângulo', 'clássica'], w: 260, h: 340, tint: G,
    svg: svg('0 0 260 340', `<rect x="14" y="14" width="232" height="312" rx="2"/><rect x="24" y="24" width="212" height="292" stroke-width="1"/>
      ${[[24, 24, 1, 1], [236, 24, -1, 1], [24, 316, 1, -1], [236, 316, -1, -1]].map(([x, y, sx, sy]) =>
        `<path transform="translate(${x} ${y}) scale(${sx} ${sy})" d="M0 0c14 0 22 6 24 18M0 0c0 14 6 22 18 24M10 10c8-4 16-2 20 6M10 10c-4 8-2 16 6 20" stroke-width="1.2"/>`).join('')}
      <path d="M118 14c4-8 20-8 24 0M118 326c4 8 20 8 24 0" stroke-width="1.2"/><circle cx="130" cy="8" r="3" fill="${G}"/><circle cx="130" cy="332" r="3" fill="${G}"/>`),
  },
  {
    key: 'moldura-art-deco', name: 'Moldura art déco', category: 'molduras', tags: ['art déco', 'gatsby', 'anos 20'], w: 260, h: 340, tint: G,
    svg: svg('0 0 260 340', `<path d="M40 10h180l30 30v260l-30 30H40l-30-30V40z"/><path d="M48 22h164l26 26v244l-26 26H48l-26-26V48z" stroke-width="1"/>
      <path d="M100 10l30 22 30-22M100 330l30-22 30 22" stroke-width="1.2"/><path d="M130 32v12M130 296v12" stroke-width="1.2"/>
      <path d="M10 150l12 20-12 20M250 150l-12 20 12 20" stroke-width="1.2"/>`, `fill="none" stroke="${G}" stroke-width="1.8" stroke-linejoin="miter"`),
  },
  {
    key: 'monograma', name: 'Monograma', category: 'molduras', tags: ['iniciais', 'círculo'], w: 180, h: 180, tint: G,
    svg: svg('0 0 180 180', `<circle cx="90" cy="90" r="80"/><circle cx="90" cy="90" r="72" stroke-width="1"/>
      <path d="M90 6v10M90 164v10M6 90h10M164 90h10"/>
      <path d="M90 2l4 6-4 6-4-6zM90 166l4 6-4 6-4-6z" fill="${G}" stroke="none"/>`),
  },
  // ── Divisores e ornamentos ──
  {
    key: 'divisor-ornamental', name: 'Divisor ornamental', category: 'ornamentos', tags: ['divisor', 'separador'], w: 260, h: 40, tint: G,
    svg: svg('0 0 260 40', `<path d="M8 20h86M166 20h86"/>
      <path d="M130 8c8 6 8 18 0 24-8-6-8-18 0-24zM130 20c10-10 24-10 30 0-6 10-20 10-30 0zM130 20c-10-10-24-10-30 0 6 10 20 10 30 0z"/>
      <circle cx="98" cy="20" r="2.5" fill="${G}"/><circle cx="162" cy="20" r="2.5" fill="${G}"/>`, `fill="none" stroke="${G}" stroke-width="1.4" stroke-linecap="round"`),
  },
  {
    key: 'divisor-coracao', name: 'Divisor com coração', category: 'ornamentos', tags: ['divisor', 'coração', 'separador'], w: 260, h: 36, tint: G,
    svg: svg('0 0 260 36', `<path d="M10 18h92M158 18h92"/><path d="M130 30s-18-10-18-20c0-5 4-8 8-8 4 0 7 3 10 6 3-3 6-6 10-6 4 0 8 3 8 8 0 10-18 20-18 20z"/>
      <path d="M108 18h-4M156 18h-4" stroke-width="3"/>`),
  },
  {
    key: 'floreado', name: 'Floreado', category: 'ornamentos', tags: ['divisor', 'arabesco', 'caligrafia'], w: 260, h: 60, tint: G,
    svg: svg('0 0 260 60', `<path d="M130 30c-14-16-36-20-48-6-10 12 2 26 14 20 10-5 6-18-4-16M130 30c14-16 36-20 48-6 10 12-2 26-14 20-10-5-6-18 4-16"/>
      <path d="M82 24C62 40 38 42 12 32M178 24c20 16 44 18 70 8"/><path d="M130 30c-4 8-4 16 0 22 4-6 4-14 0-22z"/>
      <circle cx="12" cy="32" r="2.5" fill="${G}"/><circle cx="248" cy="32" r="2.5" fill="${G}"/>`),
  },
  {
    key: 'divisor-losangos', name: 'Divisor de losangos', category: 'ornamentos', tags: ['divisor', 'separador', 'art déco'], w: 260, h: 24, tint: G,
    svg: svg('0 0 260 24', `<path d="M10 12h96M154 12h96"/><path d="M130 2l10 10-10 10-10-10z" fill="${G}"/><path d="M112 12l6-6 6 6-6 6zM136 12l6-6 6 6-6 6z"/>`),
  },
  {
    key: 'brilhos', name: 'Brilhos', category: 'ornamentos', tags: ['estrelas', 'brilho'], w: 120, h: 120, tint: G,
    svg: svg('0 0 120 120', `<path d="M60 8c3 22 10 29 32 32-22 3-29 10-32 32-3-22-10-29-32-32 22-3 29-10 32-32z"/>
      <path d="M96 70c1.6 11 5 14.4 16 16-11 1.6-14.4 5-16 16-1.6-11-5-14.4-16-16 11-1.6 14.4-5 16-16z" opacity=".7"/>
      <path d="M24 80c1.2 8 3.6 10.4 11.6 11.6C27.6 92.8 25.2 95.2 24 103.2 22.8 95.2 20.4 92.8 12.4 91.6 20.4 90.4 22.8 88 24 80z" opacity=".5"/>`, `fill="${G}"`),
  },
  // ── Celebração ──
  {
    key: 'tacas', name: 'Brinde', category: 'celebracao', tags: ['taças', 'champanhe', 'brinde', 'copo d\'água'], w: 160, h: 160, tint: G,
    svg: svg('0 0 160 160', `<path d="M44 30l28 8-6 38c-2 12-14 18-24 12-8-4-10-14-6-24z"/><path d="M116 30l-28 8 6 38c2 12 14 18 24 12 8-4 10-14 6-24z"/>
      <path d="M52 84l-10 52M108 84l10 52M30 138h26M104 138h26"/><path d="M40 52l26 8M120 52l-26 8" stroke-width="1"/>
      <path d="M80 10v12M70 14l4 9M90 14l-4 9" stroke-width="1.2"/>`),
  },
  {
    key: 'bolo', name: 'Bolo de casamento', category: 'celebracao', tags: ['bolo', 'festa', 'aniversário'], w: 140, h: 170, tint: G,
    svg: svg('0 0 140 170', `<rect x="20" y="118" width="100" height="40" rx="4"/><rect x="34" y="80" width="72" height="38" rx="4"/><rect x="48" y="48" width="44" height="32" rx="4"/>
      <path d="M20 132c10 6 20 6 25 0 5 6 15 6 25 0 10 6 20 6 25 0 5 6 15 6 25 0M34 94c8 5 16 5 18 0 4 5 14 5 18 0 4 5 14 5 18 0 2 5 10 5 18 0M48 60c6 4 12 4 15 0 4 4 10 4 14 0 4 4 10 4 15 0" stroke-width="1.1"/>
      <path d="M70 46s-12-8-12-16c0-4 3-6 6-6s5 2 6 4c1-2 3-4 6-4s6 2 6 6c0 8-12 16-12 16z"/><path d="M10 162h120"/>`),
  },
  {
    key: 'sinos', name: 'Sinos', category: 'celebracao', tags: ['sinos', 'casamento', 'igreja'], w: 170, h: 150, tint: G,
    svg: svg('0 0 170 150', [[58, -14], [112, 14]].map(([cx, r]) => `<g transform="rotate(${r} ${cx} 34)">
        <path d="M${cx} 34c-18 0-26 16-26 34v18l-8 12h68l-8-12V68c0-18-8-34-26-34z"/><path d="M${cx - 18} 88h36" stroke-width="1"/>
        <circle cx="${cx}" cy="106" r="6"/></g>`).join('') +
      `<path d="M85 30c-10-14-26-14-26-4s16 8 26 4zM85 30c10-14 26-14 26-4s-16 8-26 4z"/><path d="M85 30l-10 18M85 30l10 18"/><circle cx="85" cy="30" r="3" fill="${G}"/>`),
  },
  {
    key: 'baloes', name: 'Balões', category: 'celebracao', tags: ['balões', 'festa', 'aniversário'], w: 150, h: 200,
    svg: svg('0 0 150 200', `<path d="M48 110c-4 30 8 50 26 84M98 104c4 34-6 58-24 90M74 92c0 36 0 64 0 102" fill="none" stroke="#b5a48a" stroke-width="1"/>
      <ellipse cx="48" cy="64" rx="34" ry="42" fill="#e9c9a1"/><ellipse cx="102" cy="58" rx="34" ry="42" fill="#d7a7a0"/><ellipse cx="74" cy="48" rx="32" ry="40" fill="#f0e2c8"/>
      <path d="M44 106l4 6 4-6zM98 100l4 6 4-6zM70 88l4 6 4-6z" fill="#b5a48a"/>
      <path d="M30 46c4-10 12-16 20-18M84 40c4-10 12-16 20-18M58 30c4-10 10-14 18-16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`, ''),
  },
  {
    key: 'confetis', name: 'Confetis', category: 'celebracao', tags: ['confetis', 'festa'], w: 200, h: 140,
    svg: svg('0 0 200 140', [[20, 20, '#e9be5d', 20], [60, 40, '#d7a7a0', -30], [110, 18, '#a9bba4', 45], [160, 36, '#e9be5d', 10], [40, 80, '#a9bba4', 60], [90, 70, '#e9be5d', -15], [140, 90, '#d7a7a0', 35], [180, 70, '#a9bba4', -40], [70, 112, '#d7a7a0', 20], [120, 120, '#e9be5d', -60]]
      .map(([x, y, c, r], i) => (i % 3 === 0
        ? `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`
        : `<rect x="${Number(x) - 6}" y="${Number(y) - 2.5}" width="12" height="5" rx="1.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`)).join(''), ''),
  },
  // ── Ícones para secções ──
  {
    key: 'local', name: 'Local', category: 'seccoes', tags: ['localização', 'mapa', 'local'], w: 100, h: 120, tint: G,
    svg: svg('0 0 100 120', `<path d="M50 112S14 72 14 46a36 36 0 0 1 72 0c0 26-36 66-36 66z"/><circle cx="50" cy="46" r="13"/>`, `fill="none" stroke="${G}" stroke-width="2"`),
  },
  {
    key: 'relogio', name: 'Hora', category: 'seccoes', tags: ['hora', 'relógio', 'programa'], w: 110, h: 110, tint: G,
    svg: svg('0 0 110 110', `<circle cx="55" cy="55" r="46"/><circle cx="55" cy="55" r="40" stroke-width="1"/><path d="M55 28v27l18 12"/>
      <path d="M55 15v4M55 91v4M15 55h4M91 55h4"/>`, `fill="none" stroke="${G}" stroke-width="2" stroke-linecap="round"`),
  },
  {
    key: 'calendario', name: 'Data', category: 'seccoes', tags: ['data', 'calendário', 'save the date'], w: 110, h: 110, tint: G,
    svg: svg('0 0 110 110', `<rect x="14" y="20" width="82" height="78" rx="8"/><path d="M14 42h82M34 12v16M76 12v16"/>
      <path d="M55 86s-16-9-16-19c0-5 3-8 7-8 4 0 7 3 9 6 2-3 5-6 9-6 4 0 7 3 7 8 0 10-16 19-16 19z"/>`, `fill="none" stroke="${G}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`),
  },
  {
    key: 'envelope', name: 'Envelope', category: 'seccoes', tags: ['convite', 'carta', 'rsvp', 'confirmar'], w: 140, h: 100, tint: G,
    svg: svg('0 0 140 100', `<rect x="10" y="10" width="120" height="80" rx="4"/><path d="M10 14l60 44 60-44M10 88l44-36M130 88L86 52"/>
      <circle cx="70" cy="58" r="11"/><path d="M70 64s-6-3-6-7c0-2 1-3 3-3 1 0 2 1 3 2 1-1 2-2 3-2 2 0 3 1 3 3 0 4-6 7-6 7z" stroke-width="1"/>`),
  },
  {
    key: 'presente', name: 'Presente', category: 'seccoes', tags: ['presente', 'lista de presentes', 'oferta'], w: 110, h: 120, tint: G,
    svg: svg('0 0 110 120', `<rect x="12" y="44" width="86" height="20"/><rect x="20" y="64" width="70" height="48"/><path d="M55 44v68"/>
      <path d="M55 44c-8-14-30-22-32-8-1 8 16 10 32 8zM55 44c8-14 30-22 32-8 1 8-16 10-32 8z"/>`),
  },
  {
    key: 'musica', name: 'Música', category: 'seccoes', tags: ['música', 'notas', 'som'], w: 110, h: 110, tint: G,
    svg: svg('0 0 110 110', `<path d="M40 82V24l50-10v58"/><ellipse cx="30" cy="84" rx="11" ry="8"/><ellipse cx="80" cy="74" rx="11" ry="8"/><path d="M40 38l50-10"/>`, `fill="none" stroke="${G}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`),
  },
  {
    key: 'camera', name: 'Fotografias', category: 'seccoes', tags: ['fotos', 'galeria', 'câmara'], w: 120, h: 100, tint: G,
    svg: svg('0 0 120 100', `<rect x="10" y="24" width="100" height="66" rx="10"/><path d="M40 24l8-12h24l8 12"/><circle cx="60" cy="56" r="20"/><circle cx="60" cy="56" r="12" stroke-width="1"/><circle cx="92" cy="38" r="3" fill="${G}"/>`, `fill="none" stroke="${G}" stroke-width="2" stroke-linejoin="round"`),
  },
  {
    key: 'vestido', name: 'Vestido', category: 'seccoes', tags: ['dress code', 'traje', 'vestido', 'senhora'], w: 90, h: 140, tint: G,
    svg: svg('0 0 90 140', `<path d="M34 8c0 10 4 16 11 16s11-6 11-16M34 8l-6 22 10 16-26 86h66L52 46l10-16-6-22"/><path d="M38 46h14"/>`),
  },
  {
    key: 'fato', name: 'Fato', category: 'seccoes', tags: ['dress code', 'traje', 'fato', 'smoking', 'senhor'], w: 100, h: 140, tint: G,
    svg: svg('0 0 100 140', `<path d="M32 10L14 26v104h72V26L68 10"/><path d="M32 10l18 40 18-40M50 50v80"/><path d="M42 18l8 6 8-6-8-6z" fill="${G}"/>
      <path d="M28 40l10 16M72 40L62 56"/><circle cx="50" cy="72" r="1.6" fill="${G}"/><circle cx="50" cy="90" r="1.6" fill="${G}"/>`),
  },
  // ── Símbolos ──
  {
    key: 'pomba', name: 'Pomba', category: 'simbolos', tags: ['pomba', 'paz', 'religioso', 'batizado'], w: 170, h: 130, tint: G,
    svg: svg('0 0 170 130', `<path d="M140 46c-4-10-14-14-22-10-6 3-10 10-12 18-16 2-30 8-44 20-14 12-30 18-50 18 12 10 30 14 48 10-6 8-14 14-24 18 24 2 44-6 58-20 16-2 30-12 34-26 4-8 6-18 12-28z"/>
      <path d="M140 46l14-2-12 8"/><circle cx="130" cy="44" r="2" fill="${G}"/>
      <path d="M104 56c-20-12-28-32-22-52 18 10 28 28 24 50M96 58c-22-2-38-14-44-32 20 0 36 12 42 30" stroke-width="1.3"/>
      <path d="M150 52c4 10 2 20-6 28" stroke-width="1"/>${[[150, 62, 40], [148, 72, 140], [146, 66, -20]].map(([x, y, a]) => `<path d="${leaf(x, y, 10, a, .45)}" stroke-width="1"/>`).join('')}`),
  },
  {
    key: 'cruz', name: 'Cruz', category: 'simbolos', tags: ['cruz', 'religioso', 'igreja', 'batizado'], w: 90, h: 140, tint: G,
    svg: svg('0 0 90 140', `<path d="M37 6h16v34h28v16H53v78H37V56H9V40h28z"/><path d="M45 14v116M17 48h56" stroke-width="1" opacity=".7"/>`, `fill="none" stroke="${G}" stroke-width="2" stroke-linejoin="round"`),
  },
  {
    key: 'coroa', name: 'Coroa', category: 'simbolos', tags: ['coroa', 'rainha', 'rei', 'princesa', 'aniversário'], w: 160, h: 110, tint: G,
    svg: svg('0 0 160 110', `<path d="M20 88L12 30l38 28 30-46 30 46 38-28-8 58z"/><path d="M20 98h120M24 76h112" stroke-width="1.2"/>
      <circle cx="12" cy="26" r="4"/><circle cx="80" cy="8" r="4"/><circle cx="148" cy="26" r="4"/><path d="M80 66l6 6-6 6-6-6z" fill="${G}"/>`),
  },
  // ── Bebé ──
  {
    key: 'nuvem', name: 'Nuvem', category: 'bebe', tags: ['nuvem', 'céu', 'chá de bebé'], w: 160, h: 90, tint: G,
    svg: svg('0 0 160 90', `<path d="M36 80c-16 0-26-10-26-22s10-22 24-22c2-16 16-28 34-28 16 0 28 10 32 24 4-2 8-3 12-3 16 0 28 12 28 26s-12 25-28 25z"/>`, `fill="none" stroke="${G}" stroke-width="2"`),
  },
  {
    key: 'beca', name: 'Chapéu de finalista', category: 'celebracao', tags: ['graduação', 'formatura', 'finalista'], w: 160, h: 120, tint: G,
    svg: svg('0 0 160 120', `<path d="M80 14l70 30-70 30-70-30z"/><path d="M38 56v30c0 10 20 20 42 20s42-10 42-20V56"/><path d="M150 44v40"/><path d="M146 84h8l-4 14z" fill="${G}"/>`),
  },
];

/** Todas as decorações incluídas no editor. */
export const BUILTIN_DECORATIONS: BuiltinDecoration[] = [...LINE_ART, ...ILLUSTRATED_DECORATIONS];

/** Cores a aplicar ao inserir: a cor base passa a seguir a cor de destaque do tema. */
export const insertColors = (d: Pick<BuiltinDecoration, 'tint'>): Record<string, string> | undefined =>
  d.tint ? { [d.tint.toLowerCase()]: '$accent' } : undefined;
