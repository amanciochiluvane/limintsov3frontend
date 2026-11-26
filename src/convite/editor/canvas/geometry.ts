// Medições na tela. Tudo em px "do convite" (sem zoom), relativos ao canto superior
// esquerdo da prancheta, salvo indicação em contrário.
import type { Frame } from '../../documento/schema';

export interface Rect { x: number; y: number; w: number; h: number }

export const nodeEl = (artboard: HTMLElement, id: string) =>
  artboard.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(id)}"]`);

/** Retângulo (alinhado aos eixos) de um elemento, em px do convite relativos à prancheta. */
export function measure(artboard: HTMLElement, el: Element, zoom: number): Rect {
  const a = artboard.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: (r.left - a.left) / zoom, y: (r.top - a.top) / zoom, w: r.width / zoom, h: r.height / zoom };
}

export function measureNode(artboard: HTMLElement, id: string, zoom: number): Rect | null {
  const el = nodeEl(artboard, id);
  return el ? measure(artboard, el, zoom) : null;
}

/** Posição (esquerda) de um frame dentro da secção, a partir da âncora. */
export function frameLeft(f: Frame, sectionWidth: number): number {
  if (f.anchorX === 'left') return f.x;
  if (f.anchorX === 'right') return sectionWidth - f.x - f.w;
  return sectionWidth / 2 + f.x - f.w / 2;
}

/** Inverso de frameLeft: grava a posição "esquerda" na âncora do frame. */
export function withLeft(f: Frame, left: number, sectionWidth: number): Frame {
  if (f.anchorX === 'left') return { ...f, x: left };
  if (f.anchorX === 'right') return { ...f, x: sectionWidth - left - f.w };
  return { ...f, x: left + f.w / 2 - sectionWidth / 2 };
}

/** Posição (topo) de um frame dentro da secção, a partir da âncora vertical. */
export function frameTop(f: Frame, sectionHeight: number): number {
  return f.anchorY === 'bottom' ? sectionHeight - f.y - f.h : f.y;
}

/** Inverso de frameTop: grava a posição "topo" na âncora vertical do frame. */
export function withTop(f: Frame, top: number, sectionHeight: number): Frame {
  return f.anchorY === 'bottom' ? { ...f, y: sectionHeight - top - f.h } : { ...f, y: top };
}

/** Caixa (não rodada) de um nó livre em coordenadas da prancheta. */
/**
 * Frame tal como aparece na tela: "largura da secção" e "altura pelo conteúdo" passam a
 * valores concretos (o que o editor precisa para mover, alinhar e desenhar a seleção).
 */
export function effectiveFrame(f: Frame, sectionWidth: number, measuredHeight?: number): Frame {
  let out = f;
  if (f.stretch) out = { ...out, anchorX: 'left', x: 0, w: sectionWidth };
  if (f.autoHeight && measuredHeight) out = { ...out, h: measuredHeight };
  return out;
}

/** Sem "largura da secção" nem "altura pelo conteúdo" (ao redimensionar à mão). */
export function fixedFrame(f: Frame): Frame {
  const { stretch: _s, autoHeight: _a, ...rest } = f;
  return rest;
}

export function frameBox(f: Frame, section: Rect): Rect {
  return { x: section.x + frameLeft(f, section.w), y: section.y + frameTop(f, section.h), w: f.w, h: f.h };
}

export const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export function rotatePoint(p: { x: number; y: number }, c: { x: number; y: number }, deg: number) {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { x: c.x + (p.x - c.x) * cos - (p.y - c.y) * sin, y: c.y + (p.x - c.x) * sin + (p.y - c.y) * cos };
}

// ─── Encaixe magnético ───────────────────────────────────────────────────────

export interface Guide { axis: 'v' | 'h'; pos: number; from: number; to: number }

/**
 * Encaixa uma caixa em movimento nas linhas candidatas (bordas e centros da secção e
 * dos outros elementos). Devolve o deslocamento a aplicar e as guias a desenhar.
 */
export function snapBox(box: Rect, targets: { v: number[]; h: number[] }, threshold: number, bounds: Rect) {
  const xs = [box.x, box.x + box.w / 2, box.x + box.w];
  const ys = [box.y, box.y + box.h / 2, box.y + box.h];
  let dx = 0, dy = 0, bestX = threshold + 1, bestY = threshold + 1;
  let gx: number | null = null, gy: number | null = null;
  for (const t of targets.v) for (const x of xs) {
    const d = t - x;
    if (Math.abs(d) < Math.abs(bestX) && Math.abs(d) <= threshold) { bestX = d; dx = d; gx = t; }
  }
  for (const t of targets.h) for (const y of ys) {
    const d = t - y;
    if (Math.abs(d) < Math.abs(bestY) && Math.abs(d) <= threshold) { bestY = d; dy = d; gy = t; }
  }
  const guides: Guide[] = [];
  if (gx !== null) guides.push({ axis: 'v', pos: gx, from: Math.min(bounds.y, box.y + dy), to: Math.max(bounds.y + bounds.h, box.y + dy + box.h) });
  if (gy !== null) guides.push({ axis: 'h', pos: gy, from: Math.min(bounds.x, box.x + dx), to: Math.max(bounds.x + bounds.w, box.x + dx + box.w) });
  return { dx, dy, guides };
}

export function snapTargets(rects: Rect[]): { v: number[]; h: number[] } {
  const v: number[] = [];
  const h: number[] = [];
  for (const r of rects) {
    v.push(r.x, r.x + r.w / 2, r.x + r.w);
    h.push(r.y, r.y + r.h / 2, r.y + r.h);
  }
  return { v, h };
}

/** Parte de um bloco (data-part) no ponto do ecrã, dentro do nó indicado. */
export function partAt(clientX: number, clientY: number, nodeId: string): string | null {
  for (const el of document.elementsFromPoint(clientX, clientY)) {
    const part = (el as HTMLElement).closest<HTMLElement>('[data-part]');
    if (part && part.closest<HTMLElement>('[data-node-id]')?.dataset.nodeId === nodeId) return part.dataset.part ?? null;
  }
  return null;
}
