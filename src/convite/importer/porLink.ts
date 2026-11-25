// Importação de um convite do WordPress a partir do link (admin): página do Elementor → rascunho
// de template. Corre no browser; o backend só vai buscar a página e copiar os ficheiros.
//
// Regra de privacidade: nenhuma imagem do convite entra no template sem o admin dizer que é
// decoração. O que não for escolhido fica com a fotografia de exemplo.
import { migrateDocument } from '../documento/migrations';
import { validateStructure, type InviteDoc, type Node } from '../documento/schema';
import { anonymizeDocument, buildNameDictionary, norm, type AnonymizeReport, type ImageClass } from './anonymize';
import { declaracao, felicitacoes, presentes, programa, type ConfigPresentes, type ConfigPrograma } from './blocosPainel';
import { detetarTudo, type Sugestoes } from './detetar';
import { Doc, no } from './doc';
import { convertElementorPage, rsvpCss, type ImportReport } from './elementor/convert';
import { PALAVRAS_COMUNS } from './palavrasComuns';
import type { WordPressData } from './wordpress';

/** Resposta do backend (igual à do plugin do WordPress). */
export interface PaginaElementor {
  siteUrl: string;
  post: { id: number; title: string; slug: string; modified: string };
  elementor: string;
  definicoes: Record<string, unknown> | null;
  kit: Record<string, unknown> | null;
  anexos: Record<string, { url: string; caminho: string | null; w: number; h: number }>;
  fontes: Record<string, Record<string, unknown>[]>;
  /** De onde veio: do WordPress, agora, ou da cópia local. */
  origem: 'wordpress' | 'copia';
}

export interface Copias {
  mapa: Record<string, string>;
  svgs: Record<string, string>;
  falhas: { url: string; erro: string }[];
}

const SANITY = 'https://cdn.sanity.io/images/8qukz1b9/production';
const EXEMPLO = {
  photo: `${SANITY}/e4a55deeb5e51e27701acdefe959d6a3a7001a87-1200x1500.jpg`,
  background: `${SANITY}/4ee64f9cfbe54d28d2c554d193fae3af39270b57-1600x2400.jpg`,
};
const WP_URL = /https?:\/\/[^"'\\\s()<>]*(?:limintso\.com\/wp-content|site\.local)[^"'\\\s()<>]*/g;
const IMAGEM = /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i;
const SVG = /\.svg(\?.*)?$/i;
const FICHEIRO = /\.(json|woff2?|ttf|otf)(\?.*)?$/i;

function paraWordPress(p: PaginaElementor): WordPressData {
  const ids = Object.entries(p.anexos).map(([id, a]) => [Number(id), a] as const);
  const customFonts: WordPressData['customFonts'] = new Map();
  for (const [familia, ficheiros] of Object.entries(p.fontes)) {
    const lista = ficheiros.flatMap((f) => {
      const url = ['woff2', 'woff', 'ttf', 'otf'].map((k) => (f[k] as { url?: string } | undefined)?.url).find(Boolean);
      const weight = String(f.font_weight || '400').replace('normal', '400').replace('bold', '700');
      return url ? [{ url, weight, style: f.font_style === 'italic' ? 'italic' as const : 'normal' as const }] : [];
    });
    if (lista.length) customFonts.set(familia, lista);
  }
  return {
    siteUrl: p.siteUrl, posts: new Map(), options: {}, kit: p.kit, customFonts,
    attachments: new Map(ids.map(([id, a]) => [id, a.url])),
    attachmentSizes: new Map(ids.filter(([, a]) => a.w > 0 && a.h > 0).map(([id, a]) => [id, { w: a.w, h: a.h }])),
    attachmentByPath: new Map(ids.flatMap(([id, a]) => (a.caminho ? [[a.caminho, id] as const] : []))),
  };
}

const enderecos = (doc: InviteDoc) => [...new Set(JSON.stringify(doc).match(WP_URL) ?? [])];

export interface Analise {
  pagina: PaginaElementor;
  doc: InviteDoc;
  relatorio: ImportReport;
  /** Imagens usadas no convite, para o admin escolher as que ficam. */
  imagens: { url: string; svg: boolean }[];
  /** Animações e fontes: copiam-se sempre. */
  ficheiros: string[];
  sugestoes: Sugestoes;
}

export function analisarPagina(pagina: PaginaElementor): Analise {
  const post = {
    id: pagina.post.id, title: pagina.post.title, slug: pagina.post.slug, type: 'page', status: 'publish', modified: pagina.post.modified, guid: '',
    meta: { _elementor_data: pagina.elementor, ...(pagina.definicoes ? { _elementor_page_settings: JSON.stringify(pagina.definicoes) } : {}) } as Record<string, string>,
  };
  const { doc, report } = convertElementorPage(post, paraWordPress(pagina));
  // a galeria do convite passa a ser a do evento: as fotos dela não interessam
  for (const n of Object.values(doc.nodes)) if (n.type === 'gallery') n.props = { ...n.props, source: 'evento', images: [] };
  const urls = enderecos(doc);
  return {
    pagina, doc, relatorio: report,
    imagens: urls.filter((u) => IMAGEM.test(u)).map((url) => ({ url, svg: SVG.test(url) })),
    ficheiros: urls.filter((u) => FICHEIRO.test(u)),
    sugestoes: detetarTudo(pagina.post.title, doc),
  };
}

/** Os ícones ficam embutidos (as cores vêm do texto); os logótipos têm cores próprias. */
function embutirSvgs(doc: InviteDoc, svgs: Record<string, string>) {
  const limpar = (url: string) => svgs[url]?.match(/<svg[\s\S]*<\/svg>/i)?.[0].replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/\sclass="[^"]*"/g, '');
  for (const n of Object.values(doc.nodes)) {
    if (n.type === 'image' && !/(logo|emblem)[^/]*$/i.test(n.props.src)) {
      const svg = limpar(n.props.src);
      if (svg) Object.assign(n, { type: 'icon', props: { svg, ...(n.props.action ? { action: n.props.action } : {}) } } as Partial<Node>);
    } else if (n.type === 'divider' && n.props.icon) {
      n.props.icon = limpar(n.props.icon) ?? n.props.icon;
    }
  }
}

