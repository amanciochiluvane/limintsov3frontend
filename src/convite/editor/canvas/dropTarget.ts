// Onde largar um elemento que está a ser arrastado no fluxo (reordenar ou inserir novo).
import type { InviteDoc, NodeType } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { measure, type Rect } from './geometry';

export interface DropTarget {
  parentId: string | null; // null = raiz (secções)
  index: number;
  /** Indicador a desenhar: linha entre elementos ou caixa (contentor vazio). */
  indicator: { kind: 'line'; x: number; y: number; length: number; vertical: boolean } | { kind: 'box'; rect: Rect };
}

const isDescendant = (doc: InviteDoc, id: string, ancestor: string) => {
  let cur = doc.nodes[id];
  while (cur) {
    if (cur.id === ancestor) return true;
    cur = cur.parent ? doc.nodes[cur.parent] : (undefined as never);
  }
  return false;
};

function flexAxis(el: Element | null): 'row' | 'column' {
  if (!el) return 'column';
  const d = getComputedStyle(el).flexDirection;
  return d.startsWith('row') ? 'row' : 'column';
}

/** Elemento que contém os filhos em fluxo (o interior da secção ou o próprio contentor). */
const flowHost = (el: HTMLElement) => (el.classList.contains('inv-section') ? el.querySelector(':scope > .inv-sec-inner') : el);

/**
 * Calcula o destino a partir da posição do ponteiro (clientX/Y).
 * `dragging`: ids em arrasto (não podem ser destino nem conter o destino).
 */
export function findDropTarget(
  doc: InviteDoc,
  artboard: HTMLElement,
  zoom: number,
  clientX: number,
  clientY: number,
  dragType: NodeType,
  dragging: string[] = []
): DropTarget | null {
  // secções só se reordenam na raiz
  if (dragType === 'section') return rootTarget(doc, artboard, zoom, clientY);

  const stack = document.elementsFromPoint(clientX, clientY);
  let hit: HTMLElement | null = null;
  for (const el of stack) {
    if (!artboard.contains(el)) continue;
    const nodeEl = (el as HTMLElement).closest<HTMLElement>('[data-node-id]');
    if (!nodeEl || !artboard.contains(nodeEl)) continue;
    const id = nodeEl.dataset.nodeId!;
    if (dragging.some((d) => isDescendant(doc, id, d))) continue;
    if (doc.nodes[id]?.position === 'free') continue;
    hit = nodeEl;
    break;
  }
  if (!hit) return null;

  const hitNode = doc.nodes[hit.dataset.nodeId!];
  if (!hitNode) return null;
  const a = artboard.getBoundingClientRect();
  const px = (clientX - a.left) / zoom;
  const py = (clientY - a.top) / zoom;

  // sobre um contentor: insere dentro, na posição mais próxima entre os filhos em fluxo
  if (isContainer(hitNode)) {
    const host = flowHost(hit);
    const children = hitNode.children.filter((c) => doc.nodes[c]?.position !== 'free' && !dragging.includes(c));
    const hostRect = host ? measure(artboard, host, zoom) : measure(artboard, hit, zoom);
    if (children.length === 0) {
      return { parentId: hitNode.id, index: 0, indicator: { kind: 'box', rect: hostRect } };
    }
    return betweenChildren(doc, artboard, zoom, hitNode.id, children, flexAxis(host), px, py, hostRect);
  }

  // sobre uma folha: antes ou depois dela, no mesmo pai
  const parentId = hitNode.parent;
  if (!parentId) return null;
  const parent = doc.nodes[parentId];
  if (!parent || !isContainer(parent)) return null;
  const parentEl = artboard.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(parentId)}"]`);
  const host = parentEl ? flowHost(parentEl) : null;
  const siblings = parent.children.filter((c) => doc.nodes[c]?.position !== 'free' && !dragging.includes(c));
  const hostRect = host ? measure(artboard, host, zoom) : measure(artboard, hit, zoom);
  return betweenChildren(doc, artboard, zoom, parentId, siblings, flexAxis(host), px, py, hostRect);
}

function betweenChildren(
  doc: InviteDoc, artboard: HTMLElement, zoom: number, parentId: string, children: string[],
  axis: 'row' | 'column', px: number, py: number, hostRect: Rect
): DropTarget {
  const rects = children.map((c) => {
    const el = artboard.querySelector(`[data-node-id="${CSS.escape(c)}"]`);
    return el ? measure(artboard, el, zoom) : null;
  });
  let index = children.length;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (!r) continue;
    const mid = axis === 'row' ? r.x + r.w / 2 : r.y + r.h / 2;
    if ((axis === 'row' ? px : py) < mid) { index = i; break; }
  }
  // índice no array completo de filhos (inclui livres e o próprio arrastado)
  const all = (doc.nodes[parentId] as { children: string[] }).children;
  const realIndex = index < children.length ? all.indexOf(children[index]) : all.length;

  const before = rects[index - 1];
  const after = rects[index];
  let indicator: DropTarget['indicator'];
  if (axis === 'column') {
    const y = before && after ? (before.y + before.h + after.y) / 2 : after ? after.y - 2 : before ? before.y + before.h + 2 : hostRect.y;
    const ref = after ?? before ?? hostRect;
    indicator = { kind: 'line', x: ref.x, y, length: ref.w, vertical: false };
  } else {
    const x = before && after ? (before.x + before.w + after.x) / 2 : after ? after.x - 2 : before ? before.x + before.w + 2 : hostRect.x;
    const ref = after ?? before ?? hostRect;
    indicator = { kind: 'line', x, y: ref.y, length: ref.h, vertical: true };
  }
  return { parentId, index: realIndex, indicator };
}

function rootTarget(doc: InviteDoc, artboard: HTMLElement, zoom: number, clientY: number): DropTarget {
  const a = artboard.getBoundingClientRect();
  const py = (clientY - a.top) / zoom;
  const rects = doc.root.map((id) => {
    const el = artboard.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
    return el ? measure(artboard, el, zoom) : null;
  });
  let index = doc.root.length;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r && py < r.y + r.h / 2) { index = i; break; }
  }
  const width = artboard.offsetWidth;
  const ref = rects[index] ?? rects[index - 1];
  const y = rects[index] ? rects[index]!.y : ref ? ref.y + ref.h : 0;
  return { parentId: null, index, indicator: { kind: 'line', x: 0, y, length: width, vertical: false } };
}
