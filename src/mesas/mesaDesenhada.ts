// Mesas desenhadas à medida (editor de mesas): forma, lugares em cada lado, largura dos braços
// (U e T), cantos arredondados e cor da toalha. Daqui saem o contorno (2D, 3D, PDF) e as cadeiras.
//
// Coordenadas locais da mesa: (0,0) no canto de cima à esquerda, w × h em cm. Cada cadeira tem a
// rotação `a` com a mesma regra do catálogo: com 0° a mesa fica para cima (−y).

export type FormaDesenho = 'retangulo' | 'redonda' | 'oval' | 'u' | 't' | 'livre' | 'faixa';

export interface DesenhoMesa {
  forma: FormaDesenho;
  /** Lugares em cada lado (retângulo). No U: "baixo" = por dentro. No T: "baixo" = por baixo da barra, "esquerda"/"direita" = a haste. */
  lados: { cima: number; baixo: number; esquerda: number; direita: number };
  /** Lugares à volta (redonda e oval). */
  volta: number;
  /** Largura do tampo nos braços do U e do T (cm). */
  braco: number;
  /** Raio dos cantos (retângulo). */
  cantos: number;
  /** Cor da toalha; sem cor usa a do estilo. */
  cor: string | null;
  /** Forma livre (desenhada à mão): os cantos do contorno, em cm, a partir de (0,0). Estica com w × h. */
  pontos?: { x: number; y: number }[];
  /** Forma livre: cm de mesa por pessoa (60 por omissão). */
  espaco?: number;
  /** Forma livre e faixa: lados sem lugares (livre: índice do canto onde o lado começa; faixa: troço × 2 + lado, ver trocosDaFaixa). */
  semLugares?: number[];
  /** Forma livre com curvas: o contorno passa suavemente pelos cantos, menos nos `bicos`. */
  curva?: boolean;
  /** Forma livre com curvas: cantos que ficam em bico (a ponta de uma gota). */
  bicos?: number[];
  /** Faixa (serpentina desenhada à mão): a linha do meio da mesa, em cm. Estica com w × h. */
  linha?: { x: number; y: number }[];
  /** Faixa em várias peças (ex.: duas meias-luas encaixadas): uma linha do meio por peça. Tem prioridade sobre `linha`. */
  linhas?: { x: number; y: number }[][];
  /** Faixa: largura do tampo (cm). */
  largura?: number;
  /** Faixa: pontas redondas (por omissão) ou cortadas a direito. */
  pontas?: 'redondas' | 'direitas';
}

/** Modelo de mesa guardado no evento ("Os meus modelos"). */
export interface ModeloMesa {
  id: string;
  nome: string;
  w: number;
  h: number;
  desenho: DesenhoMesa;
}

export interface CadeiraLocal { x: number; y: number; a: number }

const CADEIRA = 46;
const D = CADEIRA / 2 + 12; // do bordo da mesa ao centro da cadeira
const POR_PESSOA = 60; // cm de mesa por pessoa

export const DESENHO_INICIAL: DesenhoMesa = { forma: 'retangulo', lados: { cima: 4, baixo: 4, esquerda: 1, direita: 1 }, volta: 10, braco: 100, cantos: 12, cor: null };

/** Lugares da mesa. Na forma livre dependem do tamanho (w × h); sem tamanho usa o desenhado. */
export function lugaresDoDesenho(d: DesenhoMesa, w?: number, h?: number): number {
  if (d.forma === 'livre' || d.forma === 'faixa') { const t = tamanhoDoDesenho(d); return cadeirasDoDesenho(w ?? t.w, h ?? t.h, d).length; }
  return d.forma === 'redonda' || d.forma === 'oval' ? d.volta : d.lados.cima + d.lados.baixo + d.lados.esquerda + d.lados.direita;
}

const caixaPontos = (pts: { x: number; y: number }[]) => {
  if (!pts.length) return { x0: 0, y0: 0, w: 1, h: 1 };
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  return { x0, y0, w: Math.max(1, Math.max(...xs) - x0), h: Math.max(1, Math.max(...ys) - y0) };
};

/** Contorno da forma livre esticado para w × h. */
function pontosLivres(w: number, h: number, d: DesenhoMesa) {
  const pts = d.pontos ?? [];
  const c = caixaPontos(pts);
  return pts.map((p) => ({ x: ((p.x - c.x0) / c.w) * w, y: ((p.y - c.y0) / c.h) * h }));
}

/** O ponto está dentro do polígono? */
export function dentroDe(pts: { x: number; y: number }[], x: number, y: number) {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i]; const b = pts[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) d = !d;
  }
  return d;
}

