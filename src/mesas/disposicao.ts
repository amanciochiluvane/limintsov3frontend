// Disposição automática: mesa de honra ao fundo, pista à frente dela com o DJ ao lado e as mesas
// dos convidados à volta, em filas ou em xadrez, com corredores para o serviço passar.
// As mesas que já existem são reaproveitadas (pela ordem do número), para os convidados sentados
// não perderem o lugar; as que faltam são criadas.
import { eMesa, FOLGA_CADEIRAS, tamanhoPara, tipoDe } from './catalogo';
import type { Elemento, Posicionado, Sala, TipoElemento } from './modelo';
import { caixaDe, novoUid, numeroMostrado, porNome, temPosicao } from './modelo';

interface Retangulo { x: number; y: number; w: number; h: number }

const sobrepoe = (a: Retangulo, b: Retangulo, folga = 0) =>
  a.x < b.x + b.w + folga && a.x + a.w + folga > b.x && a.y < b.y + b.h + folga && a.y + a.h + folga > b.y;

/**
 * Corredor entre as costas das cadeiras de mesas vizinhas. Com as cadeiras (~58 cm de cada lado)
 * dá ~1,65 m entre bordos de mesas, a medida habitual para o serviço passar com as pessoas sentadas.
 */
export const CORREDOR = 50;
/** Distância mínima às paredes. */
const MARGEM = 80;

/**
 * Lugares livres para mesas de `w` × `h`, por ordem de proximidade a `foco` (as mesas mais perto
 * da pista/honra ficam com os números mais baixos).
 */
