// Deteção, num convite convertido do Elementor, do que deve passar a vir do painel: programa,
// presentes, declarações e felicitações, e dos nomes de pessoas. São sugestões para o admin confirmar.
// Os ids são os do documento convertido e mantêm-se na anonimização.
import { isContainer, type InviteDoc, type Node } from '../documento/schema';
import { candidatosNomes, coupleNames, isDateOnly, norm, plainText } from './anonymize';
import { PALAVRAS_COMUNS } from './palavrasComuns';
import type { ConfigPresentes, ConfigPrograma } from './blocosPainel';

type Parte = ConfigPrograma['ordem'][number];

const HORA = /(?<![\d:.])([01]?\d|2[0-3])\s*(?:[hH]\s*(?:[0-5]\d)?|:\s*[0-5]\d\s*(?:h|am|pm)?)(?![\d:])/;
const SO_HORA = /^(?:(?:as|a|pelas|das|from|at|inicio|hora|horas|ate|e|to|till|partir|minutos|min|am|pm|h|hrs)\b|[\s\d:.hH,–|-])+$/i;
const MAPA = /mapa|direc|localiza|como chegar|map\b|location|direction/i;
const MAPA_URL = /google\.[^/]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google|waze\.com/i;
const CONTA = /\b(nib|iban|n\W?\s*(?:de|da)?\s*conta|conta|titular|m-?\s?pesa|e-?mola|mkesh)\b/i;
const VERSICULO = /\d\s*:\s*\d/;

const texto = (n: Node) => (n.type === 'text' ? plainText(n.props.html).trim() : '');
const acao = (n: Node) => (n.props as { action?: { kind: string; href?: string } }).action;

class Arvore {
  constructor(readonly doc: InviteDoc) {}
  no = (id: string) => this.doc.nodes[id];
  /** Filhos que se veem no telemóvel: muitos convites têm restos de outros, escondidos. */
  filhos = (id: string): string[] => {
    const n = this.no(id);
    return n && isContainer(n) ? n.children.filter((c) => { const s = this.no(c).style; return !(s.mobile?.hidden ?? s.tablet?.hidden ?? s.desktop.hidden); }) : [];
  };
  /** Nós sem filhos, pela ordem do documento. */
  folhas = (id: string): string[] => (isContainer(this.no(id)) ? this.filhos(id).flatMap(this.folhas) : [id]);
  caminho = (id: string): string[] => { const r: string[] = []; for (let x: string | null = id; x; x = this.no(x).parent) r.unshift(x); return r; };
  /** Contentor mais fundo que tem todos. */
  comum = (ids: string[]): string | null => {
    const caminhos = ids.map((i) => this.caminho(i).slice(0, -1));
    let r: string | null = null;
    for (let k = 0; caminhos.every((c) => k < c.length && c[k] === caminhos[0][k]); k++) r = caminhos[0][k];
    return r;
  };
  /** Secções do convite, sem as capas nem as barras fixas. */
  seccoes = () => this.doc.root.filter((id) => { const n = this.no(id); return n.type === 'section' && !n.props.cover && !n.props.pinned; });
}

/** misto: nome e hora no mesmo texto; dataHora: dia e hora no mesmo texto. */
type Tipo = Parte | 'misto' | 'dataHora' | 'outro';
const COM_HORA: Tipo[] = ['hora', 'misto', 'dataHora'];

function classificar(n: Node): Tipo {
  if (n.type === 'divider') return n.props.icon ? 'separador' : 'traco';
  if (n.type === 'icon') return 'icone';
  if (n.type === 'image') return /\.svg(\?|$)/i.test(n.props.src) ? 'icone' : 'outro';
  if (n.type === 'button') {
    const a = acao(n);
    return a?.kind === 'map' || (a?.kind === 'url' && MAPA_URL.test(a.href ?? '')) || MAPA.test(norm(n.props.label)) ? 'mapa' : 'outro';
  }
  const t = texto(n);
  if (!t || t.length > 80) return 'outro';
  if (isDateOnly(t) && !SO_HORA.test(norm(t))) return HORA.test(t) ? 'dataHora' : 'data';
  if (HORA.test(t)) return SO_HORA.test(norm(t)) ? 'hora' : 'misto';
  return 'momento'; // ou local, conforme a posição
}