function distSeg(px: number, py: number, a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x; const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

/**
 * Cadeiras da forma livre: ao longo de cada lado, por fora, a `espaco` cm umas das outras, viradas
 * para a mesa. Ficam de fora as que cairiam dentro da mesa ou demasiado perto de outro lado (cantos
 * para dentro, como o fundo de um U estreito) ou em cima de outra cadeira.
 */
function cadeirasLivres(w: number, h: number, d: DesenhoMesa): CadeiraLocal[] {
  const pts = pontosLivres(w, h, d);
  if (pts.length < 3) return [];
  const espaco = Math.max(45, Math.min(100, d.espaco ?? POR_PESSOA));
  const sem = new Set(d.semLugares ?? []);
  const out: CadeiraLocal[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (sem.has(i)) continue;
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.floor((len - 10) / espaco);
    if (n <= 0) continue;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    // normal para fora: a que, a partir do meio do lado, não cai dentro da mesa
    let nx = uy; let ny = -ux;
    const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
    if (dentroDe(pts, mx + nx * 5, my + ny * 5)) { nx = -nx; ny = -ny; }
    // a mesa fica para −normal: rotação com a mesa "para cima" da cadeira
    const ang = (Math.atan2(-nx, ny) * 180) / Math.PI;
    for (let k = 0; k < n; k++) {
      const t = (len - (n - 1) * espaco) / 2 + k * espaco;
      const x = a.x + ux * t + nx * D;
      const y = a.y + uy * t + ny * D;
      if (dentroDe(pts, x, y)) continue;
      // longe dos outros lados (não entra no fundo de um canto para dentro)
      let perto = false;
      for (let j = 0; j < pts.length && !perto; j++) if (j !== i && distSeg(x, y, pts[j], pts[(j + 1) % pts.length]) < D - 6) perto = true;
      if (perto || out.some((c) => Math.hypot(c.x - x, c.y - y) < CADEIRA * 0.95)) continue;
      out.push({ x, y, a: ang });
    }
  }
  return out;
}

// ─── Curvas: forma livre com curvas e faixas (serpentinas) ──────────────────────

type P = { x: number; y: number };
/** Ponto de uma curva amostrada, com o lado (índice) de onde veio. */
export type Amostra = P & { i: number };

/**
 * Curva de Catmull-Rom pelos pontos, amostrada de `passo` em `passo` cm. Nos `bicos` a curva
 * parte em ângulo (entre dois bicos seguidos o lado fica direito). Cada amostra leva o índice do
 * troço (do ponto i ao i+1) a que pertence.
 */
export function suavizar(pts: P[], fechado: boolean, bicos: number[] = [], passo = 6): Amostra[] {
  const n = pts.length;
  if (n < 2) return pts.map((p, i) => ({ ...p, i }));
  const bico = new Set(bicos);
  const at = (k: number) => pts[((k % n) + n) % n];
  const out: Amostra[] = [];
  const troços = fechado ? n : n - 1;
  for (let i = 0; i < troços; i++) {
    const p1 = at(i);
    const p2 = at(i + 1);
    const p0 = (fechado || i > 0) && !bico.has(i) ? at(i - 1) : p1;
    const p3 = (fechado || i + 2 < n) && !bico.has((i + 1) % n) ? at(i + 2) : p2;
    const m = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / passo));
    for (let k = 0; k < m; k++) {
      const t = k / m; const t2 = t * t; const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y), i });
    }
  }
  if (!fechado) out.push({ ...pts[n - 1], i: n - 2 });
  return out;
}

/** Estica os pontos para caberem em (x0, y0) + w × h (um eixo sem altura fica a meio). */
function esticar<T extends P>(pts: T[], w: number, h: number, x0 = 0, y0 = 0): T[] {
  const c = caixaPontos(pts);
  const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
  const lw = Math.max(...xs) - c.x0; const lh = Math.max(...ys) - c.y0;
  return pts.map((p) => ({ ...p, x: x0 + (lw < 1 ? w / 2 : ((p.x - c.x0) / lw) * w), y: y0 + (lh < 1 ? h / 2 : ((p.y - c.y0) / lh) * h) }));
}

/** Contorno da forma livre com curvas (amostrado), esticado para w × h. */
function contornoCurvo(w: number, h: number, d: DesenhoMesa): Amostra[] {
  return esticar(suavizar(d.pontos ?? [], true, d.bicos ?? []), w, h);
}

/** Normais (unitárias) de uma linha amostrada; num contorno fechado, para fora. */
function normais(pts: P[], fechado: boolean): P[] {
  const n = pts.length;
  const s = fechado && area(pts) < 0 ? -1 : 1;
  return pts.map((_, k) => {
    const a = fechado ? pts[(k - 1 + n) % n] : pts[Math.max(0, k - 1)];
    const b = fechado ? pts[(k + 1) % n] : pts[Math.min(n - 1, k + 1)];
    const tx = b.x - a.x; const ty = b.y - a.y;
    const l = Math.hypot(tx, ty) || 1;
    return { x: (s * ty) / l, y: (-s * tx) / l };
  });
}

function area(pts: P[]) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i]; const b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
  return s / 2;
}

/** Distância do ponto à linha (polilinha; fechada se `fechado`). */
function distLinha(x: number, y: number, pts: P[], fechado: boolean) {
  let m = Infinity;
  const n = fechado ? pts.length : pts.length - 1;
  for (let j = 0; j < n; j++) m = Math.min(m, distSeg(x, y, pts[j], pts[(j + 1) % pts.length]));
  return m;
}

