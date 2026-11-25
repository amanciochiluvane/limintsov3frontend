// Blocos do painel (programa, presentes, declarações, felicitações) no lugar do conteúdo escrito no
// convite original, com o aspeto das partes dele. Usado pelas receitas e pela importação por link.
import type { NodeOf, Style } from '../documento/schema';
import { Doc, no } from './doc';

// logótipos dos bancos e carteiras (cartões de presentes): o nome no painel escolhe o logótipo
const SANITY = 'https://cdn.sanity.io/images/8qukz1b9/production';
export const LOGOS = [
  { match: 'bim', src: `${SANITY}/6b7f134aa627d19e5c18db809938195269b8ef8f-480x480.jpg` },
  { match: 'millennium', src: `${SANITY}/6b7f134aa627d19e5c18db809938195269b8ef8f-480x480.jpg` },
  { match: 'bci', src: `${SANITY}/0609d84586a266148c51e702655b7bcbf037bc9c-228x221.png` },
  { match: 'nedbank', src: `${SANITY}/6249ee8e5ef5713253cbd41fb3ed4eb1153fa095-960x960.jpg` },
  { match: 'moza', src: `${SANITY}/2e6a3636b98c47e4069b8b56655984aa461b88ad-225x225.png` },
  { match: 'mpesa', src: `${SANITY}/078f919f27c218f204dae3b9a98c92fc1f1f9603-1080x1080.png` },
  { match: 'emola', src: `${SANITY}/bd823b9d1ae72986406a3b8271392760f5405038-512x512.png` },
];
const POPUP_CONTAS = { popupTitle: 'Presente de Casamento', popupText: 'Disponibilizamos as contas abaixo para o depósito ou transferência do valor que lhe vier ao coração. Desde já, obrigado pelo seu presente.' };
const POPUP_ARTIGOS = { popupTitle: 'Artigos', popupText: 'Quanto aos presentes materiais, dispomos de uma lista de artigos especificada, disponível nas lojas indicadas abaixo:' };

type Parte = NonNullable<NodeOf<'program'>['props']['order']>[number];

export interface ConfigPrograma {
  /** Onde fica o bloco. */
  em: string;
  /** Nós antigos que saem (ficam os que têm o dia e os divisores de cabeçalho). */
  sai: string[];
  ordem: Parte[];
  amostras: Partial<Record<'item' | 'interior' | 'icone' | 'cabecalho' | 'data' | 'momento' | 'hora' | 'traco' | 'local' | 'mapa' | 'separador', string>>;
  /** Ícone por tipo de momento: [palavras separadas por |, nó com o ícone]. A última regra sem palavras é a de omissão. */
  icones?: [string, string][];
  /** Sem o traço/divisor depois do último momento. */
  semUltimo?: boolean;
  /** Fotos de fundo dos cartões dos momentos, à vez. */
  fotosItem?: string[];
  espaco?: number;
}

/** Presentes, ligados ao painel. */
export interface ConfigPresentes {
  /** Botões que no original abriam um popup. */
  botoes?: { no: string; mostra: 'contas' | 'artigos' | 'tudo' }[];
  /** A secção tem mais conteúdo: sem presentes no painel só isto desaparece. */
  esconder?: string[];
  /** Cartões de contas escritos no convite. */
  contas?: { em: string; sai: string[]; cartao: string; logo?: string; tipo: string; linha: string };
  /** Lojas escritas no convite. */
  lojas?: { em: string; sai: string[]; cartao: string; nome: string; info: string };
}