/** Há elementos que abrem o convite? Senão, o contentor do último enfeite da capa passa a abrir. */
function garantirAbertura(doc: InviteDoc): boolean {
  let mexeu = false;
  for (const id of doc.root) {
    const capa = doc.nodes[id];
    if (capa.type !== 'section' || !capa.props.cover) continue;
    const todos: Node[] = [];
    const visitar = (x: string) => {
      const n = doc.nodes[x];
      if (!n) return;
      todos.push(n);
      if ('children' in n) n.children.forEach(visitar);
    };
    capa.children.forEach(visitar);
    if (todos.some((n) => (n.props as { action?: { kind?: string } }).action?.kind === 'open')) continue;
    const enfeite = todos.filter((n) => n.type === 'lottie' || n.type === 'image' || n.type === 'icon').pop();
    if (!enfeite) continue;
    const pai = enfeite.parent ? doc.nodes[enfeite.parent] : null;
    if (pai?.type === 'container') pai.props.action = { kind: 'open' };
    else if (enfeite.type === 'image' || enfeite.type === 'icon') enfeite.props.action = { kind: 'open' };
    else continue;
    mexeu = true;
  }
  return mexeu;
}

/**
 * Os nomes indicados pelo admin não podem ficar em lado nenhum: o anonimizador poupa alguns
 * sítios (créditos de música, siglas). Devolve os que são também palavras comuns e ficaram.
 */
