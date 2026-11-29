// Mapa de mesas: medidas, cadeiras, lugares de cada convite e disposição automática.
import { describe, expect, it } from 'vitest';
import { cadeirasDe, tamanhoPara } from './catalogo';
import { arrumarPorArrumar, disporSala, ocupacaoDe } from './disposicao';
import { duplicar, elementoNovo, nomeNovo } from './estado';
import type { Convidado, Elemento, Planta, Posicionado } from './modelo';
import { caixaDe, contem, iniciaisDe, lugaresDe, nomeCurto, numeroMostrado, rotuloMesa, temPosicao, tituloMesa } from './modelo';

const conv = (p: Partial<Convidado>): Convidado => ({ id: 1, nome: 'A', status: 'Pendente', validade: 2, numero_confirmado: null, mesa_id: null, mesa_name: null, ...p });
const sobrepoem = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

describe('lugares de cada convite', () => {
  it('por responder ocupa o que o convite permite; confirmado ocupa o que confirmou; recusado nenhum', () => {
    expect(lugaresDe(conv({ validade: 3 }))).toBe(3);
    expect(lugaresDe(conv({ status: 'Confirmado', validade: 3, numero_confirmado: 2 }))).toBe(2);
    expect(lugaresDe(conv({ status: 'Rejeitado', validade: 3 }))).toBe(0);
    expect(lugaresDe(conv({ validade: null }))).toBe(1);
  });
});

describe('mesas', () => {
  it('o tamanho acompanha os lugares (medidas reais)', () => {
    expect(tamanhoPara('MESA_CIRCULAR', 10).w).toBeGreaterThanOrEqual(180);
    expect(tamanhoPara('MESA_CIRCULAR', 10).w).toBeLessThanOrEqual(200);
    expect(tamanhoPara('MESA_CIRCULAR', 12).w).toBeGreaterThan(tamanhoPara('MESA_CIRCULAR', 8).w);
    expect(tamanhoPara('MESA_PRINCIPAL', 8)).toEqual({ w: 480, h: 90 });
  });

  it('uma cadeira por lugar, fora da mesa e sem se sobreporem', () => {
    for (const type of ['MESA_CIRCULAR', 'MESA_RETANGULAR', 'MESA_QUADRADA', 'MESA_BANQUETE', 'MESA_PRINCIPAL', 'MESA_MEIA_LUA'] as const) {
      const n = type === 'MESA_BANQUETE' ? 20 : 8;
      const t = tamanhoPara(type, n);
      const cs = cadeirasDe({ type, ...t, chairs: n });
      expect(cs).toHaveLength(n);
      for (let i = 0; i < cs.length; i++) {
        for (let j = i + 1; j < cs.length; j++) expect(Math.hypot(cs[i].x - cs[j].x, cs[i].y - cs[j].y), `${type} ${i}-${j}`).toBeGreaterThan(30);
      }
    }
    // mesa de honra: todos do mesmo lado (virados para a sala)
    const honra = cadeirasDe({ type: 'MESA_PRINCIPAL', w: 480, h: 90, chairs: 8 });
    expect(new Set(honra.map((c) => Math.round(c.y))).size).toBe(1);
  });

  it('as cadeiras olham para a mesa (o encosto fica para fora)', () => {
    for (const type of ['MESA_CIRCULAR', 'MESA_OVAL', 'MESA_RETANGULAR', 'MESA_MEIA_LUA'] as const) {
      const t = tamanhoPara(type, 10);
      for (const c of cadeirasDe({ type, ...t, chairs: 10 })) {
        // a mesa fica para −y local da cadeira: rodado pela cadeira, esse vetor aponta para o centro
        const r = (c.a * Math.PI) / 180;
        const frente = { x: Math.sin(r), y: -Math.cos(r) };
        const centro = { x: t.w / 2 - c.x, y: (type === 'MESA_MEIA_LUA' ? 0 : t.h / 2) - c.y };
        expect(frente.x * centro.x + frente.y * centro.y, `${type}`).toBeGreaterThan(0);
      }
    }
  });

  it('número e nome das mesas', () => {
    expect(numeroMostrado({ name: 'Mesa 12', numero: null })).toBe(12);
    expect(numeroMostrado({ name: '7', numero: null })).toBe(7);
    expect(numeroMostrado({ name: 'Paris', numero: null })).toBeNull();
    expect(rotuloMesa({ name: 'Positano', numero: 3 })).toBe('3 · Positano');
    expect(rotuloMesa({ name: 'Mesa 3', numero: 3 })).toBe('Mesa 3');
    // no desenho, o nome é o título; sem nome, "Mesa 3"
    expect(tituloMesa({ name: 'Positano', numero: 3 })).toBe('Positano');
    expect(tituloMesa({ name: '12', numero: 12 })).toBe('Mesa 12');
    expect(tituloMesa({ name: 'Mesa 4', numero: null })).toBe('Mesa 4');
  });

  it('iniciais e nome curto de quem está sentado', () => {
    expect(iniciaisDe('Maria José Santos')).toBe('MS');
    expect(iniciaisDe('ana')).toBe('A');
    expect(nomeCurto('Maria José Santos')).toBe('Maria S.');
    expect(nomeCurto('Rui')).toBe('Rui');
  });

  it('elemento rodado: caixa e toque têm em conta a rotação', () => {
    const e: Posicionado = { uid: 'a', type: 'MESA_RETANGULAR', name: 'M', x: 0, y: 0, w: 200, h: 100, chairs: 8, rotation: 90 };
    const c = caixaDe(e);
    expect(Math.round(c.w)).toBe(100);
    expect(Math.round(c.h)).toBe(200);
    expect(contem(e, 100, -40)).toBe(true); // por cima do centro, dentro depois de rodar
    expect(contem(e, 10, 50)).toBe(false);
  });
});

