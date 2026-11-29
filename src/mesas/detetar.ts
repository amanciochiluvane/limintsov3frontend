// Desenho à mão livre → forma de mesa limpa.
//
// O traço (pontos em cm) passa por: simplificação (Ramer–Douglas–Peucker), teste de elipse
// (redonda/oval), teste de retângulo e, se não for nenhuma, polígono com os lados quase
// horizontais/verticais endireitados (dá U, T, L e outras formas certinhas). Um contorno com curvas
// (uma gota, um feijão) fica curvo, com bicos só onde o traço vira de repente. Um traço aberto é a
// linha do meio de uma mesa em faixa (serpentina em S, em onda, em arco).

export interface Ponto { x: number; y: number }

export type Detecao =
  | { forma: 'redonda' | 'oval'; w: number; h: number; descricao: string }
  | { forma: 'retangulo'; w: number; h: number; descricao: string }
  | { forma: 'livre'; w: number; h: number; pontos: Ponto[]; curva?: boolean; bicos?: number[]; descricao: string }
  | { forma: 'faixa'; w: number; h: number; linhas: Ponto[][]; largura: number; descricao: string };

/** Largura do tampo de uma faixa desenhada (cm). */
export const LARGURA_FAIXA = 75;

const dist = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y);

/** Distância de p ao segmento ab. */
function distSegmento(p: Ponto, a: Ponto, b: Ponto) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Ramer–Douglas–Peucker: tira os pontos que quase não mudam a forma. */
export function simplificar(pts: Ponto[], eps: number): Ponto[] {
  if (pts.length < 3) return pts;
  let max = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = distSegmento(pts[i], pts[0], pts[pts.length - 1]);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  return [...simplificar(pts.slice(0, idx + 1), eps).slice(0, -1), ...simplificar(pts.slice(idx), eps)];
}

/** Simplificação de um contorno fechado: começa no ponto mais longe do primeiro (para não cortar um canto). */
function simplificarFechado(pts: Ponto[], eps: number): Ponto[] {
  let k = 0;
  let max = 0;
  pts.forEach((p, i) => { const d = dist(p, pts[0]); if (d > max) { max = d; k = i; } });
  const a = simplificar(pts.slice(0, k + 1), eps);
  const b = simplificar([...pts.slice(k), pts[0]], eps);
  const out = [...a.slice(0, -1), ...b.slice(0, -1)];
  return tirarColineares(out, eps);
}

function tirarColineares(pts: Ponto[], eps: number): Ponto[] {
  let p = pts;
  let mudou = true;
  while (mudou && p.length > 3) {
    mudou = false;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i - 1 + p.length) % p.length];
      const b = p[i];
      const c = p[(i + 1) % p.length];
      if (distSegmento(b, a, c) < eps * 0.6 || dist(a, b) < eps * 0.5) { p = p.filter((_, j) => j !== i); mudou = true; break; }
    }
  }
  return p;
}

export function area(pts: Ponto[]) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i]; const b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
  return s / 2;
}

const caixa = (pts: Ponto[]) => {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
};

const r5 = (v: number) => Math.round(v / 5) * 5;

/**
 * Endireita os lados quase horizontais/verticais (até `tol` graus) e alinha os cantos que ficaram
 * quase à mesma altura ou ao mesmo x (assim um U desenhado à mão fica com os braços iguais).
 */
export function endireitar(pts: Ponto[], tol = 14, junta = 18): Ponto[] {
  const p = pts.map((q) => ({ ...q }));
  const n = p.length;
  for (let volta = 0; volta < 3; volta++) {
    for (let i = 0; i < n; i++) {
      const a = p[i];
      const b = p[(i + 1) % n];
      const ang = Math.abs((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
      const quaseHoriz = ang < tol || ang > 180 - tol;
      const quaseVert = Math.abs(ang - 90) < tol;
      if (quaseHoriz) { const m = (a.y + b.y) / 2; a.y = m; b.y = m; }
      else if (quaseVert) { const m = (a.x + b.x) / 2; a.x = m; b.x = m; }
    }
  }
  // cantos com x ou y quase iguais ficam iguais
  for (const eixo of ['x', 'y'] as const) {
    const ordem = [...p.keys()].sort((i, j) => p[i][eixo] - p[j][eixo]);
    let grupo: number[] = [];
    const fechar = () => {
      if (grupo.length > 1) { const m = grupo.reduce((t, i) => t + p[i][eixo], 0) / grupo.length; grupo.forEach((i) => { p[i][eixo] = m; }); }
      grupo = [];
    };
    for (const i of ordem) {
      if (grupo.length && p[i][eixo] - p[grupo[grupo.length - 1]][eixo] > junta) fechar();
      grupo.push(i);
    }
    fechar();
  }
  return p.map((q) => ({ x: r5(q.x), y: r5(q.y) }));
}

/** Os lados são todos horizontais ou verticais? */
const ortogonal = (pts: Ponto[]) => pts.every((a, i) => { const b = pts[(i + 1) % pts.length]; return Math.abs(a.x - b.x) < 1 || Math.abs(a.y - b.y) < 1; });

/** Cantos "para dentro" (côncavos) de um polígono. */
function concavos(pts: Ponto[]): number[] {
  const s = Math.sign(area(pts));
  const out: number[] = [];
  pts.forEach((b, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length];
    const c = pts[(i + 1) % pts.length];
    const cruz = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.sign(cruz) === -s && Math.abs(cruz) > 1) out.push(i);
  });
  return out;
}

