// Reconhecer a forma de uma mesa desenhada à mão.
import { describe, expect, it } from 'vitest';
import { detetar, type Ponto } from './detetar';

/** Pequeno tremor de mão (determinístico). */
const tremer = (pts: Ponto[], a = 6) => pts.map((p, i) => ({ x: p.x + Math.sin(i * 1.7) * a, y: p.y + Math.cos(i * 2.3) * a }));

/** Percorre um polígono com pontos de 5 em 5 cm (como um traço). */
function tracar(cantos: Ponto[]): Ponto[] {
  const out: Ponto[] = [];
  for (let i = 0; i < cantos.length; i++) {
    const a = cantos[i]; const b = cantos[(i + 1) % cantos.length];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 5));
    for (let k = 0; k < n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

const elipse = (cx: number, cy: number, rx: number, ry: number) => Array.from({ length: 120 }, (_, i) => { const t = (i / 120) * Math.PI * 2; return { x: cx + Math.cos(t) * rx, y: cy + Math.sin(t) * ry }; });

describe('reconhecer a forma desenhada', () => {
  it('círculo tremido → redonda', () => {
    const d = detetar(tremer(elipse(300, 300, 90, 92)));
    expect(d?.forma).toBe('redonda');
    expect(d?.w).toBeGreaterThan(170);
    expect(d?.w).toBeLessThan(200);
  });

  it('elipse comprida → oval', () => {
    expect(detetar(tremer(elipse(400, 300, 160, 70)))?.forma).toBe('oval');
  });

  it('retângulo tremido → retangular, com as medidas', () => {
    const d = detetar(tremer(tracar([{ x: 100, y: 100 }, { x: 340, y: 100 }, { x: 340, y: 200 }, { x: 100, y: 200 }])));
    expect(d?.forma).toBe('retangulo');
    expect(Math.abs((d?.w ?? 0) - 240)).toBeLessThan(20);
    expect(Math.abs((d?.h ?? 0) - 100)).toBeLessThan(20);
  });

  it('U tremido → polígono de 8 cantos endireitado, "em U"', () => {
    const u = [{ x: 0, y: 0 }, { x: 480, y: 0 }, { x: 480, y: 300 }, { x: 380, y: 300 }, { x: 380, y: 100 }, { x: 100, y: 100 }, { x: 100, y: 300 }, { x: 0, y: 300 }];
    const d = detetar(tremer(tracar(u), 5));
    expect(d?.forma).toBe('livre');
    if (d?.forma !== 'livre') return;
    expect(d.pontos).toHaveLength(8);
    expect(d.descricao).toBe('em U');
    // lados retos: cada lado é horizontal ou vertical
    d.pontos.forEach((a, i) => { const b = d.pontos[(i + 1) % 8]; expect(a.x === b.x || a.y === b.y).toBe(true); });
  });

  it('L → "em L"', () => {
    const l = [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 300 }, { x: 400, y: 300 }, { x: 400, y: 400 }, { x: 0, y: 400 }];
    const d = detetar(tremer(tracar(l), 4));
    expect(d?.descricao).toBe('em L');
  });

  it('gota → curva com um bico só na ponta', () => {
    // da ponta (300,170) às tangentes do círculo, e a volta de baixo
    const arco = Array.from({ length: 49 }, (_, i) => { const a = ((-30 + i * 5) * Math.PI) / 180; return { x: 300 + Math.cos(a) * 80, y: 330 + Math.sin(a) * 80 }; });
    const pts = tracar([{ x: 300, y: 170 }, ...arco.filter((_, i) => i % 4 === 0)]);
    const d = detetar(tremer(pts, 3));
    expect(d?.forma).toBe('livre');
    if (d?.forma !== 'livre') return;
    expect(d.curva).toBe(true);
    expect(d.descricao).toBe('em gota');
    expect(d.bicos).toHaveLength(1);
    expect(d.pontos[d.bicos![0]].y).toBeLessThan(15); // o bico é a ponta de cima
  });

  const onda = (periodos: number, amp = 80) => Array.from({ length: 120 }, (_, i) => ({ x: 100 + (i / 119) * 500, y: 300 + Math.sin((i / 119) * periodos * Math.PI * 2) * amp }));

  it('traço aberto em S → faixa "serpentina em S", com a largura do tampo', () => {
    const d = detetar(tremer(onda(1), 3));
    expect(d?.forma).toBe('faixa');
    if (d?.forma !== 'faixa') return;
    expect(d.descricao).toBe('serpentina em S');
    expect(d.w).toBeGreaterThan(560);
    expect(d.h).toBeGreaterThan(200);
  });

  it('traço aberto em onda e em arco', () => {
    expect(detetar(tremer(onda(1.5), 3))?.descricao).toBe('serpentina em onda');
    expect(detetar(tremer(onda(0.5), 3))?.descricao).toBe('em arco');
  });

  it('traço aberto direito → mesa retangular', () => {
    const d = detetar(tremer(onda(1, 0), 2));
    expect(d?.forma).toBe('retangulo');
    expect(d?.h).toBe(80);
  });

  it('traço demasiado pequeno → nada', () => {
    expect(detetar(elipse(10, 10, 5, 5))).toBeNull();
  });
});
