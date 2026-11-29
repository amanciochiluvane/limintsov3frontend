// Elementos que se podem pôr no salão, com as medidas habituais em casamentos (cm), a forma e
// onde ficam as cadeiras. As cores vêm do estilo do desenho (temas.ts).
import type { Elemento, TipoElemento } from './modelo';
import { cadeirasDoDesenho } from './mesaDesenhada';

export type Forma = 'redonda' | 'oval' | 'retangulo' | 'meia-lua' | 'serpentina';
/** Onde ficam as cadeiras: à volta, só nos lados compridos, só de um lado (mesa de honra), no arco. */
export type Cadeiras = 'volta' | 'lados' | 'frente' | 'arco' | 'nenhuma';
/** Papel no desenho: mesas, serviço (bar, DJ...), zonas grandes (pista, palco...), decoração e texto. */
export type Papel = 'mesa' | 'servico' | 'zona' | 'deco';

export interface Tipo {
  tipo: TipoElemento;
  nome: string;
  grupo: 'mesas' | 'espacos' | 'decoracao';
  papel: Papel;
  forma: Forma;
  cadeiras: Cadeiras;
  w: number;
  h: number;
  lugares: number;
  /** Ajuda curta (no painel). */
  ajuda: string;
  /** O tamanho acompanha o número de lugares (mesas). */
  tamanhoPorLugares?: boolean;
  /** Nome escrito no desenho (os ícones de alguns serviços já dizem o que são). */
  rotulo?: string;
}

