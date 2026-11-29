// Estado do mapa de mesas: a planta (com desfazer/refazer), a seleção, o modo de sentar e a vista.
import { create } from 'zustand';
import { tamanhoPara, tipoDe } from './catalogo';
import type { Elemento, Planta, Sala, TipoElemento } from './modelo';
import { lugaresDoDesenho, type ModeloMesa } from './mesaDesenhada';
import { novoUid, numeroDe, numeroMostrado, temPosicao } from './modelo';

export type Gravacao = 'gravado' | 'por-gravar' | 'a-gravar' | 'erro';
export type Painel = 'adicionar' | 'convidados' | 'elemento' | 'sala' | null;

export interface Vista {
  /** píxeis de ecrã por cm */
  escala: number;
  /** deslocamento (px) do canto (0,0) do salão no ecrã */
  tx: number;
  ty: number;
}

interface Estado {
  planta: Planta;
  passado: Planta[];
  futuro: Planta[];
  /** Alterações seguidas (arrastar) contam como uma só no desfazer. */
  ultimaChave: string | null;
  ultimaVez: number;
  selecao: string[];
  /** Convidados escolhidos para sentar: o próximo toque numa mesa senta-os. */
  aSentar: number[];
  gravacao: Gravacao;
  painel: Painel;
  vista: Vista;

  carregar: (p: Planta) => void;
  /** Aplica uma alteração à planta (com desfazer). `chave` junta alterações seguidas do mesmo tipo. */
  mudar: (f: (p: Planta) => Planta, chave?: string) => void;
  desfazer: () => void;
  refazer: () => void;
  selecionar: (ids: string[], juntar?: boolean) => void;
  setASentar: (ids: number[]) => void;
  setGravacao: (g: Gravacao) => void;
  setPainel: (p: Painel) => void;
  setVista: (v: Vista) => void;
}

const MAX_HISTORICO = 100;

export const useMapa = create<Estado>((set, get) => ({
  planta: { sala: { largura: 2000, comprimento: 3000 }, elementos: [] },
  passado: [],
  futuro: [],
  ultimaChave: null,
  ultimaVez: 0,
  selecao: [],
  aSentar: [],
  gravacao: 'gravado',
  painel: null,
  vista: { escala: 0.3, tx: 40, ty: 40 },

  carregar: (planta) => set({ planta, passado: [], futuro: [], selecao: [], gravacao: 'gravado', ultimaChave: null }),
  mudar: (f, chave) => {
    const { planta, passado, ultimaChave, ultimaVez } = get();
    const nova = f(planta);
    if (nova === planta) return;
    const agora = Date.now();
    const junta = !!chave && chave === ultimaChave && agora - ultimaVez < 1200;
    set({
      planta: nova,
      passado: junta ? passado : [...passado.slice(-MAX_HISTORICO + 1), planta],
      futuro: [],
      ultimaChave: chave ?? null,
      ultimaVez: agora,
      gravacao: 'por-gravar',
    });
  },
  desfazer: () => {
    const { passado, planta, futuro } = get();
    const anterior = passado[passado.length - 1];
    if (!anterior) return;
    set({ planta: anterior, passado: passado.slice(0, -1), futuro: [planta, ...futuro], ultimaChave: null, gravacao: 'por-gravar', selecao: get().selecao.filter((id) => anterior.elementos.some((e) => e.uid === id)) });
  },
  refazer: () => {
    const { passado, planta, futuro } = get();
    const seguinte = futuro[0];
    if (!seguinte) return;
    set({ planta: seguinte, passado: [...passado, planta], futuro: futuro.slice(1), ultimaChave: null, gravacao: 'por-gravar', selecao: get().selecao.filter((id) => seguinte.elementos.some((e) => e.uid === id)) });
  },
  selecionar: (ids, juntar) => {
    const atual = get().selecao;
    const selecao = juntar ? [...new Set([...atual.filter((id) => !ids.includes(id)), ...ids.filter((id) => !atual.includes(id))])] : ids;
    set({ selecao, painel: selecao.length ? 'elemento' : get().painel === 'elemento' ? null : get().painel });
  },
  setASentar: (aSentar) => set({ aSentar }),
  setGravacao: (gravacao) => set({ gravacao }),
  setPainel: (painel) => set({ painel }),
  setVista: (vista) => set({ vista }),
}));

// ─── Operações sobre a planta (funções puras) ────────────────────────────────

export const alterarElementos = (p: Planta, ids: string[], f: (e: Elemento) => Elemento): Planta => ({
  ...p,
  elementos: p.elementos.map((e) => (ids.includes(e.uid) ? f(e) : e)),
});