export function programa(d: Doc, p: ConfigPrograma) {
  const A = p.amostras;
  const sel = '.inv-n-eprograma';
  // a foto da amostra era a dos noivos: troca-se antes de copiar o estilo
  if (p.fotosItem?.length && A.item) d.foto(A.item, p.fotosItem[0]);
  // com uma película escura: a foto de quem usar o modelo pode ser clara e o texto é branco
  p.fotosItem?.forEach((f, i, todas) => {
    d.css.push(`${sel} .inv-programa-item:nth-child(${todas.length}n+${i + 1}){background-image:linear-gradient(rgba(0,0,0,.42),rgba(0,0,0,.42)),url("${f}")!important;background-size:cover!important;background-position:center!important}`);
  });
  const svgDe = (id: string) => {
    const n = d.get(id);
    if (n.type === 'icon') return n.props.svg;
    if (n.type === 'divider') return n.props.icon;
    return undefined;
  };
  const fora: (keyof Style)[] = ['width', 'maxWidth', 'alignSelf'];
  if (A.momento) d.amostra(`${sel} .inv-programa-momento`, A.momento, { sem: fora, extra: 'font-style:inherit' });
  if (A.hora) d.amostra(`${sel} .inv-programa-hora`, A.hora, { sem: fora, extra: 'margin-top:0' });
  if (A.local) {
    d.amostra(`${sel} .inv-programa-local`, A.local, { sem: fora, extra: 'max-width:90%' });
    d.css.push(`${sel} .inv-programa-local{margin-bottom:0}`);
  }
  if (A.data) d.amostra(`${sel} .inv-programa-dia`, A.data, { sem: fora });
  if (A.mapa) d.amostra(`${sel} .inv-programa-mapa-btn`, A.mapa, { sem: fora });
  if (A.icone) d.amostra(`${sel} .inv-programa-icone`, A.icone);
  if (A.item) d.amostra(`${sel} .inv-programa-item`, A.item, { sem: ['width', 'maxWidth', 'gap', 'direction', 'align', 'justify', 'wrap'], extra: 'justify-content:center' });
  if (A.interior) d.amostra(`${sel} .inv-programa-item`, A.interior, { sem: ['width', 'maxWidth', 'minHeight', 'gap', 'direction', 'align', 'justify', 'wrap', 'background', 'margin'] });
  if (A.traco) d.amostraDivisor(`${sel} .inv-programa-traco`, A.traco, 'traco');
  if (A.separador) d.amostraDivisor(`${sel} .inv-programa-sep:not(.inv-programa-cabecalho)`, A.separador, 'separador');
  if (A.cabecalho) d.amostraDivisor(`${sel} .inv-programa-cabecalho`, A.cabecalho, 'separador');
  d.css.push(`${sel} .inv-programa-item{gap:${p.espaco ?? 20}px}`);
  if (A.item) d.css.push(`${sel}.inv-programa-wrap,${sel} .inv-programa-stacked{width:100%}`, `${sel} .inv-programa-item + .inv-programa-item{margin-top:${p.espaco ?? 20}px}`);
  else d.css.push(`${sel} .inv-programa-item + .inv-programa-item{margin-top:${p.espaco ?? 20}px}`);
  if (p.semUltimo) d.css.push(`${sel} .inv-programa-item:last-child > :last-child:is(.inv-programa-traco,.inv-programa-sep){display:none}`);

  const mapa = A.mapa ? d.get<'button'>(A.mapa).props.label : undefined;
  const props: NodeOf<'program'>['props'] = {
    variant: 'stacked', showLocal: true, showMap: true, hideSectionWhenEmpty: false, timeFormat: 'h', order: p.ordem,
    ...(mapa ? { mapLabel: mapa } : {}),
    ...(A.separador && svgDe(A.separador) ? { separatorIcon: svgDe(A.separador) } : {}),
    ...(A.cabecalho && !p.icones && svgDe(A.cabecalho) ? { headerIcon: svgDe(A.cabecalho) } : {}),
    ...(p.icones ? { icons: p.icones.flatMap(([match, id]) => { const svg = svgDe(id); return svg ? [{ match, svg }] : []; }) } : {}),
  };
  const programaNode = no('eprograma', 'program', props, { desktop: { width: '100%' } });
  // os nós de amostra só saem depois de lidos
  d.insert(programaNode, { into: p.em });
  for (const id of p.sai) d.remove(id);
}

/** Presentes do painel no lugar dos botões e dos cartões escritos no original. */
export function presentes(d: Doc, p: ConfigPresentes) {
  const fora: (keyof Style)[] = ['width', 'maxWidth', 'alignSelf', 'margin'];
  const secaoInteira = !p.esconder;
  const sempre = { logos: LOGOS, accentColor: undefined, hideSectionWhenEmpty: secaoInteira };
  for (const { no: id, mostra } of p.botoes ?? []) {
    const antigo = d.get<'button'>(id);
    const novo = `epresente-${id}`;
    d.amostra(`.inv-n-${novo} .inv-presentes-abrir`, id, { sem: fora });
    const show = { contas: mostra !== 'artigos', carteiras: mostra !== 'artigos', presentes: mostra !== 'contas' };
    d.insert(no(novo, 'gifts', { ...sempre, show, display: 'popup', layout: 'classic', label: antigo.props.label, ...(antigo.props.icon ? { labelIcon: antigo.props.icon } : {}), ...(mostra === 'artigos' ? POPUP_ARTIGOS : POPUP_CONTAS) }, { desktop: { width: '100%', margin: antigo.style.desktop.margin } }, { animation: antigo.animation }), { after: id });
    d.remove(id);
    d.esconderSeVazio(novo, p.esconder ?? []);
  }
  if (p.contas) {
    const k = p.contas;
    const sel = '.inv-n-epresentes-contas';
    d.amostra(`${sel} .inv-presentes-cartao`, k.cartao, { sem: ['width', 'maxWidth', 'direction', 'gap', 'align', 'justify', 'wrap'] });
    d.amostra(`${sel} .inv-presentes-tipo`, k.tipo, { sem: fora });
    d.amostra(`${sel} .inv-presentes-linha`, k.linha, { sem: fora });
    if (k.logo) d.amostra(`${sel} .inv-presentes-logo`, k.logo, { sem: ['alignSelf', 'margin'] });
    d.insert(no('epresentes-contas', 'gifts', { ...sempre, show: { contas: true, carteiras: true, presentes: false }, layout: 'classic' }, { desktop: { width: '100%' } }), { into: k.em });
    k.sai.forEach((id) => d.remove(id));
    d.esconderSeVazio('epresentes-contas', p.esconder ?? []);
  }
  if (p.lojas) {
    const k = p.lojas;
    const sel = '.inv-n-epresentes-lojas';
    d.amostra(`${sel} .inv-presentes-cartao`, k.cartao, { sem: ['width', 'maxWidth', 'direction', 'gap', 'align', 'justify', 'wrap'] });
    d.amostra(`${sel} .inv-presentes-tipo`, k.nome, { sem: fora });
    d.amostra(`${sel} .inv-presentes-info`, k.info, { sem: fora });
    d.insert(no('epresentes-lojas', 'gifts', { ...sempre, show: { contas: false, carteiras: false, presentes: true }, layout: 'classic' }, { desktop: { width: '100%' } }), { into: k.em });
    k.sai.forEach((id) => d.remove(id));
    d.esconderSeVazio('epresentes-lojas', p.esconder ?? []);
  }
}