/**
 * Cadeiras ao longo de uma linha curva: `caminho` são os centros possíveis (a linha da mesa afastada
 * para fora), `normal` aponta para fora da mesa. Em cada troço seguido com lugares põe tantas quantas
 * couberem a `espaco` cm, ao meio; `serve` recusa as que ficam em cima da mesa (curvas apertadas).
 */
function cadeirasNaCurva(caminho: P[], normal: P[], usar: boolean[], fechado: boolean, espaco: number, serve: (x: number, y: number) => boolean, out: CadeiraLocal[]) {
  const n = caminho.length;
  // troços seguidos com lugares (num contorno fechado todo com lugares, a volta inteira)
  const troços: number[][] = [];
  let atual: number[] = [];
  const inicio = fechado ? Math.max(0, usar.findIndex((u, k) => u && !usar[(k - 1 + n) % n])) : 0;
  for (let q = 0; q < n; q++) {
    const k = (inicio + q) % n;
    if (usar[k]) atual.push(k); else if (atual.length) { troços.push(atual); atual = []; }
  }
  if (atual.length) troços.push(atual);
  const voltaInteira = fechado && usar.every(Boolean);
  for (const t of troços) {
    const idx = voltaInteira ? [...t, t[0]] : t;
    const acum = [0];
    for (let k = 1; k < idx.length; k++) acum.push(acum[k - 1] + Math.hypot(caminho[idx[k]].x - caminho[idx[k - 1]].x, caminho[idx[k]].y - caminho[idx[k - 1]].y));
    const total = acum[acum.length - 1];
    const quantas = voltaInteira ? Math.floor(total / espaco) : Math.floor((total + espaco * 0.6) / espaco);
    if (quantas <= 0) continue;
    const folga = voltaInteira ? 0 : (total - (quantas - 1) * espaco) / 2;
    for (let c = 0; c < quantas; c++) {
      const alvo = folga + c * espaco;
      let k = acum.findIndex((v) => v >= alvo);
      if (k <= 0) k = 1;
      const f = (alvo - acum[k - 1]) / ((acum[k] - acum[k - 1]) || 1);
      const a = idx[k - 1]; const b = idx[k];
      const x = caminho[a].x + (caminho[b].x - caminho[a].x) * f;
      const y = caminho[a].y + (caminho[b].y - caminho[a].y) * f;
      const nx = normal[a].x + (normal[b].x - normal[a].x) * f;
      const ny = normal[a].y + (normal[b].y - normal[a].y) * f;
      if (!serve(x, y) || out.some((o) => Math.hypot(o.x - x, o.y - y) < CADEIRA * 0.95)) continue;
      out.push({ x, y, a: (Math.atan2(-nx, ny) * 180) / Math.PI });
    }
  }
}

/** Forma livre com curvas: cadeiras à volta, a seguir a curva. */
function cadeirasCurvas(w: number, h: number, d: DesenhoMesa): CadeiraLocal[] {
  const pts = contornoCurvo(w, h, d);
  if (pts.length < 3) return [];
  const nor = normais(pts, true);
  const caminho = pts.map((p, k) => ({ x: p.x + nor[k].x * D, y: p.y + nor[k].y * D }));
  const sem = new Set(d.semLugares ?? []);
  const out: CadeiraLocal[] = [];
  const espaco = Math.max(45, Math.min(100, d.espaco ?? POR_PESSOA));
  cadeirasNaCurva(caminho, nor, pts.map((p) => !sem.has(p.i)), true, espaco, (x, y) => !dentroDe(pts, x, y) && distLinha(x, y, pts, true) > D - 8, out);
  return out;
}

const LARGURA_FAIXA = 75;
const larguraDe = (d: DesenhoMesa) => Math.max(50, Math.min(150, d.largura ?? LARGURA_FAIXA));

/** Peças da faixa, cada uma com a sua linha do meio (duas meias-luas encaixadas são duas peças). */
export const linhasDe = (d: DesenhoMesa): P[][] => (d.linhas?.length ? d.linhas : d.linha ? [d.linha] : []);

/** Faixa: as linhas do meio, suaves, esticadas juntas para caber em w × h (descontada a largura do tampo). */
export function linhasDaFaixa(w: number, h: number, d: DesenhoMesa): P[][] {
  const k = `${w}|${h}|${larguraDe(d)}|${JSON.stringify(linhasDe(d))}`;
  let v = cacheLinha.get(k);
  if (!v) { if (cacheLinha.size > 300) cacheLinha.clear(); v = linhasSuaves(w, h, d); cacheLinha.set(k, v); }
  return v;
}
const cacheLinha = new Map<string, P[][]>();

/** A primeira (ou única) linha do meio. */
export const linhaDaFaixa = (w: number, h: number, d: DesenhoMesa): P[] => linhasDaFaixa(w, h, d)[0] ?? [];

function linhasSuaves(w: number, h: number, d: DesenhoMesa): P[][] {
  const L = larguraDe(d);
  const lisas = linhasDe(d).map((l) => suavizar(l, false, [], 5));
  const todos = lisas.flat();
  if (!todos.length) return [];
  const xs = todos.map((p) => p.x); const ys = todos.map((p) => p.y);
  const x0 = Math.min(...xs); const y0 = Math.min(...ys);
  const lw = Math.max(...xs) - x0; const lh = Math.max(...ys) - y0;
  const W = Math.max(1, w - L); const H = Math.max(1, h - L);
  return lisas.map((l) => apertar(l.map((p) => ({ x: L / 2 + (lw < 1 ? W / 2 : ((p.x - x0) / lw) * W), y: L / 2 + (lh < 1 ? H / 2 : ((p.y - y0) / lh) * H) })), L));
}