export function lugaresLivres(sala: Sala, ocupado: Retangulo[], w: number, h: number, opcoes: { xadrez?: boolean; foco?: { x: number; y: number } } = {}) {
  const ext = FOLGA_CADEIRAS;
  const passoX = w + ext * 2 + CORREDOR;
  const passoY = h + ext * 2 + CORREDOR;
  const out: { x: number; y: number; d: number }[] = [];
  // grelha centrada na sala (o que sobra reparte-se pelos dois lados)
  const colunas = Math.max(1, Math.floor((sala.largura - MARGEM * 2 - ext * 2 - w) / passoX) + 1);
  const x0 = Math.max(MARGEM + ext, (sala.largura - ((colunas - 1) * passoX + w)) / 2);
  const y0 = MARGEM + ext;
  for (let linha = 0, y = y0; y + h + ext + MARGEM <= sala.comprimento; linha++, y += passoY) {
    const desvio = opcoes.xadrez && linha % 2 === 1 ? passoX / 2 : 0;
    for (let x = x0 + desvio; x + w + ext + MARGEM <= sala.largura; x += passoX) {
      const caixa = { x: x - ext, y: y - ext, w: w + ext * 2, h: h + ext * 2 };
      if (ocupado.some((o) => sobrepoe(caixa, o, CORREDOR / 2))) continue;
      const f = opcoes.foco ?? { x: sala.largura / 2, y: 0 };
      out.push({ x, y, d: Math.hypot(x + w / 2 - f.x, (y + h / 2 - f.y) * 1.15) });
    }
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Lugar n.º i fora do salão (à direita), numa grelha compacta: o que não coube fica à vista. */
export function foraDaSala(sala: Sala, i: number, w: number, h: number) {
  const passoX = w + FOLGA_CADEIRAS * 2 + 60;
  const passoY = h + FOLGA_CADEIRAS * 2 + 60;
  const porColuna = Math.max(1, Math.floor((sala.comprimento - 100) / passoY));
  return { x: sala.largura + 150 + FOLGA_CADEIRAS + Math.floor(i / porColuna) * passoX, y: 100 + FOLGA_CADEIRAS + (i % porColuna) * passoY };
}

/** Elementos (com posição) cujo centro está fora do salão. */
export const foraDoSalao = (sala: Sala, elementos: Elemento[]) =>
  elementos.filter(temPosicao).filter((e) => { const cx = e.x + e.w / 2; const cy = e.y + e.h / 2; return cx < 0 || cy < 0 || cx > sala.largura || cy > sala.comprimento; });

/** Retângulo ocupado por um elemento (com as cadeiras, se for mesa). */
export function ocupacaoDe(e: Posicionado): Retangulo {
  const c = caixaDe(e);
  const ext = eMesa(e) && e.chairs > 0 ? FOLGA_CADEIRAS : 0;
  return { x: c.x - ext, y: c.y - ext, w: c.w + ext * 2, h: c.h + ext * 2 };
}

/** Arruma as mesas por arrumar nos espaços livres, sem mexer no resto. */
export function arrumarPorArrumar(sala: Sala, elementos: Elemento[]): Elemento[] {
  const ocupado = elementos.filter(temPosicao).map(ocupacaoDe);
  const pista = elementos.find((e) => e.type === 'PISTA_DANCA' && temPosicao(e)) as Posicionado | undefined;
  const foco = pista ? { x: pista.x + pista.w / 2, y: pista.y + pista.h / 2 } : undefined;
  const porArrumar = elementos.filter((e) => !temPosicao(e)).sort(porNome);
  const novos = new Map<string, Elemento>();
  let fora = foraDoSalao(sala, elementos).length;
  for (const e of porArrumar) {
    const [livre] = lugaresLivres(sala, ocupado, e.w, e.h, { foco });
    // sem espaço: fica fora do salão, à direita, para se ver e arrastar
    const pos = { ...e, ...(livre ? { x: livre.x, y: livre.y } : foraDaSala(sala, fora++, e.w, e.h)) } as Posicionado;
    if (livre) ocupado.push(ocupacaoDe(pos));
    novos.set(e.uid, pos);
  }
  return elementos.map((e) => novos.get(e.uid) ?? e);
}

export interface OpcoesDisposicao {
  /** Pessoas a sentar (normalmente as dos convites ainda não recusados). */
  pessoas: number;
  tipoMesa: Extract<TipoElemento, 'MESA_CIRCULAR' | 'MESA_QUADRADA' | 'MESA_RETANGULAR'>;
  lugaresPorMesa: number;
  honra: boolean;
  lugaresHonra: number;
  pista: boolean;
  dj: boolean;
  xadrez: boolean;
}

export interface ResultadoDisposicao {
  elementos: Elemento[];
  mesas: number;
  /** Mesas que não couberam no salão (ficam fora, à direita). */
  semEspaco: number;
  /** Quantas mesas deste tamanho cabem no salão com estas opções. */
  capacidade: number;
}

const criar = (type: TipoElemento, name: string, extra: Partial<Elemento> = {}): Elemento => {
  const t = tipoDe(type);
  return { uid: novoUid(), type, name, x: null, y: null, w: t.w, h: t.h, chairs: t.lugares, rotation: 0, ...extra };
};

/**
 * Disposição nova para a sala inteira. Mantém os elementos que não são mesas de convidados nem
 * os que a disposição coloca (bar, buffet, entrada... ficam onde estão).
 */
export function disporSala(sala: Sala, elementos: Elemento[], o: OpcoesDisposicao): ResultadoDisposicao {
  const fixos: Elemento[] = [];
  const mesasExistentes: Elemento[] = [];
  let honra: Elemento | undefined;
  let pista: Elemento | undefined;
  let dj: Elemento | undefined;
  for (const e of elementos) {
    if (e.type === 'MESA_PRINCIPAL' && !honra) honra = e;
    else if (e.type === 'PISTA_DANCA' && !pista) pista = e;
    else if (e.type === 'MESA_SOM' && !dj) dj = e;
    else if (eMesa(e) && e.type !== 'MESA_PRINCIPAL') mesasExistentes.push(e);
    else fixos.push(e);
  }
  const ocupado: Retangulo[] = fixos.filter(temPosicao).map(ocupacaoDe);
  const colocados: Elemento[] = [];
  const meio = sala.largura / 2;
  let topo = MARGEM;

  // mesa de honra ao fundo, ao centro, virada para a sala
  if (o.honra) {
    const tam = tamanhoPara('MESA_PRINCIPAL', o.lugaresHonra);
    const h0 = honra ?? criar('MESA_PRINCIPAL', 'Mesa de honra');
    const e = { ...h0, ...tam, chairs: o.lugaresHonra, rotation: 0, x: meio - tam.w / 2, y: topo + 40 } as Posicionado;
    colocados.push(e);
    ocupado.push(ocupacaoDe(e));
    topo = e.y + e.h + FOLGA_CADEIRAS + 60;
  } else if (honra) fixos.push(honra);

  // pista à frente da mesa de honra: ~0,3 m² por pessoa, entre 4×4 e 10×10 m, nunca mais de metade da sala
  let foco = { x: meio, y: topo };
  if (o.pista) {
    const lado = Math.round(Math.min(1000, Math.max(400, Math.sqrt(o.pessoas * 3000)), sala.largura * 0.5) / 50) * 50;
    const p0 = pista ?? criar('PISTA_DANCA', 'Pista de dança');
    const e = { ...p0, w: lado, h: lado, rotation: 0, x: meio - lado / 2, y: topo + 40 } as Posicionado;
    colocados.push(e);
    ocupado.push(ocupacaoDe(e));
    foco = { x: meio, y: e.y + lado / 2 };
    // DJ encostado à pista, do lado direito
    if (o.dj) {
      const d0 = dj ?? criar('MESA_SOM', 'DJ');
      const djPos = { ...d0, rotation: 90, x: e.x + lado + 40 - (d0.w - d0.h) / 2, y: e.y + lado / 2 - d0.h / 2 } as Posicionado;
      colocados.push(djPos);
      ocupado.push(ocupacaoDe(djPos));
    } else if (dj) fixos.push(dj);
  } else {
    if (pista) fixos.push(pista);
    if (dj) fixos.push(dj);
  }

  // mesas dos convidados
  const precisas = Math.max(1, Math.ceil(o.pessoas / Math.max(1, o.lugaresPorMesa)));
  const tam = tamanhoPara(o.tipoMesa, o.lugaresPorMesa);
  const livres = lugaresLivres(sala, ocupado, tam.w, tam.h, { xadrez: o.xadrez, foco });
  // reaproveita as existentes pela ordem do número (mantêm os convidados sentados); se houver mais
  // existentes do que as precisas, ficam todas
  const reaproveitadas = [...mesasExistentes].sort((a, b) => (numeroMostrado(a) ?? 1e9) - (numeroMostrado(b) ?? 1e9) || porNome(a, b));
  const total = Math.max(precisas, reaproveitadas.length);
  const usados = new Set(reaproveitadas.map((m) => m.name.toLowerCase()));
  const numeros = new Set(reaproveitadas.map((m) => numeroMostrado(m)).filter((n): n is number => n !== null));
  let proximo = 1;
  const novaMesa = () => {
    while (usados.has(`mesa ${proximo}`) || numeros.has(proximo)) proximo++;
    usados.add(`mesa ${proximo}`);
    numeros.add(proximo);
    return criar(o.tipoMesa, `Mesa ${proximo}`, { numero: proximo });
  };
  let semEspaco = 0;
  for (let i = 0; i < total; i++) {
    const base = reaproveitadas[i] ?? novaMesa();
    const mesmoTipo = base.type === o.tipoMesa;
    const lugares = mesmoTipo || !reaproveitadas[i] ? o.lugaresPorMesa : base.chairs;
    const t = mesmoTipo || !reaproveitadas[i] ? tam : { w: base.w, h: base.h };
    const livre = livres[i];
    if (livre) colocados.push({ ...base, ...t, chairs: lugares, rotation: 0, x: livre.x, y: livre.y });
    else colocados.push({ ...base, ...t, chairs: lugares, rotation: 0, ...foraDaSala(sala, semEspaco++, t.w, t.h) });
  }
  return { elementos: [...fixos, ...colocados], mesas: total, semEspaco, capacidade: livres.length };
}

export const temPorArrumar = (elementos: Elemento[]) => elementos.some((e) => !temPosicao(e));
