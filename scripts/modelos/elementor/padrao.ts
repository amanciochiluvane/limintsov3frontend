// Receita comum dos convites de casamento do Elementor: cada convite só diz quais são os seus nós.
// O desenho vem do original; aqui trocam-se os dados pessoais por variáveis e blocos do painel e as
// fotos dos noivos por fotos livres. O que o pacote não inclui sai (cada convite indica-o em "remover");
// a galeria entra se o convite não a tiver.
import type { InviteDoc, NodeOf, Style } from '../../../src/convite/documento/schema';
import { rsvpCss } from '../../../src/convite/importer/elementor/convert';
import type { ResolverImagem } from '../blocos';
import { Doc, no } from './doc';
import type { Receita } from './index';

// fotos (ids do Unsplash, licença Unsplash: uso livre)
export const FOTOS = {
  rochas: '1621829845053-c8114fc01eb3', pretoBranco: '1684253866485-b26f847ff97e', abraco: '1676257737673-d9358caf0982', praia: '1606495186270-395860907235',
  campo: '1692457799626-4477193123c6', paredeBranca: '1719499683843-721331f2495f', estudio: '1603214924133-5c2c78471b73', fatoBranco: '1664646449779-ee70428b3936',
  parede: '1515015520803-1a2e0aadb290', vermelho: '1611620004612-60be0a7838dd', rosa: '1624228652393-eab1721b1899', chapeu: '1515531980326-6244280b99c8',
  escadas: '1633653332950-1557cf45c1fa', jardimRetrato: '1695281535578-ce371088bb3e', casual: '1592599457454-e6ace3370314', sentados: '1511288702291-e55d6cfbe3b5',
  beijoFormal: '1551963319-13ff32a5acd1', danca: '1483042673779-b26883c2100f',
  beijoFlores: '1695281536457-01f9a07c575b', fatoAzul: '1551963474-cc9e699de3b4', jardimPaisagem: '1633150747731-c945ec51b663', testa: '1526330690305-44075edade88',
  rir: '1543260987-d0169ccf36f9', maosPeito: '1535428245347-3ab06a1b100a', noivaCoral: '1618999114008-fbf937170cdb', tradicional: '1661332517932-2d441bfb2994',
  deitados: '1551963071-f21314365855', anelPerto: '1633653331665-6397dceec7ae', ramoCasal: '1494955870715-979ca4f13bf0',
  // uma só pessoa, para os aniversários
  bebe: 'XbZgARqXROc', mulherBaloes: '1639304952143-32c399b22a53', pretoBaloes: '1758738180478-0fd260c86605', leopardo: '1758738180871-83c075d81fc6',
  lounge: '1792277872312-9eba6d1c56c4', baloes: '1530103862676-de8c9debad1d', mesaFesta: '1531956531700-dc0ee0f1f9a5', brinde: '1527529482837-4698179dc6ce',
  homemBege: 'AP4tAHHTE8w', homemCouro: 'TwCR3OhTExY',
} as const;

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

export const LOGO = 'https://cdn.sanity.io/images/8qukz1b9/production/202da07041e6353f19bdecf9dbf37fad2f171a69-745x172.png';

type Parte = NonNullable<NodeOf<'program'>['props']['order']>[number];