/**
 * Suaviza a linha até nenhuma curva ser mais apertada do que meia largura de mesa (senão o lado de
 * dentro da curva fazia um bico).
 */
function apertar(pts: P[], L: number): P[] {
  const minimo = (L / 2) * 1.15;
  const raio = (a: P, b: P, c: P) => {
    const ab = Math.hypot(b.x - a.x, b.y - a.y); const bc = Math.hypot(c.x - b.x, c.y - b.y); const ca = Math.hypot(a.x - c.x, a.y - c.y);
    const ar = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
    return ar < 1e-6 ? Infinity : (ab * bc * ca) / (4 * ar);
  };
  for (let volta = 0; volta < 120; volta++) {
    const apertado = new Set<number>();
    for (let k = 3; k < pts.length - 3; k++) if (raio(pts[k - 3], pts[k], pts[k + 3]) < minimo) for (let j = k - 4; j <= k + 4; j++) apertado.add(j);
    if (!apertado.size) break;
    const antes = pts.map((p) => ({ ...p }));
    for (const j of apertado) if (j > 0 && j < pts.length - 1) { pts[j].x = antes[j].x * 0.5 + (antes[j - 1].x + antes[j + 1].x) * 0.25; pts[j].y = antes[j].y * 0.5 + (antes[j - 1].y + antes[j + 1].y) * 0.25; }
  }
  return pts;
}

/**
 * Faixa: troço de cada amostra da linha. Um troço acaba onde a curva muda de sentido (no meio de
 * um S), para se poder tirar os lugares só do lado de dentro de cada volta. Viragens pequenas
 * (tremor, bocados quase direitos) não partem o troço.
 */
export function trocosDaFaixa(linha: P[]): number[] {
  const n = linha.length;
  const passo = 3;
  // sinal e ângulo da viragem em cada amostra
  const vira = linha.map((_, k) => {
    if (k < passo || k >= n - passo) return 0;
    const a = linha[k - passo]; const b = linha[k]; const c = linha[k + passo];
    const cruz = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    const prod = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
    return Math.atan2(cruz, prod) / passo; // por amostra
  });
  // corridas com o mesmo sentido (as quase direitas juntam-se à corrida em que estão)
  const corridas: { s: number; de: number; total: number }[] = [];
  vira.forEach((v, k) => {
    const s = Math.abs(v) < 0.004 ? 0 : Math.sign(v);
    const ult = corridas[corridas.length - 1];
    if (!ult || (s !== 0 && ult.s !== 0 && s !== ult.s)) corridas.push({ s, de: k, total: Math.abs(v) });
    else { if (ult.s === 0) ult.s = s; ult.total += Math.abs(v); }
  });
  // as corridas que viram pouco (menos de ~35°) juntam-se à anterior
  // (uma corrida fraca no início toma o sentido da primeira forte, em vez de ser um troço sozinho)
  const fortes: { s: number; de: number; forte: boolean }[] = [];
  for (const c of corridas) {
    const forte = c.total >= 0.6;
    const ult = fortes[fortes.length - 1];
    if (ult && !ult.forte && forte && fortes.length === 1) { ult.s = c.s; ult.forte = true; continue; }
    if (ult && (!forte || c.s === ult.s)) continue;
    fortes.push({ s: c.s, de: c.de, forte });
  }
  const out: number[] = [];
  let t = 0;
  for (let k = 0; k < n; k++) { while (t + 1 < fortes.length && k >= fortes[t + 1].de) t++; out.push(t); }
  return out;
}

/** Índice em `semLugares` do lado (0/1) de um troço da faixa. */
const ladoDoTroco = (troco: number, lado: number) => troco * 2 + lado;

/** Troços de todas as peças, numerados a seguir uns aos outros. */
function trocosGlobais(linhas: P[][]): number[][] {
  let base = 0;
  return linhas.map((l) => {
    const t = trocosDaFaixa(l).map((v) => v + base);
    base = t.reduce((m, v) => Math.max(m, v + 1), base);
    return t;
  });
}

/** Faixa: os dois bordos de cada peça (lado 0 e lado 1), sem os bocados que dobram para dentro nas curvas apertadas. */
function bordosDaFaixa(w: number, h: number, d: DesenhoMesa) {
  const linhas = linhasDaFaixa(w, h, d);
  const r = larguraDe(d) / 2;
  const trocos = trocosGlobais(linhas);
  const pecas = linhas.map((linha, i) => {
    const nor = normais(linha, false);
    const bordo = (s: number) => linha.map((p, k) => ({ x: p.x + nor[k].x * r * s, y: p.y + nor[k].y * r * s, k }));
    const limpo = (b: (P & { k: number })[]) => b.filter((q) => distLinha(q.x, q.y, linha, false) > r - 2);
    return { linha, nor, troco: trocos[i], lado: [limpo(bordo(1)), limpo(bordo(-1))] };
  });
  return { r, pecas };
}