function nomeDaForma(pts: Ponto[]): string {
  const n = pts.length;
  if (!ortogonal(pts)) return `forma livre, ${n} cantos`;
  const cv = concavos(pts);
  if (n === 6 && cv.length === 1) return 'em L';
  if (n === 8 && cv.length === 2) {
    const juntos = Math.abs(cv[0] - cv[1]) === 1 || Math.abs(cv[0] - cv[1]) === n - 1;
    return juntos ? 'em U' : 'em T';
  }
  return `forma livre, ${n} cantos`;
}

/** Quanto o traço vira (graus, 0–180) em cada canto do polígono fechado. */
function viragens(pts: Ponto[]): number[] {
  return pts.map((b, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length];
    const c = pts[(i + 1) % pts.length];
    const v1x = b.x - a.x; const v1y = b.y - a.y; const v2x = c.x - b.x; const v2y = c.y - b.y;
    const cos = (v1x * v2x + v1y * v2y) / ((Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1);
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  });
}

/** Média com os vizinhos (±k pontos): tira o tremor da mão sem mexer nas pontas. */
function alisar(pts: Ponto[], k: number): Ponto[] {
  return pts.map((p, i) => {
    if (i === 0 || i === pts.length - 1) return p;
    const de = Math.max(0, i - k); const ate = Math.min(pts.length - 1, i + k);
    let x = 0; let y = 0;
    for (let j = de; j <= ate; j++) { x += pts[j].x; y += pts[j].y; }
    return { x: x / (ate - de + 1), y: y / (ate - de + 1) };
  });
}

/** Traço aberto: a linha do meio de uma mesa em faixa (ou uma mesa reta, se a linha for direita). */
function detetarFaixa(tracado: Ponto[]): Detecao | null {
  let comp = 0;
  for (let i = 1; i < tracado.length; i++) comp += dist(tracado[i], tracado[i - 1]);
  if (comp < 120) return null;
  const c0 = caixa(tracado);
  const diag = Math.hypot(c0.x1 - c0.x0, c0.y1 - c0.y0);
  const linha = simplificar(alisar(tracado, 3), Math.max(6, diag * 0.025));
  const L = LARGURA_FAIXA;
  if (linha.length === 2) {
    const dx = Math.abs(linha[1].x - linha[0].x);
    const dy = Math.abs(linha[1].y - linha[0].y);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (ang < 12) return { forma: 'retangulo', w: r5(dx), h: 80, descricao: 'reta' };
    if (ang > 78) return { forma: 'retangulo', w: 80, h: r5(dy), descricao: 'reta' };
  }
  // para que lado vira em cada canto: quantas vezes troca dá arco, S ou onda
  // (viragens seguidas para o mesmo lado somam-se; as que somam pouco são tremor da mão)
  const voltas: { s: number; a: number }[] = [];
  for (let i = 1; i < linha.length - 1; i++) {
    const a = linha[i - 1]; const b = linha[i]; const c = linha[i + 1];
    const cruz = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    const ang = (Math.asin(Math.min(1, Math.abs(cruz) / ((dist(a, b) * dist(b, c)) || 1))) * 180) / Math.PI;
    const s = Math.sign(cruz);
    const ult = voltas[voltas.length - 1];
    if (ult && ult.s === s) ult.a += ang; else voltas.push({ s, a: ang });
  }
  const sinais: number[] = [];
  for (const v of voltas) if (v.a >= 40 && sinais[sinais.length - 1] !== v.s) sinais.push(v.s);
  const trocas = Math.max(0, sinais.length - 1);
  const descricao = sinais.length === 0 ? 'em faixa' : trocas === 0 ? 'em arco' : trocas === 1 ? 'serpentina em S' : 'serpentina em onda';
  const c = caixa(linha);
  const pts = linha.map((p) => ({ x: r5(p.x - c.x0), y: r5(p.y - c.y0) }));
  return { forma: 'faixa', w: r5(c.x1 - c.x0 + L), h: r5(c.y1 - c.y0 + L), linhas: [pts], largura: L, descricao };
}

/**
 * Várias peças desenhadas (traços abertos separados): uma mesa em faixa com uma linha do meio por
 * peça, como duas meias-luas encaixadas. Os contornos fechados não entram (são mesas inteiras).
 */