/** Próximo nome livre do tipo ("Mesa 13", "Bar 2"...). */
export function nomeNovo(p: Planta, type: TipoElemento): string {
  const t = tipoDe(type);
  const base = t.grupo === 'mesas' && type !== 'MESA_PRINCIPAL' ? 'Mesa' : t.nome;
  const usados = new Set(p.elementos.map((e) => e.name.toLowerCase()));
  if (base === 'Mesa') {
    const max = Math.max(0, ...p.elementos.filter((e) => /^mesa\s+\d+$/i.test(e.name)).map((e) => numeroDe(e.name) ?? 0));
    let n = max + 1;
    while (usados.has(`mesa ${n}`)) n++;
    return `Mesa ${n}`;
  }
  if (!usados.has(base.toLowerCase())) return base;
  let n = 2;
  while (usados.has(`${base} ${n}`.toLowerCase())) n++;
  return `${base} ${n}`;
}

/** Próximo número de mesa livre. */
export const numeroNovo = (p: Planta) => Math.max(0, ...p.elementos.map((e) => numeroMostrado(e) ?? 0)) + 1;

const numerada = (type: TipoElemento) => tipoDe(type).grupo === 'mesas' && type !== 'MESA_PRINCIPAL';

/** Elemento novo do tipo, centrado em (cx, cy). */
export function elementoNovo(p: Planta, type: TipoElemento, cx: number, cy: number): Elemento {
  const t = tipoDe(type);
  const tam = t.tamanhoPorLugares ? tamanhoPara(type, t.lugares) : { w: t.w, h: t.h };
  const numero = numerada(type) ? numeroNovo(p) : null;
  return {
    uid: novoUid(), type, name: numero !== null ? `Mesa ${numero}` : nomeNovo(p, type), numero,
    x: Math.round((cx - tam.w / 2) / 5) * 5, y: Math.round((cy - tam.h / 2) / 5) * 5,
    w: tam.w, h: tam.h, chairs: t.lugares, rotation: 0,
  };
}

/** Mesa nova a partir de um modelo desenhado, centrada em (cx, cy). */
export function elementoDeModelo(p: Planta, m: ModeloMesa, cx: number, cy: number): Elemento {
  const numero = numeroNovo(p);
  return {
    uid: novoUid(), type: 'MESA_PERSONALIZADA', name: `Mesa ${numero}`, numero, desenho: { ...m.desenho, lados: { ...m.desenho.lados } },
    x: Math.round((cx - m.w / 2) / 5) * 5, y: Math.round((cy - m.h / 2) / 5) * 5, w: m.w, h: m.h, chairs: lugaresDoDesenho(m.desenho, m.w, m.h), rotation: 0,
  };
}

/** Guarda (ou substitui) um modelo de mesa no evento. */
export const guardarModelo = (p: Planta, m: ModeloMesa): Planta => ({
  ...p, modelos: [...(p.modelos ?? []).filter((x) => x.id !== m.id), m],
});

export const apagarModelo = (p: Planta, id: string): Planta => ({ ...p, modelos: (p.modelos ?? []).filter((x) => x.id !== id) });

export const adicionar = (p: Planta, e: Elemento): Planta => ({ ...p, elementos: [...p.elementos, e] });

export const apagar = (p: Planta, ids: string[]): Planta => ({ ...p, elementos: p.elementos.filter((e) => !ids.includes(e.uid)) });

/** Duplica ao lado (mesas novas ganham o número seguinte; os convidados não vêm atrás). */
export function duplicar(p: Planta, ids: string[]): { planta: Planta; novos: string[] } {
  let planta = p;
  const novos: string[] = [];
  for (const id of ids) {
    const e = planta.elementos.find((x) => x.uid === id);
    if (!e || !temPosicao(e)) continue;
    const numero = numerada(e.type) ? numeroNovo(planta) : e.numero ?? null;
    const nome = numerada(e.type) ? `Mesa ${numero}` : e.type === 'MONOGRAMA' || e.type === 'TEXTO' || e.type === 'PLANTA' ? e.name : nomeNovo(planta, e.type);
    const copia: Elemento = { ...e, uid: novoUid(), name: nome, numero, x: e.x + e.w + 60, y: e.y };
    planta = adicionar(planta, copia);
    novos.push(copia.uid);
  }
  return { planta, novos };
}

export const mudarSala = (p: Planta, sala: Sala): Planta => ({ ...p, sala });