describe('nomes e duplicar', () => {
  const planta: Planta = { sala: { largura: 2000, comprimento: 2000 }, elementos: [] };
  it('mesas novas ganham o número seguinte; espaços o nome do tipo', () => {
    const p1: Planta = { ...planta, elementos: [elementoNovo(planta, 'MESA_CIRCULAR', 500, 500)] };
    expect(p1.elementos[0].name).toBe('Mesa 1');
    expect(p1.elementos[0].numero).toBe(1);
    expect(elementoNovo(p1, 'BAR', 0, 0).numero).toBeNull();
    expect(nomeNovo(p1, 'MESA_CIRCULAR')).toBe('Mesa 2');
    expect(nomeNovo(p1, 'BAR')).toBe('Bar');
    const r = duplicar(p1, [p1.elementos[0].uid]);
    expect(r.planta.elementos.map((e) => e.name)).toEqual(['Mesa 1', 'Mesa 2']);
    expect(r.planta.elementos[1].uid).not.toBe(p1.elementos[0].uid);
  });
});

describe('disposição automática', () => {
  const sala = { largura: 2000, comprimento: 3000 };
  const opcoes = { pessoas: 120, tipoMesa: 'MESA_CIRCULAR' as const, lugaresPorMesa: 10, honra: true, lugaresHonra: 8, pista: true, dj: true, xadrez: true };

  it('cria as mesas precisas, dentro do salão e sem se sobreporem (com cadeiras)', () => {
    const r = disporSala(sala, [], opcoes);
    expect(r.mesas).toBe(12);
    expect(r.semEspaco).toBe(0);
    const pos = r.elementos.filter(temPosicao);
    for (const e of pos) {
      const c = caixaDe(e);
      expect(c.x).toBeGreaterThanOrEqual(0);
      expect(c.y).toBeGreaterThanOrEqual(0);
      expect(c.x + c.w).toBeLessThanOrEqual(sala.largura);
      expect(c.y + c.h).toBeLessThanOrEqual(sala.comprimento);
    }
    const mesas = pos.filter((e) => e.type === 'MESA_CIRCULAR');
    for (let i = 0; i < mesas.length; i++) for (let j = i + 1; j < mesas.length; j++) expect(sobrepoem(ocupacaoDe(mesas[i]), ocupacaoDe(mesas[j]))).toBe(false);
    // as mesas não ficam por cima da pista
    const pista = pos.find((e) => e.type === 'PISTA_DANCA')!;
    for (const m of mesas) expect(sobrepoem(ocupacaoDe(m), ocupacaoDe(pista))).toBe(false);
    expect(new Set(r.elementos.map((e) => e.name)).size).toBe(r.elementos.length);
  });

  it('reaproveita as mesas que já existem (os convidados continuam sentados nelas)', () => {
    const existentes: Elemento[] = [3, 1, 2].map((n) => ({ uid: `u${n}`, type: 'MESA_CIRCULAR', name: `Mesa ${n}`, x: null, y: null, w: 180, h: 180, chairs: 10, rotation: 0 }));
    const bar: Elemento = { uid: 'bar', type: 'BAR', name: 'Bar', x: 100, y: 2800, w: 300, h: 80, chairs: 0, rotation: 0 };
    const r = disporSala(sala, [...existentes, bar], { ...opcoes, pessoas: 50 });
    const uids = r.elementos.map((e) => e.uid);
    expect(uids).toEqual(expect.arrayContaining(['u1', 'u2', 'u3', 'bar']));
    expect(r.elementos.find((e) => e.uid === 'bar')).toEqual(bar); // o bar fica onde estava
    expect(r.elementos.filter((e) => e.type === 'MESA_CIRCULAR')).toHaveLength(5);
    expect(r.elementos.filter((e) => e.type === 'MESA_CIRCULAR').map((e) => e.name).sort()).toEqual(['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4', 'Mesa 5']);
  });

  it('salão pequeno demais: avisa quantas mesas não couberam', () => {
    const r = disporSala({ largura: 800, comprimento: 800 }, [], opcoes);
    expect(r.semEspaco).toBeGreaterThan(0);
    expect(r.capacidade).toBe(r.mesas - r.semEspaco);
  });

  it('arrumar só as mesas por arrumar, sem mexer nas outras', () => {
    const fixa: Elemento = { uid: 'f', type: 'MESA_CIRCULAR', name: 'Mesa 1', x: 400, y: 400, w: 180, h: 180, chairs: 10, rotation: 0 };
    const soltas: Elemento[] = [2, 3].map((n) => ({ uid: `s${n}`, type: 'MESA_CIRCULAR', name: `Mesa ${n}`, x: null, y: null, w: 180, h: 180, chairs: 10, rotation: 0 }));
    const r = arrumarPorArrumar(sala, [fixa, ...soltas]);
    expect(r[0]).toEqual(fixa);
    expect(r.every(temPosicao)).toBe(true);
    const pos = r.filter(temPosicao);
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) expect(sobrepoem(ocupacaoDe(pos[i]), ocupacaoDe(pos[j]))).toBe(false);
  });
});