export interface Config {
  wpId: number;
  slug: string;
  nome: string;
  /** Pacote (23 Crystal, 24 Emerald, 25 Diamond, 18 Thousand Things). */
  pacoteId?: number;
  tipo?: string;
  categoria?: string;
  /** Antes de tudo o resto (ex.: a secção onde vai ficar o programa). */
  antes?: (d: Doc) => void;
  /** Nomes do casal juntos (capa, assinaturas). */
  casal: string[];
  /** Datas curtas: [id, separador], ex.: ["e123", " • "]. */
  datas: [string, string][];
  /** Texto com o dia da semana e a data (por cima do programa). */
  dataLonga?: string[];
  /** Nome de cada protagonista, pela ordem do painel. */
  nomes?: [string[], string[]];
  /** Apelidos à parte: o painel só tem o primeiro nome. */
  apelidos?: string[];
  /** Citações trocadas pelas declarações do painel: [id, 1 ou 2]. */
  declaracoes?: [string, 1 | 2][];
  programa: {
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
    fotosItem?: (keyof typeof FOTOS)[];
    espaco?: number;
  };
  /** Secções e blocos que saem. */
  remover: string[];
  /** Fotos: nó → foto livre. */
  fotos: Record<string, keyof typeof FOTOS>;
  ancoras: Partial<Record<'evento' | 'rsvp' | 'casal', string>>;
  /** Galeria que já existe no convite (passa a ser a do evento). Com "esconder", a secção tem mais conteúdo e só isto desaparece se estiver vazia. */
  galeria?: { no: string; seccao: string; esconder?: string[] };
  /** Outras galerias, de enfeite: ficam com estas fotos livres. */
  galeriasFixas?: Record<string, (keyof typeof FOTOS)[]>;
  /** Textos trocados: id → HTML. */
  textos?: Record<string, string>;
  /** Contagem que no Elementor era absoluta dentro de um contentor (arco): [contagem, contentor]. */
  contagem?: [string, string];
  /** Presentes, ligados ao painel. */
  presentes?: {
    /** Botões que no original abriam um popup. */
    botoes?: { no: string; mostra: 'contas' | 'artigos' | 'tudo' }[];
    /** A secção tem mais conteúdo: sem presentes no painel só isto desaparece. */
    esconder?: string[];
    /** Cartões de contas escritos no convite. */
    contas?: { em: string; sai: string[]; cartao: string; logo?: string; tipo: string; linha: string };
    /** Lojas escritas no convite. */
    lojas?: { em: string; sai: string[]; cartao: string; nome: string; info: string };
  };
  /** Declarações escritas em texto simples: [nó do texto, nó do autor, 1 ou 2]. */
  declaracoesTexto?: [string, string, 1 | 2][];
  /** Botões que abriam as felicitações numa janela: o primeiro fica, os outros saem. */
  felicitacoes?: { botoes: string[] };
  /** Vídeos dos noivos: ficam sem endereço (o cliente põe o seu no editor; sem vídeo não aparece nada). */
  videos?: string[];
  /** Monogramas e nomes em imagem: passam a texto. */
  monogramas?: { no: string; html?: string; estilo: Style; mobile?: Style; css?: string }[];
  /** Calendário do mês do evento, depois deste nó. */
  calendario?: { depois: string; cor: string; fonte?: string; corTexto?: string; corFonte?: string };
  /** Bloco com só as mensagens de felicitações, neste contentor. */
  mensagens?: { em: string; formulario: string };
  /** Mudar blocos de sítio (ex.: o formulário de felicitações). */
  mover?: [string, string][];
  /** Confirmação nova (o original tinha um formulário): depois deste nó, ou dentro deste contentor; cor dos textos. */
  novoRsvp?: { depois?: string; em?: string; cor?: string };
  /** Nova galeria, antes desta secção, com o estilo deste título. */
  novaGaleria?: { antes: string; titulo: string; texto?: string };
  /** Logótipo SVG largo da Limintso (no Elementor "cabe" pela altura): passa a imagem. */
  logo?: string;
  /** Regras de CSS com estes ficheiros saem (padrões de fundo com os nomes de um casal). */
  cssSem?: RegExp;
  /** Afinações próprias. */
  depois?: (d: Doc, img: ResolverImagem) => void;
  css?: string;
}