function trocarNomesIndicados(doc: InviteDoc, nomes: string[]): string[] {
  const comuns = new Set(PALAVRAS_COMUNS);
  const trocas = new Map<string, string>();
  const restantes = new Set<string>();
  nomes.forEach((nome, i) => {
    nome.split(/\s+/).map(norm).forEach((parte, j) => {
      if (parte.length < 3 || /^(das|dos|del|von|van)$/.test(parte)) return;
      if (comuns.has(parte)) restantes.add(parte);
      else if (!trocas.has(parte)) trocas.set(parte, j === 0 && i < 2 ? `{{protagonista${i + 1}}}` : 'Nome');
    });
  });
  const vistos = new Set<string>();
  // variáveis ({{...}}) e etiquetas HTML ficam como estão
  const trocar = (s: string, variaveis: boolean) => s.split(/(<[^>]*>|\{\{[^}]*\}\})/).map((p, i) => (i % 2 ? p : p.replace(/\p{L}+/gu, (w) => {
    const n = norm(w);
    if (restantes.has(n) && /^\p{Lu}/u.test(w)) vistos.add(n);
    const por = trocas.get(n);
    return por ? (variaveis ? por : 'Nome') : w;
  }))).join('');
  for (const n of Object.values(doc.nodes)) {
    if (n.name) n.name = trocar(n.name, false);
    if (n.type === 'text') n.props.html = trocar(n.props.html, true);
    else if (n.type === 'button') n.props.label = trocar(n.props.label, true);
    else if (n.type === 'container' && n.props.accordion) n.props.accordion = { ...n.props.accordion, titles: n.props.accordion.titles.map((t) => trocar(t, true)) };
    else if (n.type === 'decoration' && n.props.svg) n.props.svg = trocar(n.props.svg, false);
    else if (n.type === 'rsvp' || n.type === 'guestbook') n.props.title = trocar(n.props.title, true);
  }
  return [...vistos];
}

export interface OpcoesMontagem {
  nome: string;
  /** Nomes que aparecem no convite (protagonistas primeiro). */
  nomes: string[];
  /** Imagens escolhidas pelo admin para ficarem. */
  manter: Set<string>;
  copias: Copias;
  /** Fotografias livres no lugar das do cliente: endereço original → novo. */
  fotos?: Record<string, string>;
  /** Sugestões aceites pelo admin. */
  blocos?: {
    programa?: ConfigPrograma;
    presentes?: ConfigPresentes;
    declaracoes?: [string, 1 | 2][];
    felicitacoes?: string[];
    /** Depois deste nó. */
    rsvp?: string;
  };
  /** O que o pacote não inclui sai do convite. */
  semPresentes?: boolean;
  semFelicitacoes?: boolean;
  categoria?: string;
}