export function detetarPecas(tracos: Ponto[][]): Detecao | null {
  const linhas: Ponto[][] = [];
  for (const t of tracos) {
    if (t.length < 8) continue;
    const c0 = caixa(t);
    const diag = Math.hypot(c0.x1 - c0.x0, c0.y1 - c0.y0);
    if (dist(t[0], t[t.length - 1]) <= Math.max(60, diag * 0.3)) continue;
    let comp = 0;
    for (let i = 1; i < t.length; i++) comp += dist(t[i], t[i - 1]);
    if (comp >= 80) linhas.push(simplificar(alisar(t, 3), Math.max(6, diag * 0.025)));
  }
  if (!linhas.length) return null;
  if (linhas.length === 1) return detetar(tracos.find((t) => t.length >= 8) ?? []);
  const c = caixa(linhas.flat());
  const L = LARGURA_FAIXA;
  const norm = linhas.map((l) => l.map((p) => ({ x: r5(p.x - c.x0), y: r5(p.y - c.y0) })));
  return { forma: 'faixa', w: r5(c.x1 - c.x0 + L), h: r5(c.y1 - c.y0 + L), linhas: norm, largura: L, descricao: `em ${linhas.length} peças` };
}

/**
 * Reconhece a forma desenhada. `pts` em cm (como o traço foi feito na folha à escala).
 * Devolve null se o traço for demasiado pequeno ou curto.
 */
export function detetar(tracado: Ponto[]): Detecao | null {
  if (tracado.length < 8) return null;
  const c = caixa(tracado);
  // o fim longe do início: não é um contorno, é a linha do meio de uma faixa
  const aberto = dist(tracado[0], tracado[tracado.length - 1]) > Math.max(60, Math.hypot(c.x1 - c.x0, c.y1 - c.y0) * 0.3);
  if (aberto) return detetarFaixa(tracado);
  const w = c.x1 - c.x0;
  const h = c.y1 - c.y0;
  if (w < 40 || h < 40) return null;
  // traço relativo ao canto da caixa e fechado
  const pts = tracado.map((p) => ({ x: p.x - c.x0, y: p.y - c.y0 }));

  // elipse: os pontos ficam todos perto da elipse inscrita na caixa?
  const cx = w / 2;
  const cy = h / 2;
  const erro = pts.reduce((t, p) => t + Math.abs(Math.hypot((p.x - cx) / (w / 2), (p.y - cy) / (h / 2)) - 1), 0) / pts.length;
  const diag = Math.hypot(w, h);
  const simples = simplificarFechado(pts, diag * 0.045);
  // um retângulo também está "perto" da elipse nos lados: só é elipse se não tiver cantos claros
  const temCantos = simples.length >= 4 && simples.length <= 6 && Math.abs(area(simples)) > w * h * 0.85;
  if (erro < 0.09 && !temCantos) {
    const quaseRedonda = Math.abs(w - h) / Math.max(w, h) < 0.15;
    if (quaseRedonda) { const d = r5((w + h) / 2); return { forma: 'redonda', w: d, h: d, descricao: 'redonda' }; }
    return { forma: 'oval', w: r5(w), h: r5(h), descricao: 'oval' };
  }

  // retângulo: 4 cantos e a área quase igual à da caixa
  const direito = endireitar(simples);
  const sem = tirarColineares(direito, 3);
  const cx2 = caixa(sem);
  const areaCaixa = (cx2.x1 - cx2.x0) * (cx2.y1 - cx2.y0);
  if (sem.length === 4 || (Math.abs(area(sem)) > areaCaixa * 0.93 && sem.length <= 6)) {
    return { forma: 'retangulo', w: r5(w), h: r5(h), descricao: 'retangular' };
  }

  // curvas: muitos cantos a virar pouco (uma gota, um feijão); bicos onde vira de repente
  if (!ortogonal(sem)) {
    const fino = simplificarFechado(pts, diag * 0.02);
    const v = viragens(fino);
    const suaves = v.filter((a) => a < 50).length;
    if (fino.length >= 6 && suaves / fino.length >= 0.5) {
      // o contorno guardado é mais simples (sem o tremor); bico só onde vira mesmo de repente
      const grosso = simplificarFechado(pts, diag * 0.035);
      const vg = viragens(grosso);
      const cf = caixa(grosso);
      let curva = grosso.map((p) => ({ x: r5(p.x - cf.x0), y: r5(p.y - cf.y0) }));
      let bicos = vg.map((a, i) => (a > 75 ? i : -1)).filter((i) => i >= 0);
      if (area(curva) < 0) { curva = curva.reverse(); bicos = bicos.map((i) => curva.length - 1 - i).sort((a, b) => a - b); }
      const descricao = bicos.length === 1 ? 'em gota' : bicos.length === 0 ? 'curva' : `curva com ${bicos.length} bicos`;
      return { forma: 'livre', w: r5(w), h: r5(h), pontos: curva, curva: true, bicos, descricao };
    }
  }

  // polígono: no sentido dos ponteiros do relógio (com y para baixo), a começar em (0,0) da caixa
  let poli = sem.map((p) => ({ x: p.x - cx2.x0, y: p.y - cx2.y0 }));
  if (area(poli) < 0) poli = poli.reverse();
  return { forma: 'livre', w: r5(cx2.x1 - cx2.x0), h: r5(cx2.y1 - cx2.y0), pontos: poli, descricao: nomeDaForma(poli) };
}