export const TIPOS: Tipo[] = [
  { tipo: 'MESA_PERSONALIZADA', nome: 'Desenhada', grupo: 'mesas', papel: 'mesa', forma: 'retangulo', cadeiras: 'volta', w: 240, h: 100, lugares: 8, ajuda: 'Mesa desenhada no editor de mesas' },
  { tipo: 'MESA_CIRCULAR', nome: 'Redonda', grupo: 'mesas', papel: 'mesa', forma: 'redonda', cadeiras: 'volta', w: 180, h: 180, lugares: 10, ajuda: '8 a 12 pessoas · Ø 1,5 a 2 m', tamanhoPorLugares: true },
  { tipo: 'MESA_OVAL', nome: 'Oval', grupo: 'mesas', papel: 'mesa', forma: 'oval', cadeiras: 'volta', w: 300, h: 130, lugares: 12, ajuda: '10 a 14 pessoas · 3 × 1,3 m', tamanhoPorLugares: true },
  { tipo: 'MESA_QUADRADA', nome: 'Quadrada', grupo: 'mesas', papel: 'mesa', forma: 'retangulo', cadeiras: 'volta', w: 150, h: 150, lugares: 8, ajuda: '8 pessoas · 1,5 × 1,5 m', tamanhoPorLugares: true },
  { tipo: 'MESA_RETANGULAR', nome: 'Retangular', grupo: 'mesas', papel: 'mesa', forma: 'retangulo', cadeiras: 'volta', w: 240, h: 100, lugares: 8, ajuda: '6 a 10 pessoas · 2,4 × 1 m', tamanhoPorLugares: true },
  { tipo: 'MESA_BANQUETE', nome: 'Imperial', grupo: 'mesas', papel: 'mesa', forma: 'retangulo', cadeiras: 'lados', w: 600, h: 120, lugares: 20, ajuda: 'Mesa comprida, pessoas dos dois lados', tamanhoPorLugares: true },
  { tipo: 'MESA_PRINCIPAL', nome: 'Mesa de honra', grupo: 'mesas', papel: 'mesa', forma: 'retangulo', cadeiras: 'frente', w: 420, h: 90, lugares: 8, ajuda: 'Noivos e padrinhos, virados para a sala', tamanhoPorLugares: true },
  { tipo: 'MESA_MEIA_LUA', nome: 'Meia-lua', grupo: 'mesas', papel: 'mesa', forma: 'meia-lua', cadeiras: 'arco', w: 180, h: 90, lugares: 5, ajuda: 'Todos virados para o palco ou a pista', tamanhoPorLugares: true },
  { tipo: 'MESA_SERPENTINA', nome: 'Serpentina', grupo: 'mesas', papel: 'mesa', forma: 'serpentina', cadeiras: 'arco', w: 240, h: 120, lugares: 6, ajuda: 'Mesa curva, junta-se a outras à volta da pista' },

  { tipo: 'PISTA_DANCA', nome: 'Pista de dança', grupo: 'espacos', papel: 'zona', forma: 'retangulo', cadeiras: 'nenhuma', w: 600, h: 600, lugares: 0, ajuda: 'Cerca de 0,3 m² por convidado', rotulo: 'Pista de dança' },
  { tipo: 'MESA_SOM', nome: 'DJ / Som', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 250, h: 110, lugares: 0, ajuda: 'Junto à pista', rotulo: 'DJ' },
  { tipo: 'PALCO', nome: 'Palco / Banda', grupo: 'espacos', papel: 'zona', forma: 'retangulo', cadeiras: 'nenhuma', w: 600, h: 300, lugares: 0, ajuda: 'Banda, coro, discursos', rotulo: 'Palco' },
  { tipo: 'BAR', nome: 'Bar', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 320, h: 80, lugares: 0, ajuda: 'Balcão com bancos', rotulo: 'Bar' },
  { tipo: 'MESA_BUFFET', nome: 'Buffet', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 400, h: 90, lugares: 0, ajuda: 'Comida em self-service', rotulo: 'Buffet' },
  { tipo: 'BOLO', nome: 'Bolo', grupo: 'espacos', papel: 'servico', forma: 'redonda', cadeiras: 'nenhuma', w: 110, h: 110, lugares: 0, ajuda: 'Mesa do bolo', rotulo: 'Bolo' },
  { tipo: 'MESA_PRESENTES', nome: 'Presentes', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 200, h: 80, lugares: 0, ajuda: 'Envelopes e presentes', rotulo: 'Presentes' },
  { tipo: 'FOTOS', nome: 'Cabine de fotos', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 250, h: 220, lugares: 0, ajuda: 'Photo booth, cenário de fotos', rotulo: 'Fotos' },
  { tipo: 'LOUNGE', nome: 'Lounge', grupo: 'espacos', papel: 'zona', forma: 'retangulo', cadeiras: 'nenhuma', w: 400, h: 300, lugares: 0, ajuda: 'Sofás e zona de estar', rotulo: 'Lounge' },
  { tipo: 'ENTRADA', nome: 'Entrada', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 200, h: 30, lugares: 0, ajuda: 'Porta de entrada (encoste à parede)', rotulo: 'Entrada' },
  { tipo: 'WC', nome: 'Casas de banho', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 300, h: 250, lugares: 0, ajuda: 'WC', rotulo: 'WC' },
  { tipo: 'COLUNA', nome: 'Coluna / Pilar', grupo: 'espacos', papel: 'servico', forma: 'retangulo', cadeiras: 'nenhuma', w: 50, h: 50, lugares: 0, ajuda: 'Obstáculo do salão' },
  { tipo: 'ZONA', nome: 'Zona livre', grupo: 'espacos', papel: 'zona', forma: 'retangulo', cadeiras: 'nenhuma', w: 400, h: 300, lugares: 0, ajuda: 'Área com nome (cocktail, crianças...)' },

  { tipo: 'PLANTA', nome: 'Planta / Árvore', grupo: 'decoracao', papel: 'deco', forma: 'redonda', cadeiras: 'nenhuma', w: 90, h: 90, lugares: 0, ajuda: 'Vasos, árvores, arranjos' },
  { tipo: 'ARCO', nome: 'Arco / Cenário', grupo: 'decoracao', papel: 'deco', forma: 'retangulo', cadeiras: 'nenhuma', w: 300, h: 120, lugares: 0, ajuda: 'Arco de flores, altar, cenário' },
  { tipo: 'MONOGRAMA', nome: 'Monograma', grupo: 'decoracao', papel: 'deco', forma: 'retangulo', cadeiras: 'nenhuma', w: 360, h: 180, lugares: 0, ajuda: 'Iniciais dos noivos (ex.: N & A)' },
  { tipo: 'TEXTO', nome: 'Texto', grupo: 'decoracao', papel: 'deco', forma: 'retangulo', cadeiras: 'nenhuma', w: 300, h: 60, lugares: 0, ajuda: 'Uma indicação escrita no salão' },
];