/** Faixa: o contorno fechado de cada peça (bordo, ponta, o outro bordo, a outra ponta). Pontas redondas ou direitas. */
function contornosFaixa(w: number, h: number, d: DesenhoMesa): P[][] {
  const { r, pecas } = bordosDaFaixa(w, h, d);
  const xy = ({ x, y }: P) => ({ x, y });
  return pecas.filter((p) => p.linha.length >= 2).map(({ linha, nor, lado }) => {
    const ponta = (p: P, n: P, a0: number) => (d.pontas === 'direitas' ? [] : Array.from({ length: 13 }, (_, k) => {
      const a = Math.atan2(n.y, n.x) + a0 + (k / 12) * Math.PI;
      return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
    }).slice(1, -1));
    const fim = linha.length - 1;
    return [...lado[0].map(xy), ...ponta(linha[fim], nor[fim], 0), ...[...lado[1]].reverse().map(xy), ...ponta(linha[0], nor[0], Math.PI)];
  });
}

/** Faixa: cadeiras dos dois lados de cada peça, ao longo da curva (menos nos troços tirados e em cima de outra peça). */
function cadeirasFaixa(w: number, h: number, d: DesenhoMesa): CadeiraLocal[] {
  const linhas = linhasDaFaixa(w, h, d).filter((l) => l.length >= 2);
  const r = larguraDe(d) / 2;
  const trocos = trocosGlobais(linhas);
  const espaco = Math.max(45, Math.min(100, d.espaco ?? POR_PESSOA));
  const sem = new Set(d.semLugares ?? []);
  const out: CadeiraLocal[] = [];
  const longeDaMesa = (x: number, y: number) => linhas.every((l) => distLinha(x, y, l, false) > r + D - 8);
  linhas.forEach((linha, i) => {
    const nor = normais(linha, false);
    [1, -1].forEach((s, lado) => {
      const n = nor.map((q) => ({ x: q.x * s, y: q.y * s }));
      const caminho = linha.map((p, k) => ({ x: p.x + n[k].x * (r + D), y: p.y + n[k].y * (r + D) }));
      const usar = trocos[i].map((t) => !sem.has(ladoDoTroco(t, lado)));
      cadeirasNaCurva(caminho, n, usar, false, espaco, longeDaMesa, out);
    });
  });
  return out;
}

/**
 * Lados em que se pode tocar no editor para tirar/repor lugares: cada um com o índice que vai para
 * `semLugares` e a linha a desenhar.
 */
export function ladosDoDesenho(w: number, h: number, d: DesenhoMesa): { i: number; pts: P[] }[] {
  if (d.forma === 'faixa') {
    // cada troço de cada bordo de cada peça (um S tem dois troços: cada volta, por fora e por dentro)
    const b = bordosDaFaixa(w, h, d);
    const out: { i: number; pts: P[] }[] = [];
    b.pecas.forEach((peca) => peca.lado.forEach((bordo, lado) => {
      let ult: { i: number; pts: P[] } | null = null;
      for (const q of bordo) {
        const i = ladoDoTroco(peca.troco[q.k], lado);
        if (ult && ult.i === i) ult.pts.push({ x: q.x, y: q.y }); else { ult = { i, pts: [{ x: q.x, y: q.y }] }; out.push(ult); }
      }
    }));
    return out;
  }
  if (d.forma !== 'livre') return [];
  if (!d.curva) { const p = pontosLivres(w, h, d); return p.map((a, i) => ({ i, pts: [a, p[(i + 1) % p.length]] })); }
  const c = contornoCurvo(w, h, d);
  const out: { i: number; pts: P[] }[] = [];
  c.forEach((p, k) => {
    const ult = out[out.length - 1];
    if (ult && ult.i === p.i) ult.pts.push(p); else { if (ult) ult.pts.push(p); out.push({ i: p.i, pts: [p] }); }
  });
  if (out.length) out[out.length - 1].pts.push(c[0]);
  return out;
}

/** Tamanho que dá ~60 cm a cada pessoa (o editor usa-o com "tamanho automático"). */
export function tamanhoDoDesenho(d: DesenhoMesa): { w: number; h: number } {
  if (d.forma === 'livre') { const c = caixaPontos(d.pontos ?? []); return { w: Math.round(c.w), h: Math.round(c.h) }; }
  if (d.forma === 'faixa') { const c = caixaPontos(linhasDe(d).flat()); const L = larguraDe(d); return { w: Math.round(c.w + L), h: Math.round(c.h + L) }; }
  const l = d.lados;
  const r10 = (v: number) => Math.round(v / 10) * 10;
  switch (d.forma) {
    case 'redonda': {
      const diam = Math.max(90, r10((d.volta * POR_PESSOA) / Math.PI));
      return { w: diam, h: diam };
    }
    case 'oval': {
      const h = Math.max(90, r10((d.volta * POR_PESSOA) / (Math.PI * 1.75)));
      return { w: r10(h * 2.3), h };
    }
    case 'u':
      return { w: Math.max(d.braco * 2 + 60, r10(Math.max(l.cima, l.baixo + 2 * (d.braco / POR_PESSOA)) * POR_PESSOA)), h: Math.max(d.braco + 60, r10(Math.max(l.esquerda, l.direita) * POR_PESSOA)) };
    case 't':
      return { w: Math.max(d.braco + 120, r10(Math.max(l.cima, l.baixo + 1) * POR_PESSOA)), h: Math.max(d.braco + 60, d.braco + r10(Math.max(l.esquerda, l.direita) * POR_PESSOA)) };
    default:
      return { w: Math.max(80, r10(Math.max(l.cima, l.baixo, 1) * POR_PESSOA)), h: Math.max(70, r10(Math.max(l.esquerda, l.direita, 1) * POR_PESSOA)) };
  }
}