export interface SugestaoPrograma { config: ConfigPrograma; momentos: string[] }

export function detetarPrograma(doc: InviteDoc): SugestaoPrograma | null {
  const a = new Arvore(doc);
  let melhor: { pontos: number; s: SugestaoPrograma } | null = null;
  for (const sec of a.seccoes()) {
    const folhas = a.folhas(sec);
    const tipos = new Map(folhas.map((id) => [id, classificar(a.no(id))]));
    let horas = folhas.filter((id) => COM_HORA.includes(tipos.get(id)!));
    // "Chegue às 11h" num parágrafo não é um momento: as horas sozinhas valem mais
    const certas = horas.filter((id) => tipos.get(id) !== 'misto');
    const temMapa = folhas.some((id) => tipos.get(id) === 'mapa');
    if (!certas.length) { if (horas.length < 2 && !temMapa) continue; } else horas = horas.filter((id) => tipos.get(id) !== 'misto' || texto(a.no(id)).length <= 50);
    if (!horas.length || (horas.length === 1 && !temMapa && !certas.length)) continue;
    const s = montarPrograma(a, horas, tipos);
    if (!s) continue;
    const pontos = horas.length * 2 + (temMapa ? 3 : 0) + certas.length;
    if (!melhor || pontos > melhor.pontos) melhor = { pontos, s };
  }
  return melhor?.s ?? null;
}

