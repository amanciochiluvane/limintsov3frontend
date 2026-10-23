// Decorações incluídas no editor (linha fina, cor editável). A cor base é #b08d57:
// é essa que o painel "Cores da decoração" troca pela cor escolhida.
// A biblioteca completa (incluindo as dos convites importados) vem de /api/convites/assets.

export interface BuiltinDecoration {
  key: string;
  name: string;
  category: 'aneis' | 'flores' | 'folhas' | 'molduras' | 'ornamentos';
  w: number;
  h: number;
  svg: string;
}

const G = '#b08d57';
const LAUREL = 'M34 60c-12-4-18-14-16-24 12 2 18 12 16 24zM30 86c-12-2-20-12-20-22 12 0 20 10 20 22zM34 112c-12 0-22-8-24-18 12-2 22 6 24 18zM46 136c-12 2-22-4-26-14 10-4 22 2 26 14zM64 154c-10 4-22 0-28-8 10-6 22-2 28 8zM34 60c10-6 12-18 6-26-10 6-12 18-6 26zM32 86c10-6 14-16 10-26-10 4-14 16-10 26zM38 112c8-8 10-18 4-26-8 6-10 18-4 26z';

export const BUILTIN_DECORATIONS: BuiltinDecoration[] = [
  {
    key: 'aneis', name: 'Alianças', category: 'aneis', w: 180, h: 120,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120" fill="none" stroke="${G}" stroke-width="2.4">
      <circle cx="68" cy="70" r="38"/><circle cx="68" cy="70" r="31" stroke-width="1"/>
      <circle cx="112" cy="70" r="38"/><circle cx="112" cy="70" r="31" stroke-width="1"/>
      <path d="M68 32l-9-12h18zM59 20l9-8 9 8" stroke-linejoin="round"/>
      <path d="M64 20l4 12 4-12" stroke-width="1"/></svg>`,
  },
  {
    key: 'coracao-aneis', name: 'Coração', category: 'aneis', w: 120, h: 110,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110" fill="none" stroke="${G}" stroke-width="2">
      <path d="M60 100S8 68 8 36C8 20 20 8 36 8c11 0 19 6 24 15 5-9 13-15 24-15 16 0 28 12 28 28 0 32-52 64-52 64z"/>
      <path d="M60 88S20 62 20 38c0-10 8-18 18-18 9 0 15 6 22 15 7-9 13-15 22-15 10 0 18 8 18 18 0 24-40 50-40 50z" stroke-width="1" opacity=".7"/></svg>`,
  },
  {
    key: 'canto-floral', name: 'Canto floral', category: 'flores', w: 220, h: 220,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" fill="none" stroke="${G}" stroke-width="1.6" stroke-linecap="round">
      <path d="M8 212C40 150 80 104 150 70s58-58 62-62"/>
      <path d="M44 150c-18-6-30-22-28-40 18 0 32 14 28 40zM70 118c-6-18 0-36 16-44 8 16 2 36-16 44zM104 92c-2-18 10-32 28-34 2 18-10 32-28 34zM140 70c4-16 20-26 36-22-4 16-20 26-36 22z"/>
      <path d="M44 150c14 8 34 6 44-8-14-10-34-8-44 8zM70 118c16 6 34-2 40-18-16-4-34 2-40 18zM104 92c16 6 32 0 38-14"/>
      <circle cx="176" cy="40" r="14"/><circle cx="176" cy="40" r="7"/><path d="M176 26c6 4 8 10 0 14-8-4-6-10 0-14zM190 40c-4 6-10 8-14 0 4-8 10-6 14 0zM176 54c-6-4-8-10 0-14 8 4 6 10 0 14zM162 40c4-6 10-8 14 0-4 8-10 6-14 0z" stroke-width="1.1"/>
      <circle cx="30" cy="186" r="9"/><circle cx="30" cy="186" r="3"/></svg>`,
  },
  {
    key: 'rosa', name: 'Rosa', category: 'flores', w: 140, h: 140,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" fill="none" stroke="${G}" stroke-width="1.8" stroke-linecap="round">
      <path d="M70 46c10 0 18 8 18 18s-8 18-18 18-18-8-18-18 8-18 18-18z"/>
      <path d="M70 56c5 0 8 4 8 8s-4 8-8 8-8-3-8-8M60 50c-14-2-26 8-26 22s14 26 36 26 36-12 36-26-12-24-26-22"/>
      <path d="M34 72c-10 10-8 30 10 38M106 72c10 10 8 30-10 38M70 98v34M70 116c-12-8-26-6-30 2 10 8 22 6 30-2zM70 110c12-8 26-6 30 2-10 8-22 6-30-2z"/></svg>`,
  },
  {
    key: 'ramo', name: 'Ramo de folhas', category: 'folhas', w: 240, h: 90,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 90" fill="none" stroke="${G}" stroke-width="1.6" stroke-linecap="round">
      <path d="M10 70C70 60 150 40 230 14"/>
      <path d="M50 64c-4-14 4-28 18-32 4 14-4 28-18 32zM50 64c10 10 26 12 36 4-10-10-26-12-36-4zM100 52c-4-16 6-30 22-32 2 16-6 30-22 32zM100 52c12 8 28 8 36-2-12-8-28-8-36 2zM150 38c-2-16 8-28 24-28 0 16-10 28-24 28zM150 38c12 6 26 4 34-6-12-6-26-4-34 6zM196 24c0-12 8-20 20-20 0 12-8 20-20 20z"/></svg>`,
  },
  {
    key: 'louros', name: 'Coroa de louros', category: 'folhas', w: 200, h: 180,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180" fill="none" stroke="${G}" stroke-width="1.6" stroke-linecap="round">
      <path d="M92 168C40 150 18 100 30 40M108 168c52-18 74-68 62-128"/>
      <path d="${LAUREL}"/><path d="${LAUREL}" transform="matrix(-1 0 0 1 200 0)"/></svg>`,
  },
  {
    key: 'moldura-arco', name: 'Moldura em arco', category: 'molduras', w: 260, h: 340,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 340" fill="none" stroke="${G}" stroke-width="2">
      <path d="M10 330V130C10 64 64 10 130 10s120 54 120 120v200z"/>
      <path d="M22 318V132C22 72 70 22 130 22s108 50 108 110v186z" stroke-width="1"/></svg>`,
  },
  {
    key: 'moldura-oval', name: 'Moldura oval', category: 'molduras', w: 240, h: 300,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" fill="none" stroke="${G}" stroke-width="2">
      <ellipse cx="120" cy="150" rx="110" ry="140"/><ellipse cx="120" cy="150" rx="100" ry="130" stroke-width="1" stroke-dasharray="2 5"/></svg>`,
  },
  {
    key: 'monograma', name: 'Monograma', category: 'molduras', w: 180, h: 180,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" fill="none" stroke="${G}" stroke-width="1.6">
      <circle cx="90" cy="90" r="80"/><circle cx="90" cy="90" r="72" stroke-width="1"/>
      <path d="M90 6v10M90 164v10M6 90h10M164 90h10" stroke-linecap="round"/>
      <path d="M90 2l4 6-4 6-4-6zM90 166l4 6-4 6-4-6z" fill="${G}" stroke="none"/></svg>`,
  },
  {
    key: 'divisor-ornamental', name: 'Divisor ornamental', category: 'ornamentos', w: 260, h: 40,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 40" fill="none" stroke="${G}" stroke-width="1.4" stroke-linecap="round">
      <path d="M8 20h86M166 20h86"/>
      <path d="M130 8c8 6 8 18 0 24-8-6-8-18 0-24zM130 20c10-10 24-10 30 0-6 10-20 10-30 0zM130 20c-10-10-24-10-30 0 6 10 20 10 30 0z"/>
      <circle cx="98" cy="20" r="2.5" fill="${G}"/><circle cx="162" cy="20" r="2.5" fill="${G}"/></svg>`,
  },
  {
    key: 'brilhos', name: 'Brilhos', category: 'ornamentos', w: 120, h: 120,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="${G}">
      <path d="M60 8c3 22 10 29 32 32-22 3-29 10-32 32-3-22-10-29-32-32 22-3 29-10 32-32z"/>
      <path d="M96 70c1.6 11 5 14.4 16 16-11 1.6-14.4 5-16 16-1.6-11-5-14.4-16-16 11-1.6 14.4-5 16-16z" opacity=".7"/>
      <path d="M24 80c1.2 8 3.6 10.4 11.6 11.6C27.6 92.8 25.2 95.2 24 103.2 22.8 95.2 20.4 92.8 12.4 91.6 20.4 90.4 22.8 88 24 80z" opacity=".5"/></svg>`,
  },
  {
    key: 'petalas', name: 'Pétalas', category: 'flores', w: 160, h: 160,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" fill="#e8c4c4" stroke="${G}" stroke-width=".8">
      <path d="M30 30c14-6 26 2 24 16-14 6-26-2-24-16z"/><path d="M110 24c10 10 8 24-6 28-10-10-8-24 6-28z"/>
      <path d="M70 90c14-4 24 6 20 18-14 4-24-6-20-18z"/><path d="M128 110c4 14-6 24-18 20-4-14 6-24 18-20z"/>
      <path d="M24 120c12 2 18 14 10 22-12-2-18-14-10-22z"/></svg>`,
  },
];