/** Contorno da mesa como pontos (elipses e cantos amostrados), para o 3D e para os cálculos. */
export function poligono(w: number, h: number, d: DesenhoMesa): { x: number; y: number }[] {
  if (d.forma === 'livre') return d.curva ? contornoCurvo(w, h, d).map(({ x, y }) => ({ x, y })) : pontosLivres(w, h, d);
  if (d.forma === 'faixa') return contornosFaixa(w, h, d)[0] ?? [];
  const b = Math.min(d.braco, w / 2 - 10, h - 10);
  if (d.forma === 'redonda' || d.forma === 'oval') {
    return Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2; return { x: w / 2 + Math.cos(a) * w / 2, y: h / 2 + Math.sin(a) * h / 2 }; });
  }
  if (d.forma === 'u') return [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: w - b, y: h }, { x: w - b, y: b }, { x: b, y: b }, { x: b, y: h }, { x: 0, y: h }];
  if (d.forma === 't') {
    const meio = w / 2;
    return [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: b }, { x: meio + b / 2, y: b }, { x: meio + b / 2, y: h }, { x: meio - b / 2, y: h }, { x: meio - b / 2, y: b }, { x: 0, y: b }];
  }
  // retângulo com cantos arredondados
  const r = Math.max(0, Math.min(d.cantos, w / 2, h / 2));
  if (r < 1) return [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
  const pts: { x: number; y: number }[] = [];
  const canto = (cx: number, cy: number, a0: number) => { for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * (Math.PI / 2); pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }); } };
  canto(w - r, r, -Math.PI / 2);
  canto(w - r, h - r, 0);
  canto(r, h - r, Math.PI / 2);
  canto(r, r, Math.PI);
  return pts;
}

/** Contornos da mesa (uma faixa pode ter várias peças; as outras formas têm um só). */
export function poligonos(w: number, h: number, d: DesenhoMesa): { x: number; y: number }[][] {
  return d.forma === 'faixa' ? contornosFaixa(w, h, d) : [poligono(w, h, d)];
}