function programa(d: Doc, c: Config, img: ResolverImagem) {
  const p = c.programa;
  const A = p.amostras;
  const sel = '.inv-n-eprograma';
  // a foto da amostra era a dos noivos: troca-se antes de copiar o estilo
  if (p.fotosItem?.length && A.item) d.foto(A.item, img(FOTOS[p.fotosItem[0]], 1200));
  // com uma película escura: a foto de quem usar o modelo pode ser clara e o texto é branco
  p.fotosItem?.forEach((f, i, todas) => {
    d.css.push(`${sel} .inv-programa-item:nth-child(${todas.length}n+${i + 1}){background-image:linear-gradient(rgba(0,0,0,.42),rgba(0,0,0,.42)),url("${img(FOTOS[f], 1200)}")!important;background-size:cover!important;background-position:center!important}`);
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
function presentes(d: Doc, c: Config) {
  const p = c.presentes;
  if (!p) return;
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
function declaracao(d: Doc, id: string, ordem: 1 | 2) {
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
function declaracaoTexto(d: Doc, texto: string, autor: string, ordem: 1 | 2) {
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

export function padrao(c: Config): Receita {
  return {
    wpId: c.wpId,
    slug: c.slug,
    nome: c.nome,
    pacoteId: c.pacoteId ?? 23,
    tipo: c.tipo ?? 'casamento',
    categoria: c.categoria ?? 'Casamento',
    anonimizar: true,
    aplicar(doc: InviteDoc, img) {
      const d = new Doc(doc);
      doc.meta.title = `${c.pacoteId === 18 ? 'Thousand Things' : c.pacoteId === 25 ? 'Diamond' : c.pacoteId === 24 ? 'Emerald' : 'Crystal'} — ${c.nome}`;
      c.antes?.(d);
      for (const id of c.casal) d.html(id, '{{protagonistas}}');
      for (const [id, sep] of c.datas) d.html(id, `<p>{{evento.diaNum}}${sep}{{evento.mesNum}}${sep}{{evento.ano}}</p>`);
      for (const id of c.dataLonga ?? []) d.html(id, '{{evento.diaSemanaTitulo}}<br>{{evento.dataTitulo}}');
      c.nomes?.[0].forEach((id) => d.html(id, '{{protagonista1}}'));
      c.nomes?.[1].forEach((id) => d.html(id, '{{protagonista2}}'));
      for (const id of c.apelidos ?? []) d.html(id, 'Apelido');
      for (const [id, ordem] of c.declaracoes ?? []) declaracao(d, id, ordem);
      for (const [texto, autor, ordem] of c.declaracoesTexto ?? []) declaracaoTexto(d, texto, autor, ordem);
      programa(d, c, img);
      for (const [id, html] of Object.entries(c.textos ?? {})) d.html(id, html);
      presentes(d, c);
      for (const [id, para] of c.mover ?? []) {
        // um formulário de felicitações fica antes do botão que mostra as mensagens
        const irmaos = d.get<'container'>(para).children;
        const lista = irmaos.findIndex((x) => { const n = d.get(x); return n.type === 'guestbook' && n.props.mode === 'messages'; });
        d.move(id, para, lista >= 0 && d.get(id).type === 'guestbook' ? lista : undefined);
      }
      if (c.novoRsvp) {
        d.insert(no('ersvp', 'rsvp', { variant: 'inline', title: '{{convidado.nome}}' }, { desktop: { width: '100%', maxWidth: 520 } }),
          c.novoRsvp.depois ? { after: c.novoRsvp.depois } : { into: c.novoRsvp.em! });
        d.css.push(rsvpCss('.inv-n-ersvp', c.novoRsvp.cor ? `<style>.guest-instruction{color:${c.novoRsvp.cor}}</style>` : ''));
      }
      if (c.mensagens) {
        const f = d.get<'guestbook'>(c.mensagens.formulario);
        d.insert(no('emensagens', 'guestbook', { title: '', buttonLabel: '', showMessages: true, mode: 'messages' }, { desktop: { width: '100%' } }), { into: c.mensagens.em });
        f.props.showMessages = false;
      }
      if (c.contagem) {
        const [cd, arco] = c.contagem;
        d.move(cd, arco);
        d.style(cd, 'desktop', { width: '100%' });
        d.style(cd, 'mobile', { minHeight: undefined });
        d.style(arco, 'mobile', { justify: 'end', align: 'stretch' });
      }
      if (c.felicitacoes) {
        const [primeiro, ...outros] = c.felicitacoes.botoes;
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
      for (const id of c.videos ?? []) d.get<'video'>(id).props.url = '';
      for (const m of c.monogramas ?? []) {
        d.trocarPorTexto(m.no, m.html ?? '{{protagonistas.iniciais}}', { desktop: m.estilo, ...(m.mobile ? { mobile: m.mobile } : {}) });
        if (m.css) d.css.push(`.inv-n-${m.no}-t{${m.css}}`);
      }
      if (c.calendario) {
        const k = c.calendario;
        d.insert(no('ecalendario', 'calendar', { accentColor: k.cor, ...(k.corTexto ? { accentText: k.corTexto } : {}) }, { desktop: { width: '100%', maxWidth: 330, alignSelf: 'center', fontFamily: k.fonte ?? 'Josefin Sans', fontSize: 14, color: k.corFonte ?? '#000000' } }), { after: k.depois });
      }
      for (const [id, fotos] of Object.entries(c.galeriasFixas ?? {})) {
        const g = d.get<'gallery'>(id);
        g.props = { ...g.props, source: 'custom', images: fotos.map((f) => ({ src: img(FOTOS[f], 800), alt: '' })) };
      }
      for (const id of c.remover) d.remove(id);
      // o Crystal não inclui felicitações: nem o formulário nem o botão das mensagens
      if ((c.pacoteId ?? 23) === 23) for (const n of Object.values(doc.nodes)) if (n.type === 'guestbook' && doc.nodes[n.id]) d.remove(n.id);
      for (const [id, foto] of Object.entries(c.fotos)) d.foto(id, img(FOTOS[foto], d.get(id).type === 'image' ? 1200 : 1600));
      for (const [anchor, id] of Object.entries(c.ancoras)) d.ancora(id, anchor);
      if (c.logo) {
        const n = d.get(c.logo);
        d.insert(no(`${c.logo}-logo`, 'image', { src: LOGO, alt: 'Limintso', mask: 'none' }, { desktop: { width: 125, alignSelf: 'center' } }), { after: c.logo });
        d.remove(n.id);
      }
      if (c.galeria) {
        const g = d.get<'gallery'>(c.galeria.no);
        g.props = { ...g.props, source: 'evento', images: [], ...(c.galeria.esconder ? { hideSectionWhenEmpty: false } : {}) };
        d.esconderSeVazio(c.galeria.no, c.galeria.esconder ?? []);
        d.ancora(c.galeria.seccao, 'galeria');
      }
      if (c.novaGaleria) {
        const t = d.get(c.novaGaleria.titulo);
        d.insert(no('egaleria', 'section', { contentWidth: 'boxed' }, {
          desktop: { direction: 'column', align: 'center', gap: 30, padding: [60, 20, 60, 20], background: { kind: 'color', color: '#FFFFFF' } },
        }, { children: [] } as never), { before: c.novaGaleria.antes });
        d.ancora('egaleria', 'galeria');
        d.insert(no('egaleria-titulo', 'text', { html: c.novaGaleria.texto ?? 'Os nossos momentos', tag: 'h2' }, t.style, { animation: t.animation }), { into: 'egaleria' });
        d.insert(no('egaleria-fotos', 'gallery', { source: 'evento', images: [], layout: 'grid', columns: 3 }, { desktop: { width: '100%', maxWidth: 900, gap: 10 } }), { into: 'egaleria' });
      }
      // o ficheiro desta fonte já não existe no WordPress: o original também usa a alternativa
      doc.customFonts = doc.customFonts?.filter((f) => !/wtvolkolak/i.test(f.src));
      c.depois?.(d, img);
      // "as famílias Silva e Costa": o anonimizador deixa "Nome e Nome"
      for (const n of Object.values(doc.nodes)) {
        if (n.type !== 'text') continue;
        n.props.html = n.props.html
          .replace(/(fam[ií]lias(?:\s|<[^>]+>)+)(?:Da\s+)?Nome((?:\s|<[^>]+>)*(?:e|&amp;|&)(?:\s|<[^>]+>)*)Nome/gi, '$1Apelido$2Apelido')
          // "Orlando Z. Chirindza": o anonimizador deixa o apelido depois da inicial
          .replace(/Nome Apelido\.\s*[A-ZÀ-Ú][\p{L}-]+/gu, 'Nome Apelido')
          // "companhia" está na lista de nomes
          .replace('sua Nome para', 'sua companhia para');
      }
      doc.page.music = { source: 'evento', src: '', autoplay: true };
      // o botão de música do convite: círculo dourado em baixo à esquerda, por cima da barra
      d.css.push('.inv-music{left:25px;right:auto;bottom:67px;width:42px;height:42px;background:#DCB349;color:#FFFFFF;z-index:71}');
      const semFicheiro = (css: string) => (c.cssSem ? css.split('\n').filter((l) => !c.cssSem!.test(l)).join('\n') : css);
      doc.page.customCss = [semFicheiro(doc.page.customCss ?? ''), ...d.css, c.css].filter(Boolean).join('\n');
      return doc;
    },
  };
}
