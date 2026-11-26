// Nomes legíveis das camadas: o nome dado pela pessoa ou um nome tirado do conteúdo
// ("Capa", "Programa", o início do texto), em vez de "Secção, Contentor, Secção...".
import type { InviteDoc, Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { htmlToText } from '../../documento/sanitize';
import { applyVariables, type InviteContext } from '../../documento/variables';
import { labelOf } from '../canvas/useDrag';

/** Blocos que dão nome à secção onde estão, pela ordem de importância. */
const SECTION_BY_WIDGET: [Node['type'], string][] = [
  ['rsvp', 'Confirmação'], ['program', 'Programa'], ['countdown', 'Contagem'], ['gallery', 'Galeria'],
  ['gifts', 'Presentes'], ['guestbook', 'Felicitações'], ['statements', 'Declarações'], ['map', 'Local'],
  ['calendar', 'Calendário'], ['video', 'Vídeo'],
];

const MAX = 32;
const clip = (s: string) => (s.length > MAX ? `${s.slice(0, MAX - 1).trimEnd()}…` : s);

/** Texto visível de um nó de texto, com os dados do evento no lugar das variáveis. */
export function textOf(n: Node, ctx: InviteContext): string {
  if (n.type !== 'text') return '';
  return htmlToText(applyVariables(n.props.html, ctx, 'sample'))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/\s+/g, ' ').trim();
}

function firstText(doc: InviteDoc, id: string, ctx: InviteContext, depth = 0): string {
  const n = doc.nodes[id];
  if (!n || depth > 12) return '';
  if (n.type === 'text') return textOf(n, ctx);
  if (n.type === 'button') return String((n.props as { label?: string }).label ?? '');
  if (!isContainer(n)) return '';
  for (const c of n.children) {
    const t = firstText(doc, c, ctx, depth + 1);
    if (t) return t;
  }
  return '';
}

function hasType(doc: InviteDoc, id: string, type: Node['type'], depth = 0): boolean {
  const n = doc.nodes[id];
  if (!n || depth > 12) return false;
  if (n.type === type) return true;
  return isContainer(n) && n.children.some((c) => hasType(doc, c, type, depth + 1));
}

export interface LayerName {
  /** Nome principal. */
  name: string;
  /** Pista em cinzento (o início do texto lá dentro), quando o nome é genérico. */
  hint?: string;
  /** O nome foi dado pela pessoa. */
  custom: boolean;
}

// os nomes só mudam quando o documento muda: guardam-se por versão dos nós (não a cada passagem do rato)
let cache: { nodes: InviteDoc['nodes']; root: InviteDoc['root']; ctx: InviteContext; names: Map<string, LayerName> } | null = null;

export function layerName(doc: InviteDoc, id: string, ctx: InviteContext): LayerName {
  if (!cache || cache.nodes !== doc.nodes || cache.root !== doc.root || cache.ctx !== ctx) cache = { nodes: doc.nodes, root: doc.root, ctx, names: new Map() };
  let l = cache.names.get(id);
  if (!l) { l = computeName(doc, id, ctx); cache.names.set(id, l); }
  return l;
}

function computeName(doc: InviteDoc, id: string, ctx: InviteContext): LayerName {
  const n = doc.nodes[id];
  if (!n) return { name: '', custom: false };
  if (n.name) return { name: n.name, custom: true };
  if (n.type === 'text') return { name: clip(textOf(n, ctx)) || 'Texto', custom: false };
  if (n.type === 'section') {
    const widget = SECTION_BY_WIDGET.find(([t]) => hasType(doc, id, t));
    const text = clip(firstText(doc, id, ctx));
    if (widget) return { name: widget[1], hint: text || undefined, custom: false };
    if (doc.root[0] === id) return { name: 'Capa', hint: text || undefined, custom: false };
    return text ? { name: text, custom: false } : { name: `Secção ${doc.root.indexOf(id) + 1}`, custom: false };
  }
  if (n.type === 'container') {
    const text = clip(firstText(doc, id, ctx));
    return { name: 'Contentor', hint: text || undefined, custom: false };
  }
  return { name: labelOf(n), custom: false };
}

/** Nome numa linha só (cabeçalho do inspetor, etiqueta na tela). */
export function layerTitle(doc: InviteDoc, id: string, ctx: InviteContext): string {
  return layerName(doc, id, ctx).name;
}