function montarPrograma(a: Arvore, horas: string[], tipos: Map<string, Tipo>): SugestaoPrograma | null {
  let em = horas.length > 1 ? a.comum(horas) : a.no(horas[0]).parent;
  if (!em) return null;
  const tem = (id: string) => a.folhas(id).filter((f) => horas.includes(f));
  // um cartão só, com a hora metida num contentor pequeno: sobe até ter o nome e o resto
  if (horas.length === 1) {
    while (a.folhas(em).length < 3 && a.no(em).parent && a.no(a.no(em).parent!).type === 'container') em = a.no(em).parent!;
  }
  const filhos = a.filhos(em);
  const diretos = filhos.filter((f) => tem(f).length);
  const porCartoes = horas.length > 1 && diretos.length > 0 && diretos.every((f) => isContainer(a.no(f)))
    && diretos.filter((f) => a.folhas(f).length >= 2).length === diretos.length;

  let sai: string[];
  let primeiro: string[]; // folhas do momento que serve de amostra
  const amostras: ConfigPrograma['amostras'] = {};
  if (porCartoes) {
    const i = filhos.indexOf(diretos[0]), j = filhos.indexOf(diretos[diretos.length - 1]);
    sai = filhos.slice(i, j + 1).filter((f) => diretos.includes(f) || ['divider', 'spacer'].includes(a.no(f).type));
    // o cartão mais completo mostra o aspeto de todas as partes
    const completo = (f: string) => new Set(a.folhas(f).map((x) => tipos.get(x))).size;
    const item = diretos.reduce((x, y) => (completo(y) > completo(x) ? y : x));
    amostras.item = item;
    const interior = a.filhos(item);
    if (interior.length === 1 && isContainer(a.no(interior[0]))) amostras.interior = interior[0];
    primeiro = a.folhas(item);
  } else {
    const curto = (f: string) => !isContainer(a.no(f)) ? tipos.get(f) !== 'outro' || a.no(f).type === 'spacer' : a.folhas(f).length <= 8 && a.folhas(f).some((x) => ['mapa', ...COM_HORA, 'icone', 'momento'].includes(tipos.get(x)!));
    const iDir = filhos.indexOf(diretos[0]);
    let i = iDir, j = filhos.indexOf(diretos[diretos.length - 1]);
    while (j + 1 < filhos.length && curto(filhos[j + 1])) j++;
    const t = (f: string) => tipos.get(f);
    // para trás: o nome do momento e o que o enfeita; um dia que serve a vários momentos fica como cabeçalho
    let nome = t(filhos[i]) === 'misto' || isContainer(a.no(filhos[i]));
    const datas = filhos.filter((f) => t(f) === 'data').length;
    // um ícone só, por cima de vários momentos, é cabeçalho
    const nIcones = filhos.filter((f) => t(f) === 'icone').length;
    while (i > 0) {
      const ant = t(filhos[i - 1]);
      if (ant === 'momento' && !nome) nome = true;
      else if ((ant === 'icone' && (nIcones >= horas.length || horas.length === 1)) || ((ant === 'separador' || ant === 'traco') && (!nome || t(filhos[i]) === 'momento'))) { /* faz parte */ }
      else if (ant === 'data' && (horas.length === 1 || datas > 1)) { /* faz parte */ }
      else break;
      i--;
    }
    sai = filhos.slice(i, j + 1);
    // o contentor é um cartão (moldura ou fundo) só com isto: repete-se o cartão, um por momento
    const cartao = a.no(em);
    const st = { ...cartao.style.desktop, ...cartao.style.mobile };
    const resto = filhos.filter((f) => !sai.includes(f) && a.no(f).type !== 'spacer');
    const moldura = !!st.border || (!!st.background && st.background.kind !== 'none') || !!st.shadow;
    if (moldura && cartao.type === 'container' && cartao.parent && isContainer(a.no(cartao.parent)) && resto.every((f) => t(f) === 'data' || t(f) === 'traco')) {
      amostras.item = em;
      sai = [em];
      em = cartao.parent;
    }
    primeiro = sai.flatMap(a.folhas);
  }

  const ordem: Parte[] = [];
  const por = (p: Parte, id: string) => { if (!amostras[p]) { amostras[p] = id; ordem.push(p); } };
  const textos = primeiro.filter((f) => ['momento', 'misto'].includes(tipos.get(f)!));
  const iHora = primeiro.findIndex((f) => horas.includes(f));
  if (iHora < 0) return null;
  const hora = primeiro[iHora];
  const misto = tipos.get(hora) === 'misto';
  // o nome é o texto antes da hora; se não houver, o primeiro depois
  const antes = textos.filter((f) => primeiro.indexOf(f) < iHora);
  const depois = textos.filter((f) => primeiro.indexOf(f) > iHora);
  const iMapa = primeiro.findIndex((f, k) => tipos.get(f) === 'mapa' && k > iHora);
  // nome, local, mapa e só no fim a hora
  const horaNoFim = antes.length > 1 && primeiro.slice(0, iHora).some((f) => tipos.get(f) === 'mapa');
  const momento = misto ? hora : horaNoFim ? antes[0] : antes[antes.length - 1] ?? depois[0];
  const iSegundaHora = primeiro.findIndex((f, k) => k > iHora && horas.includes(f));
  // com vários momentos seguidos no mesmo cartão, o local é o texto antes do mapa
  const antesDoMapa = iMapa > 0 ? depois.filter((f) => f !== momento && primeiro.indexOf(f) < iMapa).pop() : undefined;
  const livres = depois.filter((f) => f !== momento);
  const local = horaNoFim ? antes[1] : antesDoMapa && (iSegundaHora < 0 || iMapa < iSegundaHora) ? livres[0] === antesDoMapa ? antesDoMapa : livres[0]
    : iSegundaHora < 0 ? livres[0] : antesDoMapa;
  const fim = iSegundaHora > 0 && iMapa < 0 ? iSegundaHora : primeiro.length;
  primeiro.slice(0, fim).forEach((f, k) => {
    const t = tipos.get(f);
    if (f === momento) por('momento', f);
    if (f === hora && tipos.get(f) === 'dataHora') { amostras.data = amostras.hora = f; ordem.push('data', 'hora'); return; }
    if (f === hora) { ordem.push('hora'); amostras.hora = f; return; }
    if (f === local) return por('local', f);
    if (t === 'data' || t === 'icone' || t === 'mapa') return por(t, f);
    if (t === 'traco') return por('traco', f);
    if (t === 'separador') {
      const iMomento = momento ? primeiro.indexOf(momento) : iHora;
      return por(k < Math.min(iMomento, iHora) && primeiro.slice(k + 1, fim).some((x) => tipos.get(x) === 'separador') ? 'cabecalho' : 'separador', f);
    }
  });
  if (!ordem.includes('momento')) ordem.unshift('momento');
  if (!ordem.includes('local')) ordem.push('local');
  const icones: [string, string][] | undefined = amostras.icone ? [['', amostras.icone]] : undefined;
  return {
    config: { em, sai, ordem, amostras, ...(icones ? { icones } : {}) },
    momentos: horas.map((h) => {
      const todas = a.folhas(em!);
      const k = todas.indexOf(h);
      const nome = tipos.get(h) === 'misto' ? '' : todas.slice(Math.max(0, k - 4), k).filter((f) => tipos.get(f) === 'momento').map((f) => texto(a.no(f))).pop() ?? '';
      return [nome, texto(a.no(h))].filter(Boolean).join(' · ');
    }),
  };
}

