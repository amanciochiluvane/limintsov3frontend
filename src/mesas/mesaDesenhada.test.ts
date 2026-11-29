// Mesas desenhadas no editor: uma cadeira por lugar, por fora da mesa, sem se sobreporem.
import { describe, expect, it } from 'vitest';
import { cadeirasDoDesenho, DESENHO_INICIAL, desenhoDe, ladosDoDesenho, linhaDaFaixa, lugaresDoDesenho, poligono, soPorFora, linhasFeitas, trocosDaFaixa, tamanhoDoDesenho, type DesenhoMesa } from './mesaDesenhada';

/** Ponto dentro do polígono (raio). */
const dentro = (pts: { x: number; y: number }[], x: number, y: number) => {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i]; const b = pts[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) d = !d;
  }
  return d;
};

const casos: DesenhoMesa[] = [
  { ...DESENHO_INICIAL, forma: 'retangulo', lados: { cima: 5, baixo: 5, esquerda: 2, direita: 2 } },
  { ...DESENHO_INICIAL, forma: 'redonda', volta: 10 },
  { ...DESENHO_INICIAL, forma: 'oval', volta: 14 },
  { ...DESENHO_INICIAL, forma: 'u', lados: { cima: 8, baixo: 4, esquerda: 5, direita: 5 }, braco: 100 },
  { ...DESENHO_INICIAL, forma: 't', lados: { cima: 8, baixo: 4, esquerda: 4, direita: 4 }, braco: 100 },
];