/** Liga ao painel o que o admin aceitou. Um bloco que não se consiga montar fica como estava. */
function aplicarBlocos(original: InviteDoc, o: OpcoesMontagem, avisos: string[]): InviteDoc {
  let doc = original;
  const passo = (nome: string, fn: (d: Doc) => void) => {
    const d = new Doc(structuredClone(doc));
    try {
      fn(d);
      const erros = validateStructure(d.doc);
      if (erros.length) throw new Error(erros[0]);
      if (d.css.length) d.doc.page.customCss = [d.doc.page.customCss, ...d.css].filter(Boolean).join('\n');
      doc = d.doc;
    } catch {
      avisos.push(`Não consegui ligar ao painel: ${nome}. Ficou como no original`);
    }
  };
  const b = o.blocos ?? {};
  const existe = (d: Doc, id: string) => !!d.doc.nodes[id];
  const retirar = (d: Doc, ids: string[]) => ids.forEach((id) => { if (existe(d, id)) d.remove(id); });
  for (const par of b.declaracoes ?? []) passo('a declaração', (d) => declaracao(d, ...par));
  const p = b.programa;
  if (p) {
    passo('o programa', (d) => {
      // cartões com fotografia: com uma película escura, para o texto se ler
      const novas = new Set(Object.values(o.fotos ?? {}));
      const fundos = p.sai.filter((id) => existe(d, id)).flatMap((id) => { const bg = d.get(id).style.desktop.background; return bg?.kind === 'image' && novas.has(bg.src) ? [bg.src] : []; });
      const amostras = Object.fromEntries(Object.entries(p.amostras).filter(([, id]) => existe(d, id))) as ConfigPrograma['amostras'];
      programa(d, { ...p, amostras, ...(p.amostras.item && fundos.length ? { fotosItem: [...new Set(fundos)] } : {}), icones: p.icones?.filter(([, id]) => existe(d, id)), sai: p.sai.filter((id) => existe(d, id)) });
      // no sítio do primeiro momento, não no fim do contentor
      const lista = d.get<'container'>(p.em).children;
      const antes = (original.nodes[p.em] as { children: string[] }).children;
      const at = antes.slice(0, antes.indexOf(p.sai[0])).filter((id) => lista.includes(id)).length;
      lista.splice(lista.indexOf('eprograma'), 1);
      lista.splice(at, 0, 'eprograma');
      const sec = doc.root.find((r) => { const n = doc.nodes[r]; return n.type === 'section' && contem(doc, r, p.em); });
      if (sec && !doc.root.some((r) => { const n = doc.nodes[r]; return n.type === 'section' && n.props.anchor === 'evento'; })) {
        const s = d.get<'section'>(sec);
        s.props.anchor ??= 'evento';
      }
    });
  }
  if (b.presentes && !o.semPresentes) passo('os presentes', (d) => presentes(d, b.presentes!));
  if (b.presentes && o.semPresentes) {
    passo('retirar os presentes', (d) => retirar(d, [...(b.presentes!.botoes ?? []).map((x) => x.no), ...(b.presentes!.contas?.sai ?? [])]));
    avisos.push('O pacote não inclui presentes: retirei-os, confirme se ficou algum título sozinho');
  }
  const semLivro = !Object.values(doc.nodes).some((n) => n.type === 'guestbook');
  if (b.felicitacoes?.length) {
    if (o.semFelicitacoes || !semLivro) { if (o.semFelicitacoes) passo('retirar as felicitações', (d) => retirar(d, b.felicitacoes!)); } else passo('as felicitações', (d) => felicitacoes(d, b.felicitacoes!));
  }
  if (o.semFelicitacoes && !semLivro) {
    passo('retirar as felicitações', (d) => retirar(d, Object.values(d.doc.nodes).filter((n) => n.type === 'guestbook').map((n) => n.id)));
    avisos.push('O pacote não inclui felicitações: retirei-as, confirme se ficou algum título sozinho');
  }
  if (b.rsvp) {
    passo('a confirmação de presença', (d) => {
      d.insert(no('ersvp', 'rsvp', { variant: 'inline', title: '{{convidado.nome}}' }, { desktop: { width: '100%', maxWidth: 520 } }), { after: b.rsvp! });
      d.css.push(rsvpCss('.inv-n-ersvp', ''));
    });
  }
  // os textos da janela dos presentes são os dos casamentos
  if (o.categoria && o.categoria !== 'Casamento') {
    for (const n of Object.values(doc.nodes)) if (n.type === 'gifts' && n.props.popupTitle === 'Presente de Casamento') n.props.popupTitle = 'Presente';
  }
  return doc;
}

const contem = (doc: InviteDoc, id: string, alvo: string): boolean => {
  if (id === alvo) return true;
  const n = doc.nodes[id];
  return !!n && 'children' in n && n.children.some((c) => contem(doc, c, alvo));
};

export interface Rascunho { doc: InviteDoc; avisos: string[]; anonimizado: AnonymizeReport }