const PORTIPO = new Map(TIPOS.map((t) => [t.tipo, t]));
export const tipoDe = (t: TipoElemento): Tipo => PORTIPO.get(t) ?? TIPOS[0];
export const eMesa = (e: Pick<Elemento, 'type'>) => tipoDe(e.type).grupo === 'mesas';

/** Tamanho de uma mesa para um número de lugares (as redondas crescem no diâmetro, as outras no comprimento). */
export function tamanhoPara(tipo: TipoElemento, lugares: number): { w: number; h: number } {
  const t = tipoDe(tipo);
  const n = Math.max(1, lugares);
  switch (tipo) {
    case 'MESA_CIRCULAR': {
      // ~ 60 cm de mesa por pessoa à volta: perímetro = n × 60 → diâmetro
      const d = Math.max(90, Math.round((n * 60) / Math.PI / 10) * 10);
      return { w: d, h: d };
    }
    case 'MESA_OVAL': {
      // perímetro da elipse ≈ n × 60 cm, com a proporção 2,3 : 1
      const h = Math.max(90, Math.round((n * 60) / (Math.PI * 1.75) / 10) * 10);
      return { w: Math.round(h * 2.3 / 10) * 10, h };
    }
    case 'MESA_QUADRADA': {
      const lado = Math.max(80, Math.ceil(n / 4) * 70);
      return { w: lado, h: lado };
    }
    case 'MESA_RETANGULAR':
      return { w: Math.max(120, Math.ceil(Math.max(0, n - 2) / 2) * 60), h: 100 };
    case 'MESA_BANQUETE':
      return { w: Math.max(180, Math.ceil(n / 2) * 60), h: 120 };
    case 'MESA_PRINCIPAL':
      return { w: Math.max(120, n * 60), h: 90 };
    case 'MESA_MEIA_LUA': {
      const d = Math.max(120, Math.round((n * 60 * 2) / Math.PI / 10) * 10);
      return { w: d, h: Math.round(d / 2) };
    }
    default:
      return { w: t.w, h: t.h };
  }
}

export interface Cadeira {
  x: number;
  y: number;
  /**
   * Rotação (graus) da cadeira. Com 0° a mesa fica para cima (−y) e o encosto para baixo (+y).
   */
  a: number;
}

const CADEIRA = 46; // cm
export const TAMANHO_CADEIRA = CADEIRA;
const AFASTAMENTO = 12; // cm entre o bordo da mesa e o assento

/** Lugares distribuídos num segmento (de a até b), todos com a mesma rotação. */
function aoLongo(n: number, x0: number, y0: number, x1: number, y1: number, ang: number): Cadeira[] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: ang };
  });
}

/** Cadeira a olhar para o centro: direção (radianos) do centro para a cadeira → rotação. */
const viradaParaDentro = (ang: number) => (ang * 180) / Math.PI - 90;

/**
 * Posição das cadeiras, em coordenadas locais da mesa (0,0 = canto de cima à esquerda, antes de rodar).
 */
