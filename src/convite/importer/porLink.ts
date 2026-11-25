// Importação de um convite do WordPress a partir do link (admin): página do Elementor → rascunho
// de template. Corre no browser; o backend só vai buscar a página e copiar os ficheiros.
//
// Regra de privacidade: nenhuma imagem do convite entra no template sem o admin dizer que é
// decoração. O que não for escolhido fica com a fotografia de exemplo.
import { migrateDocument } from '../documento/migrations';
import { validateStructure, type InviteDoc, type Node } from '../documento/schema';
import { anonymizeDocument, buildNameDictionary, norm, type AnonymizeReport, type ImageClass } from './anonymize';
import { convertElementorPage, type ImportReport } from './elementor/convert';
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
}

export interface Rascunho { doc: InviteDoc; avisos: string[]; anonimizado: AnonymizeReport }

export function montarRascunho(a: Analise, o: OpcoesMontagem): Rascunho {
  const avisos: string[] = [];
  const copiadas = o.copias.mapa;
  const imagens: Record<string, ImageClass> = {};
  for (const { url } of a.imagens) imagens[url] = !o.manter.has(url) ? 'pessoal' : copiadas[url] ? 'neutra' : 'indisponivel';

  const nomes = o.nomes.map((n) => n.trim()).filter(Boolean);
  const dict = buildNameDictionary([{ title: a.pagina.post.title, doc: a.doc }], nomes);
  for (const w of PALAVRAS_COMUNS) {
    dict.generic.add(w);
    if (!nomes.some((n) => norm(n).split(/\s+/).includes(w))) { dict.names.delete(w); dict.firstNames.delete(w); }
  }
  const { doc: anonimo, report } = anonymizeDocument(a.doc, {
    dict, title: o.nome, sourceTitle: a.pagina.post.title, protagonists: nomes, images: imagens, assetMap: copiadas, placeholders: EXEMPLO,
  });
  // a procura dos ícones faz-se pelo endereço novo
  embutirSvgs(anonimo, Object.fromEntries(Object.entries(o.copias.svgs).flatMap(([u, svg]) => [[u, svg], [copiadas[u] ?? u, svg]])));

  // a música vem do painel do cliente; a do convite importado não passa
  if (anonimo.page.music) anonimo.page.music = { source: 'evento', src: '', autoplay: true };
  anonimo.customFonts = anonimo.customFonts?.filter((f) => !/limintso\.com\/wp-content|site\.local/.test(f.src) || copiadas[f.src]);

  // o que sobra (imagens no CSS, animações): copiado, ou fora
  let texto = JSON.stringify(anonimo);
  for (const url of enderecos(anonimo).sort((x, y) => y.length - x.length)) {
    const nova = copiadas[url] && (!IMAGEM.test(url) || o.manter.has(url)) ? copiadas[url] : IMAGEM.test(url) ? EXEMPLO.background : '';
    if (!nova) avisos.push(`Ficheiro que ficou de fora: ${url.split('.').pop()}`);
    texto = texto.split(url).join(nova);
  }
  const doc = migrateDocument(JSON.parse(texto));
  for (const n of Object.values(doc.nodes)) {
    if (n.type !== 'lottie' || n.props.src) continue;
    const pai = n.parent ? doc.nodes[n.parent] : null;
    if (pai && 'children' in pai) pai.children = pai.children.filter((c) => c !== n.id);
    delete doc.nodes[n.id];
  }

  const comuns = trocarNomesIndicados(doc, nomes);
  if (comuns.length) avisos.push(`Confirme se ainda há nomes de pessoas: ${comuns.join(', ')} também são palavras comuns`);

  if (garantirAbertura(doc)) avisos.push('A capa não tinha nada que abrisse o convite: confirme o elemento escolhido');
  if (doc.root.filter((id) => { const s = doc.nodes[id]; return s.type === 'section' && s.props.cover; }).length > 1) avisos.push('Há mais do que uma capa');
  if (report.protagonistas.length === 0) avisos.push('Não encontrei os nomes dos protagonistas: confirme os textos');
  if (!report.dataEvento) avisos.push('Não encontrei a data do evento: confirme os textos');
  if (report.suspeitos.size) avisos.push(`Podem ser nomes de pessoas: ${[...report.suspeitos].slice(0, 12).join(', ')}`);
  if (report.contactos) avisos.push('Havia contactos ou contas no texto (ficaram a zeros): troque pelo bloco de presentes');
  const tipos = new Set(Object.values(doc.nodes).map((n) => n.type));
  if (!tipos.has('program')) avisos.push('O programa está escrito no texto: troque pelo bloco do programa');
  if (!tipos.has('rsvp')) avisos.push('Sem bloco de confirmação de presença');
  for (const x of a.relatorio.avisos) avisos.push(x);

  const erros = validateStructure(doc);
  if (erros.length) throw new Error(`O convite importado ficou com erros: ${erros.slice(0, 2).join('; ')}`);
  return { doc, avisos: [...new Set(avisos)], anonimizado: report };
}