describe('mesas desenhadas', () => {
  for (const d of casos) {
    it(`${d.forma}: uma cadeira por lugar, fora da mesa e afastadas`, () => {
      const { w, h } = tamanhoDoDesenho(d);
      const cs = cadeirasDoDesenho(w, h, d);
      expect(cs).toHaveLength(lugaresDoDesenho(d));
      const contorno = poligono(w, h, d);
      for (const c of cs) expect(dentro(contorno, c.x, c.y), `${d.forma} cadeira em ${Math.round(c.x)},${Math.round(c.y)}`).toBe(false);
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) expect(Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y)).toBeGreaterThan(30);
    });
  }

  it('forma livre (desenhada à mão): cadeiras por fora de cada lado, também dentro do U', () => {
    const u = [{ x: 0, y: 0 }, { x: 480, y: 0 }, { x: 480, y: 300 }, { x: 380, y: 300 }, { x: 380, y: 100 }, { x: 100, y: 100 }, { x: 100, y: 300 }, { x: 0, y: 300 }];
    const d: DesenhoMesa = { ...DESENHO_INICIAL, forma: 'livre', pontos: u, espaco: 60, semLugares: [] };
    const cs = cadeirasDoDesenho(480, 300, d);
    expect(cs.length).toBeGreaterThan(15);
    for (const c of cs) expect(dentro(u, c.x, c.y)).toBe(false);
    expect(cs.some((c) => c.y > 100 && c.y < 300 && c.x > 100 && c.x < 380)).toBe(true); // por dentro do U
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) expect(Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y)).toBeGreaterThan(40);
    // sem lugares no lado de cima (índice 0)
    const semCima = cadeirasDoDesenho(480, 300, { ...d, semLugares: [0] });
    expect(semCima.some((c) => c.y < 0)).toBe(false);
    expect(lugaresDoDesenho(d, 480, 300)).toBe(cs.length);
    // a forma estica com as medidas: o dobro da largura, mais lugares
    expect(cadeirasDoDesenho(960, 300, d).length).toBeGreaterThan(cs.length);
  });

  it('faixa (serpentina): cadeiras dos dois lados, fora do tampo; um lado tira-se', () => {
    const linha = Array.from({ length: 25 }, (_, i) => ({ x: i * 25, y: Math.round(Math.sin((i / 24) * Math.PI * 2) * 100) }));
    const d: DesenhoMesa = { ...DESENHO_INICIAL, forma: 'faixa', linha, largura: 75 };
    const t = tamanhoDoDesenho(d);
    expect(t).toEqual({ w: 675, h: 275 });
    const cs = cadeirasDoDesenho(t.w, t.h, d);
    expect(cs.length).toBeGreaterThan(14);
    expect(cs.length).toBeLessThan(26);
    const meio = linhaDaFaixa(t.w, t.h, d);
    for (const c of cs) expect(Math.min(...meio.map((p) => Math.hypot(p.x - c.x, p.y - c.y)))).toBeGreaterThan(37 + 20);
    const umLado = cadeirasDoDesenho(t.w, t.h, { ...d, semLugares: [1] }).length;
    expect(umLado).toBeGreaterThan(5);
    expect(umLado).toBeLessThan(cs.length);
    expect(lugaresDoDesenho(d)).toBe(cs.length);
  });

  it('faixa em S (duas meias voltas): dois troços; tirar o lado de dentro de cada volta deixa só os de fora', () => {
    const a = Array.from({ length: 13 }, (_, i) => { const t = Math.PI - (i / 12) * Math.PI; return { x: Math.round(80 + Math.cos(t) * 80), y: Math.round(80 + Math.sin(t) * 80) }; });
    const b = Array.from({ length: 13 }, (_, i) => { const t = Math.PI + (i / 12) * Math.PI; return { x: Math.round(240 + Math.cos(t) * 80), y: Math.round(80 + Math.sin(t) * 80) }; });
    const d: DesenhoMesa = { ...DESENHO_INICIAL, forma: 'faixa', linha: [...a, ...b.slice(1)], largura: 60 };
    const t = tamanhoDoDesenho(d);
    const meio = linhaDaFaixa(t.w, t.h, d);
    const troco = trocosDaFaixa(meio);
    expect(Math.max(...troco)).toBe(1);
    const lados = ladosDoDesenho(t.w, t.h, d).map((l) => l.i);
    expect(new Set(lados)).toEqual(new Set([0, 1, 2, 3]));
    const todas = cadeirasDoDesenho(t.w, t.h, d);
    // de que lado ficam os de fora: o que dá mais cadeiras em cada volta
    const com = (sem: number[]) => cadeirasDoDesenho(t.w, t.h, { ...d, semLugares: sem }).length;
    const fora = Math.max(com([1, 2]), com([0, 3]));
    expect(fora).toBeGreaterThanOrEqual(6);
    expect(fora).toBeLessThan(todas.length);
    expect(Math.min(com([1, 2]), com([0, 3]))).toBeLessThan(fora);
    // pontas direitas: o contorno acaba a direito (sem a meia volta das pontas)
    expect(poligono(t.w, t.h, { ...d, pontas: 'direitas' }).length).toBeLessThan(poligono(t.w, t.h, d).length);
  });

  it('meia-lua e S feitos: só por fora tira o lado de dentro de cada volta', () => {
    for (const [tipo, trocos] of [['arco', 1], ['s', 2], ['duas', 2]] as const) {
      const d: DesenhoMesa = { ...DESENHO_INICIAL, forma: 'faixa', linhas: linhasFeitas(tipo), largura: 60, pontas: 'direitas' };
      const t = tamanhoDoDesenho(d);
      const sem = soPorFora(d, t.w, t.h);
      expect(sem).toHaveLength(trocos);
      const fora = cadeirasDoDesenho(t.w, t.h, { ...d, semLugares: sem }).length;
      const todas = cadeirasDoDesenho(t.w, t.h, d).length;
      expect(fora).toBeGreaterThan(todas / 2);
      expect(fora).toBeLessThan(todas);
    }
  });

  it('forma livre com curvas: contorno suave e cadeiras à volta, sem se sobreporem', () => {
    const d: DesenhoMesa = { ...DESENHO_INICIAL, forma: 'livre', curva: true, bicos: [0], pontos: [{ x: 80, y: 0 }, { x: 150, y: 110 }, { x: 140, y: 190 }, { x: 80, y: 230 }, { x: 20, y: 190 }, { x: 10, y: 110 }] };
    expect(poligono(160, 230, d).length).toBeGreaterThan(30);
    const cs = cadeirasDoDesenho(160, 230, d);
    expect(cs.length).toBeGreaterThanOrEqual(8);
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) expect(Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y)).toBeGreaterThan(40);
  });

  it('redesenhar uma mesa do catálogo mantém os lugares de cada lado', () => {
    const cadeiras = [{ x: 0, y: -35, a: 180 }, { x: 0, y: -35, a: 180 }, { x: 0, y: 135, a: 0 }, { x: -35, y: 50, a: 90 }];
    expect(desenhoDe({ type: 'MESA_RETANGULAR', w: 240, h: 100, chairs: 4 }, cadeiras).lados).toEqual({ cima: 2, baixo: 1, esquerda: 1, direita: 0 });
    expect(desenhoDe({ type: 'MESA_CIRCULAR', w: 180, h: 180, chairs: 10 }).volta).toBe(10);
  });
});