export function cadeirasDe(e: Pick<Elemento, 'type' | 'w' | 'h' | 'chairs'> & { desenho?: Elemento['desenho'] }): Cadeira[] {
  if (e.type === 'MESA_PERSONALIZADA' && e.desenho) return cadeirasDoDesenho(e.w, e.h, e.desenho);
  const t = tipoDe(e.type);
  const n = Math.max(0, Math.round(e.chairs));
  if (n === 0 || t.cadeiras === 'nenhuma') return [];
  const { w, h } = e;
  const d = CADEIRA / 2 + AFASTAMENTO; // do bordo da mesa ao centro da cadeira
  if (t.forma === 'redonda') {
    const r = Math.min(w, h) / 2 + d;
    return Array.from({ length: n }, (_, i) => {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { x: w / 2 + Math.cos(ang) * r, y: h / 2 + Math.sin(ang) * r, a: viradaParaDentro(ang) };
    });
  }
  if (t.forma === 'oval') {
    // espaçadas por igual ao longo da elipse (não por ângulo, que as juntaria nas pontas)
    const rx = w / 2 + d;
    const ry = h / 2 + d;
    const passos = 720;
    const pts = Array.from({ length: passos + 1 }, (_, i) => { const t2 = (i / passos) * Math.PI * 2 - Math.PI / 2; return { t: t2, x: Math.cos(t2) * rx, y: Math.sin(t2) * ry }; });
    const acum = [0];
    for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = acum[acum.length - 1];
    return Array.from({ length: n }, (_, k) => {
      const alvo = (k / n) * total;
      let i = acum.findIndex((v) => v >= alvo);
      if (i < 0) i = pts.length - 1;
      const p = pts[i];
      // normal da elipse nesse ponto
      const nx = Math.cos(p.t) / rx;
      const ny = Math.sin(p.t) / ry;
      return { x: w / 2 + p.x, y: h / 2 + p.y, a: viradaParaDentro(Math.atan2(ny, nx)) };
    });
  }
  if (t.cadeiras === 'arco') {
    // meia-lua / serpentina: no lado curvo (em baixo), viradas para dentro
    const rx = w / 2 + d;
    const ry = (t.forma === 'meia-lua' ? h : h / 2) + d;
    const cy = t.forma === 'meia-lua' ? 0 : h / 2;
    return Array.from({ length: n }, (_, i) => {
      const ang = Math.PI - ((i + 0.5) / n) * Math.PI; // de 180° a 0°, por baixo
      return { x: w / 2 + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry, a: viradaParaDentro(ang) };
    });
  }
  if (t.cadeiras === 'frente') return aoLongo(n, 0, h + d, w, h + d, 0);
  if (t.cadeiras === 'lados') {
    const cima = Math.ceil(n / 2);
    return [...aoLongo(cima, 0, -d, w, -d, 180), ...aoLongo(n - cima, 0, h + d, w, h + d, 0)];
  }
  // à volta: os lados compridos primeiro; uma cabeceira em cada ponta quando sobram
  const comprido = w >= h;
  const quadrada = Math.abs(w - h) < 1;
  if (quadrada) {
    const porLado = [0, 1, 2, 3].map((i) => Math.floor(n / 4) + (i < n % 4 ? 1 : 0));
    return [
      ...aoLongo(porLado[0], 0, -d, w, -d, 180),
      ...aoLongo(porLado[1], w + d, 0, w + d, h, 270),
      ...aoLongo(porLado[2], w, h + d, 0, h + d, 0),
      ...aoLongo(porLado[3], -d, h, -d, 0, 90),
    ];
  }
  const pontas = n >= 6 ? 2 : n >= 5 ? 1 : 0;
  const resto = n - pontas;
  const lado1 = Math.ceil(resto / 2);
  const lado2 = resto - lado1;
  if (comprido) {
    return [
      ...aoLongo(lado1, 0, -d, w, -d, 180),
      ...aoLongo(lado2, 0, h + d, w, h + d, 0),
      ...(pontas >= 1 ? [{ x: -d, y: h / 2, a: 90 }] : []),
      ...(pontas >= 2 ? [{ x: w + d, y: h / 2, a: 270 }] : []),
    ];
  }
  return [
    ...aoLongo(lado1, -d, 0, -d, h, 90),
    ...aoLongo(lado2, w + d, 0, w + d, h, 270),
    ...(pontas >= 1 ? [{ x: w / 2, y: -d, a: 180 }] : []),
    ...(pontas >= 2 ? [{ x: w / 2, y: h + d, a: 0 }] : []),
  ];
}

/** Espaço que as cadeiras ocupam fora da mesa (para não encostar mesas). */
export const FOLGA_CADEIRAS = CADEIRA + AFASTAMENTO;