export function montarRascunho(a: Analise, o: OpcoesMontagem): Rascunho {
  const avisos: string[] = [];
  const copiadas = o.copias.mapa;
  const imagens: Record<string, ImageClass> = {};
  const livres = Object.fromEntries(Object.entries(o.fotos ?? {}).filter(([u]) => !o.manter.has(u)));
  for (const { url } of a.imagens) imagens[url] = livres[url] ? 'neutra' : !o.manter.has(url) ? 'pessoal' : copiadas[url] ? 'neutra' : 'indisponivel';

  const nomes = o.nomes.map((n) => n.trim()).filter(Boolean);
  const dict = buildNameDictionary([{ title: a.pagina.post.title, doc: a.doc }], nomes);
  for (const w of PALAVRAS_COMUNS) {
    dict.generic.add(w);
    if (!nomes.some((n) => norm(n).split(/\s+/).includes(w))) { dict.names.delete(w); dict.firstNames.delete(w); }
  }
  const { doc: anonimo, report } = anonymizeDocument(a.doc, {
    dict, title: o.nome, sourceTitle: a.pagina.post.title, protagonists: nomes, images: imagens, assetMap: { ...copiadas, ...livres }, placeholders: EXEMPLO,
  });
  // a procura dos ícones faz-se pelo endereço novo
  embutirSvgs(anonimo, Object.fromEntries(Object.entries(o.copias.svgs).flatMap(([u, svg]) => [[u, svg], [copiadas[u] ?? u, svg]])));

  // a música vem do painel do cliente; a do convite importado não passa
  if (anonimo.page.music) anonimo.page.music = { source: 'evento', src: '', autoplay: true };
  anonimo.customFonts = anonimo.customFonts?.filter((f) => !/limintso\.com\/wp-content|site\.local/.test(f.src) || copiadas[f.src]);

  // o que sobra (imagens no CSS, animações): copiado, ou fora
  let texto = JSON.stringify(anonimo);
  for (const url of enderecos(anonimo).sort((x, y) => y.length - x.length)) {
    const nova = livres[url] ? livres[url] : copiadas[url] && (!IMAGEM.test(url) || o.manter.has(url)) ? copiadas[url] : IMAGEM.test(url) ? EXEMPLO.background : '';
    if (!nova) avisos.push(`Ficheiro que ficou de fora: ${url.split('.').pop()}`);
    texto = texto.split(url).join(nova);
  }
  let doc = migrateDocument(JSON.parse(texto));
  // o enquadramento à medida era o da foto original
  const novas = new Set(Object.values(livres));
  if (novas.size) {
    const d = new Doc(doc);
    for (const n of Object.values(doc.nodes)) {
      const src = Object.values(n.style).map((s) => (s?.background?.kind === 'image' ? s.background.src : '')).find((u) => novas.has(u));
      if (src && n.type !== 'image') d.foto(n.id, src);
    }
  }
  for (const n of Object.values(doc.nodes)) {
    if (n.type !== 'lottie' || n.props.src) continue;
    const pai = n.parent ? doc.nodes[n.parent] : null;
    if (pai && 'children' in pai) pai.children = pai.children.filter((c) => c !== n.id);
    delete doc.nodes[n.id];
  }

  const comuns = trocarNomesIndicados(doc, nomes);
  if (comuns.length) avisos.push(`Confirme se ainda há nomes de pessoas: ${comuns.join(', ')} também são palavras comuns`);

  doc = aplicarBlocos(doc, o, avisos);

  if (garantirAbertura(doc)) avisos.push('A capa não tinha nada que abrisse o convite: confirme o elemento escolhido');
  if (doc.root.filter((id) => { const s = doc.nodes[id]; return s.type === 'section' && s.props.cover; }).length > 1) avisos.push('Há mais do que uma capa');
  if (report.protagonistas.length === 0) avisos.push('Não encontrei os nomes dos protagonistas: confirme os textos');
  if (!report.dataEvento) avisos.push('Não encontrei a data do evento: confirme os textos');
  if (report.suspeitos.size) avisos.push(`Podem ser nomes de pessoas: ${[...report.suspeitos].slice(0, 12).join(', ')}`);
  if (report.contactos) avisos.push('Havia contactos ou contas no texto: confirme se ficou algum a zeros');
  const tipos = new Set(Object.values(doc.nodes).map((n) => n.type));
  if (!tipos.has('program')) avisos.push('O programa está escrito no texto: troque pelo bloco do programa');
  if (!tipos.has('rsvp')) avisos.push('Sem bloco de confirmação de presença');
  for (const x of a.relatorio.avisos) avisos.push(x);

  const erros = validateStructure(doc);
  if (erros.length) throw new Error(`O convite importado ficou com erros: ${erros.slice(0, 2).join('; ')}`);
  return { doc, avisos: [...new Set(avisos)], anonimizado: report };
}