/** Declaração do painel no lugar de uma citação do original, com o estilo das suas partes. */
export function declaracao(d: Doc, id: string, ordem: 1 | 2) {
  const antigo = d.get<'container'>(id);
  const novo = `edeclaracao${ordem}`;
  const sel = `.inv-n-${novo}`;
  const aspas = d.doc.nodes[`${id}-q`]?.style.desktop.color;
  d.amostra(`${sel} .inv-declaracao-texto`, `${id}-c`, { sem: ['width', 'margin'], extra: 'font-style:normal' });
  const margem = d.get(`${id}-c`).style.desktop.margin;
  if (margem) d.css.push(`${sel} .inv-declaracao-texto{margin-top:${margem[0]}px}`);
  if (d.doc.nodes[`${id}-a`]) d.amostra(`${sel} .inv-declaracao-nome`, `${id}-a`, { sem: ['width'] });
  const node = no(novo, 'statements', { variant: 'classic', showNames: true, hideSectionWhenEmpty: false, only: ordem, ...(aspas ? { accentColor: aspas } : {}) }, antigo.style, { animation: antigo.animation });
  d.insert(node, { after: id });
  d.remove(id);
}

/** Declaração do painel no lugar de dois textos soltos (a mensagem e quem a assina). */
export function declaracaoTexto(d: Doc, texto: string, autor: string, ordem: 1 | 2) {
  const novo = `edeclaracao${ordem}`;
  const sel = `.inv-n-${novo}`;
  d.amostra(`${sel} .inv-declaracao-texto`, texto, { sem: ['width', 'margin'] });
  d.amostra(`${sel} .inv-declaracao-nome`, autor, { sem: ['width', 'margin', 'padding'] });
  d.css.push(`${sel} .inv-declaracao-aspas{display:none}`);
  const t = d.get(texto);
  d.insert(no(novo, 'statements', { variant: 'classic', showNames: true, hideSectionWhenEmpty: false, only: ordem }, { desktop: { width: t.style.desktop.width ?? '100%' } }, { animation: t.animation }), { after: texto });
  d.remove(texto);
  d.remove(autor);
}

/** Botões que abriam as felicitações numa janela: o primeiro fica, os outros saem. */
export function felicitacoes(d: Doc, botoes: string[]) {
  const [primeiro, ...outros] = botoes;
  const b = d.get<'button'>(primeiro);
  d.amostra('.inv-n-efelicitacoes .inv-guestbook-abrir', primeiro, { sem: ['width', 'maxWidth', 'alignSelf', 'margin'] });
  d.insert(no('efelicitacoes', 'guestbook', {
    title: 'Felicitações', buttonLabel: 'Enviar', showMessages: true, display: 'popup', label: 'Felicitações',
    ...(b.props.icon ? { labelIcon: b.props.icon } : {}),
    nameLabel: 'Digite o seu nome e apelido *', messageLabel: 'Por favor, digite uma mensagem de felicitação ao casal. *',
  }, { desktop: { width: '100%', margin: b.style.desktop.margin, align: 'center' } }, { animation: b.animation }), { after: primeiro });
  d.css.push('.inv-n-efelicitacoes{display:flex;justify-content:center}');
  for (const id of [primeiro, ...outros]) d.remove(id);
}