/** Contorno em SVG. */
export function caminho(w: number, h: number, d: DesenhoMesa): string {
  if (d.forma === 'faixa') return contornosFaixa(w, h, d).map((c) => `M${c.map((p) => `${p.x} ${p.y}`).join('L')}Z`).join('');
  if (d.forma === 'redonda' || d.forma === 'oval') return `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 0 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 0 0 ${h / 2}Z`;
  if (d.forma === 'retangulo') {
    const r = Math.max(0, Math.min(d.cantos, w / 2, h / 2));
    return `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
  }
  return `M${poligono(w, h, d).map((p) => `${p.x} ${p.y}`).join('L')}Z`;
}

/** n lugares espaçados num segmento, todos com a rotação `a`. */
function aoLongo(n: number, x0: number, y0: number, x1: number, y1: number, a: number): CadeiraLocal[] {
  return Array.from({ length: Math.max(0, n) }, (_, i) => { const t = (i + 0.5) / n; return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a }; });
}

// as curvas custam a calcular e a tela pede as cadeiras a cada desenho: guardam-se as últimas
const cache = new Map<string, CadeiraLocal[]>();
function memo(w: number, h: number, d: DesenhoMesa, f: () => CadeiraLocal[]) {
  const k = `${w}|${h}|${JSON.stringify(d)}`;
  let v = cache.get(k);
  if (!v) { if (cache.size > 300) cache.clear(); v = f(); cache.set(k, v); }
  return v;
}

/** Cadeiras da mesa desenhada. */
export function cadeirasDoDesenho(w: number, h: number, d: DesenhoMesa): CadeiraLocal[] {
  if (d.forma === 'livre') return memo(w, h, d, () => (d.curva ? cadeirasCurvas(w, h, d) : cadeirasLivres(w, h, d)));
  if (d.forma === 'faixa') return memo(w, h, d, () => cadeirasFaixa(w, h, d));
  const l = d.lados;
  if (d.forma === 'redonda' || d.forma === 'oval') {
    // espaçadas por igual ao longo da elipse
    const rx = w / 2 + D;
    const ry = h / 2 + D;
    const n = d.volta;
    if (n <= 0) return [];
    const passos = 720;
    const pts = Array.from({ length: passos + 1 }, (_, i) => { const t = (i / passos) * Math.PI * 2 - Math.PI / 2; return { t, x: Math.cos(t) * rx, y: Math.sin(t) * ry }; });
    const acum = [0];
    for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = acum[acum.length - 1];
    return Array.from({ length: n }, (_, k) => {
      const i = Math.max(0, acum.findIndex((v) => v >= (k / n) * total));
      const p = pts[i];
      const ang = Math.atan2(Math.sin(p.t) / ry, Math.cos(p.t) / rx);
      return { x: w / 2 + p.x, y: h / 2 + p.y, a: (ang * 180) / Math.PI - 90 };
    });
  }
  const b = Math.min(d.braco, w / 2 - 10, h - 10);
  if (d.forma === 'u') {
    return [
      ...aoLongo(l.cima, 0, -D, w, -D, 180),
      ...aoLongo(l.esquerda, -D, 0, -D, h, 90),
      ...aoLongo(l.direita, w + D, 0, w + D, h, 270),
      ...aoLongo(l.baixo, b, b + D, w - b, b + D, 0), // por dentro, viradas para a barra de cima
    ];
  }
  if (d.forma === 't') {
    const meio = w / 2;
    const esqB = Math.ceil(l.baixo / 2);
    return [
      ...aoLongo(l.cima, 0, -D, w, -D, 180),
      ...aoLongo(esqB, 0, b + D, meio - b / 2 - D, b + D, 0),
      ...aoLongo(l.baixo - esqB, meio + b / 2 + D, b + D, w, b + D, 0),
      ...aoLongo(l.esquerda, meio - b / 2 - D, b + D * 2, meio - b / 2 - D, h, 90),
      ...aoLongo(l.direita, meio + b / 2 + D, b + D * 2, meio + b / 2 + D, h, 270),
    ];
  }
  return [
    ...aoLongo(l.cima, 0, -D, w, -D, 180),
    ...aoLongo(l.baixo, 0, h + D, w, h + D, 0),
    ...aoLongo(l.esquerda, -D, 0, -D, h, 90),
    ...aoLongo(l.direita, w + D, 0, w + D, h, 270),
  ];
}

/** Onde escrever o nome da mesa (no tampo largo) e o espaço que há para ele. */
export function zonaDoNome(w: number, h: number, d: DesenhoMesa) {
  if (d.forma === 'faixa') {
    // no troço mais deitado perto do meio da linha (da peça mais comprida)
    const comp = (l: P[]) => l.reduce((t, p, k) => (k ? t + Math.hypot(p.x - l[k - 1].x, p.y - l[k - 1].y) : 0), 0);
    const linha = linhasDaFaixa(w, h, d).reduce<P[]>((m, l) => (comp(l) > comp(m) ? l : m), []);
    const L = larguraDe(d);
    let melhor = linha[Math.floor(linha.length / 2)] ?? { x: w / 2, y: h / 2 };
    let nota = Infinity;
    for (let k = 1; k < linha.length - 1; k++) {
      const meio = Math.abs(k / (linha.length - 1) - 0.5);
      if (meio > 0.3) continue;
      const a = linha[k - 1]; const b = linha[k + 1];
      const inclinacao = Math.abs(Math.atan2(b.y - a.y, Math.abs(b.x - a.x)));
      const v = inclinacao + meio;
      if (v < nota) { nota = v; melhor = linha[k]; }
    }
    return { x: melhor.x, y: melhor.y, largura: L * 2.4, altura: L * 0.85 };
  }
  if (d.forma === 'livre' && d.curva) {
    // ao centro, se lá houver mesa; a largura é a da mesa a essa altura
    const pts = contornoCurvo(w, h, d);
    let cx = w / 2; let cy = h / 2;
    if (!dentroDe(pts, cx, cy)) { const c = pts.reduce((t, p) => ({ x: t.x + p.x / pts.length, y: t.y + p.y / pts.length }), { x: 0, y: 0 }); cx = c.x; cy = c.y; }
    const corda = (dx: number, dy: number) => { let t = 0; while (t < Math.max(w, h) && dentroDe(pts, cx + dx * (t + 2), cy + dy * (t + 2))) t += 2; return t; };
    const e = corda(-1, 0); const dd = corda(1, 0); const c = corda(0, -1); const b = corda(0, 1);
    const largura = (e + dd) * 0.75;
    return { x: cx + (dd - e) / 2, y: cy + (b - c) / 2, largura, altura: Math.min((c + b) * 0.8, largura * 0.8) };
  }
  if (d.forma === 'livre') {
    // no meio do lado mais comprido (a barra de um U, o pé de um L), a meio da espessura do tampo
    const pts = pontosLivres(w, h, d);
    let k = 0;
    let maior = 0;
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; const l = Math.hypot(b.x - a.x, b.y - a.y); if (l > maior) { maior = l; k = i; } });
    const a = pts[k];
    const b = pts[(k + 1) % pts.length];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    let nx = -(b.y - a.y) / maior;
    let ny = (b.x - a.x) / maior;
    if (!dentroDe(pts, mx + nx * 4, my + ny * 4)) { nx = -nx; ny = -ny; }
    let fundo = 4;
    while (fundo < Math.max(w, h) && dentroDe(pts, mx + nx * (fundo + 2), my + ny * (fundo + 2))) fundo += 2;
    const horizontal = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    return {
      x: mx + (nx * fundo) / 2, y: my + (ny * fundo) / 2,
      largura: horizontal ? maior * 0.75 : fundo * 0.85,
      altura: horizontal ? fundo * 0.85 : maior * 0.35,
    };
  }
  const b = Math.min(d.braco, w / 2 - 10, h - 10);
  if (d.forma === 'u' || d.forma === 't') return { x: w / 2, y: b / 2, largura: w * 0.7, altura: b * 0.9 };
  return { x: w / 2, y: h / 2, largura: d.forma === 'retangulo' ? w * 0.88 : w * 0.78, altura: h * 0.9 };
}

/** Os lados que fazem sentido em cada forma, com o nome a mostrar no editor. */
export const LADOS: Record<FormaDesenho, { k: keyof DesenhoMesa['lados']; nome: string }[]> = {
  retangulo: [{ k: 'cima', nome: 'Em cima' }, { k: 'baixo', nome: 'Em baixo' }, { k: 'esquerda', nome: 'À esquerda' }, { k: 'direita', nome: 'À direita' }],
  u: [{ k: 'cima', nome: 'Fora, em cima' }, { k: 'esquerda', nome: 'Fora, à esquerda' }, { k: 'direita', nome: 'Fora, à direita' }, { k: 'baixo', nome: 'Por dentro' }],
  t: [{ k: 'cima', nome: 'Em cima' }, { k: 'baixo', nome: 'Por baixo da barra' }, { k: 'esquerda', nome: 'Haste, à esquerda' }, { k: 'direita', nome: 'Haste, à direita' }],
  redonda: [],
  oval: [],
  livre: [],
  faixa: [],
};

/**
 * Desenho equivalente a uma mesa do catálogo (para a abrir no editor): as redondas e ovais ficam
 * com os lugares à volta; as outras com os lugares que já tinham em cada lado.
 */
export function desenhoDe(e: { type: string; w: number; h: number; chairs: number }, cadeiras?: CadeiraLocal[]): DesenhoMesa {
  if (e.type === 'MESA_CIRCULAR') return { ...DESENHO_INICIAL, forma: 'redonda', volta: e.chairs };
  if (e.type === 'MESA_OVAL' || e.type === 'MESA_MEIA_LUA' || e.type === 'MESA_SERPENTINA') return { ...DESENHO_INICIAL, forma: 'oval', volta: e.chairs };
  const lados = { cima: 0, baixo: 0, esquerda: 0, direita: 0 };
  for (const c of cadeiras ?? []) {
    const a = ((Math.round(c.a) % 360) + 360) % 360;
    if (a === 180) lados.cima++;
    else if (a === 0) lados.baixo++;
    else if (a === 90) lados.esquerda++;
    else lados.direita++;
  }
  if (!cadeiras) lados.cima = e.chairs;
  return { ...DESENHO_INICIAL, forma: 'retangulo', lados, cantos: 6 };
}

/**
 * Faixa: tira os lugares do lado de dentro de cada volta (o lado que, sozinho, dá menos lugares),
 * como nas meias-luas e nos S encostados.
 */
export function soPorFora(d: DesenhoMesa, w: number, h: number): number[] {
  if (d.forma !== 'faixa') return d.semLugares ?? [];
  const n = trocosGlobais(linhasDaFaixa(w, h, d)).flat().reduce((m, v) => Math.max(m, v + 1), 0);
  const sem: number[] = [];
  for (let t = 0; t < n; t++) {
    const ficaLado0 = cadeirasDoDesenho(w, h, { ...d, semLugares: [...sem, 2 * t + 1] }).length;
    const ficaLado1 = cadeirasDoDesenho(w, h, { ...d, semLugares: [...sem, 2 * t] }).length;
    sem.push(ficaLado0 >= ficaLado1 ? 2 * t + 1 : 2 * t);
  }
  return sem;
}

/**
 * Linhas do meio feitas (`raio` cm de volta, tampo de `largura` cm): meia-lua (uma meia volta), S
 * (duas seguidas) e duas meias-luas separadas e encaixadas: uma virada para cima, a outra para
 * baixo, com a perna de uma por dentro da volta da outra.
 */
export function linhasFeitas(tipo: 'arco' | 's' | 'duas', raio = 110, largura = 60): { x: number; y: number }[][] {
  const meia = (cx: number, de: number, ate: number) => Array.from({ length: 13 }, (_, i) => { const t = de + ((ate - de) * i) / 12; return { x: Math.round(cx + Math.cos(t) * raio), y: Math.round(raio + Math.sin(t) * raio) }; });
  if (tipo === 'arco') return [meia(raio, Math.PI, 2 * Math.PI)];
  if (tipo === 's') return [[...meia(raio, Math.PI, 0), ...meia(raio * 3, Math.PI, 2 * Math.PI).slice(1)]];
  const passo = 2 * raio - largura - 5;
  return [meia(raio, Math.PI, 0), meia(raio + passo, Math.PI, 2 * Math.PI)];
}
