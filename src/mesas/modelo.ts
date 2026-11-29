// Mapa de mesas: dados da planta e dos convidados, em centímetros.
//
// O salão é um retângulo com o canto de cima à esquerda em (0, 0). Cada elemento tem x, y (canto
// de cima à esquerda antes de rodar), w, h e a rotação à volta do centro, como no servidor.
// Um elemento sem posição (x = null) está "por arrumar" (ex.: criado pela importação de convidados).

import type { DesenhoMesa, ModeloMesa } from './mesaDesenhada';

export type TipoElemento =
  | 'MESA_PERSONALIZADA' | 'MESA_CIRCULAR' | 'MESA_OVAL' | 'MESA_QUADRADA' | 'MESA_RETANGULAR' | 'MESA_BANQUETE' | 'MESA_PRINCIPAL' | 'MESA_MEIA_LUA' | 'MESA_SERPENTINA'
  | 'PISTA_DANCA' | 'MESA_SOM' | 'PALCO' | 'BAR' | 'MESA_BUFFET' | 'BOLO' | 'MESA_PRESENTES' | 'FOTOS' | 'LOUNGE'
  | 'ENTRADA' | 'WC' | 'COLUNA' | 'ZONA'
  | 'PLANTA' | 'ARCO' | 'MONOGRAMA' | 'TEXTO';

/** Estilo do desenho do salão (ver temas.ts). */
export type Estilo = 'dourado' | 'arquiteto' | 'salvia' | 'rosa' | 'noite';

export interface Elemento {
  uid: string;
  type: TipoElemento;
  name: string;
  /** Número da mesa (as mesas podem ter número e nome: "3 · Positano"). */
  numero?: number | null;
  /** Desenho de uma mesa feita no editor de mesas (tipo MESA_PERSONALIZADA). */
  desenho?: DesenhoMesa | null;
  x: number | null;
  y: number | null;
  w: number;
  h: number;
  /** Lugares (só nas mesas). */
  chairs: number;
  rotation: number;
}

export interface Sala {
  largura: number;
  comprimento: number;
  estilo?: Estilo;
}

export interface Planta {
  sala: Sala;
  elementos: Elemento[];
  /** Modelos de mesa desenhados neste evento. */
  modelos?: ModeloMesa[];
}

/** O que o mapa precisa de cada convidado (vem da lista de convidados do evento). */
export interface Convidado {
  id: number;
  nome: string;
  status: string | null;
  validade: number | null;
  numero_confirmado: number | null;
  mesa_id: number | null;
  mesa_name: string | null;
  restricao_alimentar?: boolean | null;
  alimentos?: string | null;
}

export type Posicionado = Elemento & { x: number; y: number };
export const temPosicao = (e: Elemento): e is Posicionado => e.x !== null && e.y !== null;

export const recusou = (c: Convidado) => c.status === 'Rejeitado';
export const confirmou = (c: Convidado) => c.status === 'Confirmado';

/**
 * Lugares que um convite ocupa: quem confirmou ocupa as pessoas que confirmou; quem ainda não
 * respondeu ocupa as que o convite permite; quem recusou não ocupa nenhum.
 */
export function lugaresDe(c: Convidado): number {
  if (recusou(c)) return 0;
  if (confirmou(c) && c.numero_confirmado) return c.numero_confirmado;
  return Math.max(1, c.validade ?? 1);
}

export const novoUid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
      const r = (Math.random() * 16) | 0;
      return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });

/** Centro de um elemento posicionado. */
export const centroDe = (e: Posicionado) => ({ x: e.x + e.w / 2, y: e.y + e.h / 2 });

/** Caixa (alinhada aos eixos) que contém o elemento já rodado. */
export function caixaDe(e: Posicionado) {
  const c = centroDe(e);
  const a = (e.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(a));
  const sin = Math.abs(Math.sin(a));
  const w = e.w * cos + e.h * sin;
  const h = e.w * sin + e.h * cos;
  return { x: c.x - w / 2, y: c.y - h / 2, w, h };
}

/** O ponto (em cm) está dentro do elemento (tendo em conta a rotação)? */
export function contem(e: Posicionado, px: number, py: number, folga = 0): boolean {
  const c = centroDe(e);
  const a = (-e.rotation * Math.PI) / 180;
  const dx = px - c.x;
  const dy = py - c.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a);
  const ly = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(lx) <= e.w / 2 + folga && Math.abs(ly) <= e.h / 2 + folga;
}

/** "Mesa 12" → 12 (para ordenar e numerar). */
export const numeroDe = (nome: string): number | null => {
  const m = nome.match(/(\d+)\s*$/);
  return m ? Number(m[1]) : null;
};

/** Ordena por número quando o nome o tem ("Mesa 2" antes de "Mesa 10"), senão alfabeticamente. */
export const porNome = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, 'pt', { numeric: true, sensitivity: 'base' });

/** Quem está numa cadeira: o nome curto ("Bruno L.") à volta da mesa e as iniciais na cadeira. */
export interface Lugar {
  nome: string;
  iniciais: string;
  /** Acompanhante de um convite (mostra "+1"). */
  acompanhante: boolean;
}

/** "Maria José Santos" → "MS". */
export function iniciaisDe(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '';
  const primeira = partes[0].charAt(0);
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : '';
  return (primeira + ultima).toUpperCase();
}

/** "Maria José Santos" → "Maria S." (cabe à volta de uma cadeira). */
export function nomeCurto(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length <= 1) return partes[0] ?? '';
  return `${partes[0]} ${partes[partes.length - 1].charAt(0).toUpperCase()}.`;
}

/** Título da mesa no desenho: o nome; "Mesa 3" quando o nome é só o número. */
export function tituloMesa(e: Pick<Elemento, 'name' | 'numero'>): string {
  if (!nomeEhNumero(e) && e.name.trim()) return e.name.trim();
  const n = numeroMostrado(e);
  return n !== null ? `Mesa ${n}` : e.name;
}

/** O nome é só o número ("12", "Mesa 12")? Então o desenho mostra só o número. */
export const nomeEhNumero = (e: Pick<Elemento, 'name' | 'numero'>) => /^\s*(mesa\s*)?\d+\s*$/i.test(e.name);

/** Número a mostrar na mesa: o número, ou o que está no nome ("Mesa 12" → 12). */
export const numeroMostrado = (e: Pick<Elemento, 'name' | 'numero'>): number | null => e.numero ?? (nomeEhNumero(e) ? numeroDe(e.name) : null);

/** "3 · Positano", "Mesa 12", "Bar". */
export function rotuloMesa(e: Pick<Elemento, 'name' | 'numero'>): string {
  if (e.numero !== null && e.numero !== undefined && !nomeEhNumero(e)) return `${e.numero} · ${e.name}`;
  return e.name;
}

/** Metros com vírgula ("12,5 m"). */
export const metros = (cm: number) => `${(Math.round(cm / 10) / 10).toLocaleString('pt-PT')} m`;
