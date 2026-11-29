// Receita comum dos convites de casamento do Elementor: cada convite só diz quais são os seus nós.
// O desenho vem do original; aqui trocam-se os dados pessoais por variáveis e blocos do painel e as
// fotos dos noivos por fotos livres. O que o pacote não inclui sai (cada convite indica-o em "remover");
// a galeria entra se o convite não a tiver.
import type { InviteDoc, NodeOf, Style } from '../../../src/convite/documento/schema';
import { rsvpCss } from '../../../src/convite/importer/elementor/convert';
import { declaracao, declaracaoTexto, felicitacoes, presentes, programa, type ConfigPresentes, type ConfigPrograma } from '../../../src/convite/importer/blocosPainel';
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

export const LOGO = 'https://cdn.sanity.io/images/8qukz1b9/production/202da07041e6353f19bdecf9dbf37fad2f171a69-745x172.png';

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
  programa: Omit<ConfigPrograma, 'fotosItem'> & {
    /** Fotos de fundo dos cartões dos momentos, à vez. */
    fotosItem?: (keyof typeof FOTOS)[];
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
  presentes?: ConfigPresentes;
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

export function padrao(c: Config): Receita {
  return {
    config: c,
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
      programa(d, { ...c.programa, fotosItem: c.programa.fotosItem?.map((f) => img(FOTOS[f], 1200)) });
      for (const [id, html] of Object.entries(c.textos ?? {})) d.html(id, html);
      if (c.presentes) presentes(d, c.presentes);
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
      if (c.felicitacoes) felicitacoes(d, c.felicitacoes.botoes);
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
