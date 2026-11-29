// Estilos do desenho do salão. Cada um é uma "planta de autor": traço fino, papel, uma cor de
// destaque e as letras (números das mesas em serifada, rótulos em maiúsculas espaçadas).
import type { Estilo } from './modelo';

export interface Tema {
  nome: string;
  /** Papel à volta do salão (e fundo da tela). */
  fundo: string;
  /** Chão do salão. */
  chao: string;
  grelha: string;
  /** Traço (paredes, mesas, cadeiras, texto). */
  tinta: string;
  /** Texto secundário (lugares, rótulos pequenos). */
  tinta2: string;
  destaque: string;
  /** Preenchimento suave (pista, palco, zonas). */
  suave: string;
  mesa: string;
  cadeira: string;
  /** Cadeira com alguém sentado. */
  ocupada: string;
  aviso: string;
}

export const TEMAS: Record<Estilo, Tema> = {
  dourado: {
    nome: 'Dourado', fundo: '#efe9dd', chao: '#fffdf8', grelha: '#efe6d6', tinta: '#2b2620', tinta2: '#8a7d68',
    destaque: '#b08a4a', suave: '#f5ecda', mesa: '#ffffff', cadeira: '#ffffff', ocupada: '#e9d3a5', aviso: '#c0392b',
  },
  arquiteto: {
    nome: 'Arquiteto', fundo: '#e6e6e6', chao: '#ffffff', grelha: '#eeeeee', tinta: '#111111', tinta2: '#6b6b6b',
    destaque: '#111111', suave: '#f1f1f1', mesa: '#ffffff', cadeira: '#ffffff', ocupada: '#d2d2d2', aviso: '#c0392b',
  },
  salvia: {
    nome: 'Sálvia', fundo: '#e7ebe2', chao: '#fbfcf8', grelha: '#e8eee1', tinta: '#26322a', tinta2: '#728067',
    destaque: '#6f8a63', suave: '#e8efdf', mesa: '#ffffff', cadeira: '#ffffff', ocupada: '#c9d8bd', aviso: '#b23a2c',
  },
  rosa: {
    nome: 'Rosa', fundo: '#f1e6e4', chao: '#fffaf9', grelha: '#f4e6e4', tinta: '#3b2a2f', tinta2: '#97727c',
    destaque: '#b9798a', suave: '#f7e6e9', mesa: '#ffffff', cadeira: '#ffffff', ocupada: '#efc9d1', aviso: '#b23a2c',
  },
  noite: {
    nome: 'Noite', fundo: '#121824', chao: '#1b2332', grelha: '#243046', tinta: '#eee3cb', tinta2: '#9fa7b5',
    destaque: '#c9a96e', suave: '#243149', mesa: '#212b3d', cadeira: '#212b3d', ocupada: '#7d6740', aviso: '#ff7a6b',
  },
};

export const temaDe = (e?: Estilo | null): Tema => TEMAS[e ?? 'dourado'] ?? TEMAS.dourado;

/** Letras do desenho. As genéricas no fim servem para o PDF (serif → Times, sans-serif → Helvetica). */
export const LETRA_NUMERO = "'Cormorant Garamond', 'Playfair Display', Georgia, serif";
export const LETRA_ROTULO = "'Montserrat', 'Helvetica Neue', Arial, sans-serif";
export const LETRA_MONOGRAMA = "'Great Vibes', 'Parisienne', cursive";

/** No PDF (svg2pdf) as letras têm de ser as do jsPDF: Times, Helvetica e a Great Vibes que lá pomos. */
export const letras = (impressao?: boolean) => impressao
  // o jsPDF só tem normal (400) e negrito (700): com 500 ou 600 o svg2pdf não encontra a letra e cai na Times
  ? { numero: 'times, serif', rotulo: 'helvetica, sans-serif', monograma: "'Great Vibes', cursive", peso: (n: number) => (n >= 600 ? 700 : 400) }
  : { numero: LETRA_NUMERO, rotulo: LETRA_ROTULO, monograma: LETRA_MONOGRAMA, peso: (n: number) => n };

/** Carrega as letras do desenho (Google Fonts) uma vez. */
export function carregarLetras() {
  if (typeof document === 'undefined' || document.getElementById('mm-letras')) return;
  const link = document.createElement('link');
  link.id = 'mm-letras';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Great+Vibes&display=swap';
  // o browser só descarrega uma letra quando um texto a usa (e o SVG nem sempre conta): pede-as já
  link.onload = () => {
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (!fonts) return;
    for (const f of ['600 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"', '40px "Great Vibes"']) fonts.load(f).catch(() => {});
  };
  document.head.appendChild(link);
}

/**
 * Cores das cadeiras ocupadas: cada cadeira da mesa tem a sua (tons suaves que combinam entre si e
 * com qualquer estilo). As iniciais ficam sempre escuras para se lerem.
 */
export const CORES_LUGAR = ['#f0b9a6', '#a9c8df', '#cbb8e6', '#b6d8b2', '#f3d494', '#f4b8c6', '#9ed6c8', '#dcb89f', '#b9c6f2', '#e7c4da', '#c6dc9c', '#f2c8a8'];
export const corLugar = (i: number) => CORES_LUGAR[i % CORES_LUGAR.length];
export const TINTA_INICIAIS = '#2b2620';