export interface SugestaoPresentes { config: ConfigPresentes; resumo: string[] }

export function detetarPresentes(doc: InviteDoc): SugestaoPresentes | null {
  const a = new Arvore(doc);
  const botoes: NonNullable<ConfigPresentes['botoes']> = [];
  const resumo: string[] = [];
  for (const sec of a.seccoes()) {
    for (const id of a.folhas(sec)) {
      const n = a.no(id);
      if (n.type !== 'button' || acao(n)?.kind !== 'none') continue;
      const t = norm(n.props.label);
      const contas = /monet|conta|transfer|deposit|iban|nib/.test(t), artigos = /artig|loja|lista|materia/.test(t);
      if (!contas && !artigos && !/present|gift|oferta|ofert/.test(t)) continue;
      botoes.push({ no: id, mostra: contas && !artigos ? 'contas' : artigos && !contas ? 'artigos' : 'tudo' });
      resumo.push(`Botão “${n.props.label}”`);
    }
  }
  // só com um botão não há outro para o resto dos presentes
  if (botoes.length === 1) botoes[0].mostra = 'tudo';

  // cartões com as contas escritas
  let contas: ConfigPresentes['contas'];
  for (const sec of a.seccoes()) {
    const linhas = a.folhas(sec).filter((id) => { const t = texto(a.no(id)); return t.length < 120 && CONTA.test(t); });
    const numeros = linhas.filter((id) => texto(a.no(id)).replace(/\D/g, '').length >= 7);
    if (!numeros.length) continue;
    const pais = [...new Set(numeros.map((id) => a.no(id).parent!))];
    let em = pais.length > 1 ? a.comum(numeros) : a.no(pais[0]).parent;
    if (!em || !isContainer(a.no(em))) continue;
    if (pais.length === 1 && a.no(em).type === 'section' && a.filhos(em).length === 1) em = pais[0];
    const sai = a.filhos(em).filter((f) => a.folhas(f).some((x) => linhas.includes(x)));
    if (!sai.length || sai.some((f) => !isContainer(a.no(f)))) continue;
    // o cartão: o contentor mais fundo só com as linhas de uma conta (e o logótipo)
    const cartao = pais[0];
    const folhas = a.folhas(cartao);
    const linha = numeros.find((id) => a.no(id).parent === cartao) ?? numeros[0];
    const tipo = folhas.find((f) => texto(a.no(f)) && !/\d{5,}/.test(texto(a.no(f)))) ?? linha;
    const logo = folhas.find((f) => a.no(f).type === 'image');
    contas = { em, sai, cartao, tipo, linha, ...(logo ? { logo } : {}) };
    resumo.push(`${numeros.length} número(s) de conta escritos`);
    break;
  }
  if (!botoes.length && !contas) return null;
  const config: ConfigPresentes = { ...(botoes.length ? { botoes } : {}), ...(contas ? { contas } : {}) };
  // sem presentes no painel esconde-se a secção; se ela tiver mais conteúdo, só a parte dos presentes
  const blocos = [...botoes.map((b) => b.no), ...(contas ? [contas.em] : [])];
  const outro = (id: string) => a.folhas(id).some((f) => ['rsvp', 'guestbook', 'countdown', 'gallery', 'video', 'map'].includes(a.no(f).type) || classificar(a.no(f)) === 'hora');
  const partes = blocos.map((id) => {
    const acima = a.caminho(id).slice(0, -1).reverse();
    let parte: string | null = null;
    for (const x of acima) { if (outro(x)) break; parte = x; }
    return parte;
  });
  if (partes.some((p) => !p || a.no(p).type !== 'section')) {
    config.esconder = blocos.length === 1 && partes[0] && a.no(partes[0]).type === 'container' ? [partes[0]] : [];
  }
  return { config, resumo };
}

/**
 * Declarações: citações que não são versículos, no máximo duas. A ordem é a dos protagonistas no
 * título ("Ana & Carlos"), pelo nome de quem assina ou do acordeão; senão, a do convite.
 */
export function detetarDeclaracoes(doc: InviteDoc, titulo = ''): { config: [string, 1 | 2][]; resumo: string[] } | null {
  const a = new Arvore(doc);
  const [p1 = '', p2 = ''] = (coupleNames(plainText(titulo).replace(/\s+(wedding|casamento|noivado).*$/i, '').trim()) ?? []).map((n) => norm(n.split(/\s+/)[0]));
  let l: { id: string; quem: 0 | 1 | 2 }[] = [];
  const igual = (x: string, y: string) => x.length > 2 && y.length > 2 && (x.startsWith(y.slice(0, 4)) || y.startsWith(x.slice(0, 4)));
  const visitar = (id: string) => {
    if (doc.nodes[`${id}-c`]) {
      const t = texto(doc.nodes[`${id}-c`]), autor = doc.nodes[`${id}-a`] ? texto(doc.nodes[`${id}-a`]) : '';
      if (t.length <= 40 || VERSICULO.test(autor) || (!autor && VERSICULO.test(t))) return;
      // o título do item do acordeão onde está
      const titulos = a.caminho(id).flatMap((x, i, c) => { const n = a.no(x); return n.type === 'container' && n.props.accordion ? [n.props.accordion.titles[n.children.indexOf(c[i + 1])] ?? ''] : []; });
      const palavras = norm(`${autor} ${titulos.join(' ')}`).split(/[^a-z]+/);
      const q1 = palavras.some((w) => igual(w, p1)), q2 = palavras.some((w) => igual(w, p2));
      l.push({ id, quem: q1 === q2 ? 0 : q1 ? 1 : 2 });
      return;
    }
    a.filhos(id).forEach(visitar);
  };
  a.seccoes().forEach(visitar);
  if (l.length > 2) l = l.filter((x) => x.quem);
  if (!l.length || l.length > 2) return null;
  if (l[0].quem === 2 || l[1]?.quem === 1) l.reverse();
  return {
    config: l.map(({ id }, i) => [id, (i + 1) as 1 | 2]),
    resumo: l.map(({ id }) => `“${texto(doc.nodes[`${id}-c`]).slice(0, 46)}…”`),
  };
}

/** Botões que no original abriam as felicitações numa janela. */
export function detetarFelicitacoes(doc: InviteDoc): string[] {
  const a = new Arvore(doc);
  return a.seccoes().flatMap(a.folhas).filter((id) => {
    const n = a.no(id);
    return n.type === 'button' && acao(n)?.kind === 'none' && /felicita|mensage|parabens|congrat/.test(norm(n.props.label));
  });
}

/** Onde pôr a confirmação de presença, quando o convite não a tem: depois do texto que a pede. */
export function detetarRsvp(doc: InviteDoc): string | null {
  if (Object.values(doc.nodes).some((n) => n.type === 'rsvp')) return null;
  const a = new Arvore(doc);
  return a.seccoes().flatMap(a.folhas).filter((id) => /\brsvp\b|confirm\w+ (?:a )?(?:sua |tua )?presenca|confirmacao|confirme/.test(norm(texto(a.no(id))))).pop() ?? null;
}

export interface Sugestoes {
  programa: SugestaoPrograma | null;
  presentes: SugestaoPresentes | null;
  declaracoes: ReturnType<typeof detetarDeclaracoes>;
  felicitacoes: string[];
  rsvp: string | null;
  nomes: { fortes: string[]; fracos: string[] };
}

export function detetarTudo(titulo: string, doc: InviteDoc): Sugestoes {
  return {
    programa: detetarPrograma(doc), presentes: detetarPresentes(doc), declaracoes: detetarDeclaracoes(doc, titulo),
    felicitacoes: detetarFelicitacoes(doc), rsvp: detetarRsvp(doc), nomes: detetarNomes(titulo, doc),
  };
}

export const detetarNomes = (titulo: string, doc: InviteDoc) => candidatosNomes(titulo, doc, PALAVRAS_COMUNS);
