// SVG inline das decorações: limpeza (sem scripts nem eventos) e troca de cores.

const FORBIDDEN = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'use']);

export function sanitizeSvg(svg: string): string {
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length) return '';
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (FORBIDDEN.has(child.nodeName.toLowerCase())) child.remove();
      else walk(child);
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on') || ((name === 'href' || name === 'xlink:href') && !value.startsWith('#') && !value.startsWith('data:image/'))) {
        el.removeAttribute(attr.name);
      }
    }
  };
  walk(root);
  root.setAttribute('preserveAspectRatio', root.getAttribute('preserveAspectRatio') ?? 'xMidYMid meet');
  root.removeAttribute('width');
  root.removeAttribute('height');
  return new XMLSerializer().serializeToString(root);
}

const COLOR_RE = /#(?:[0-9a-f]{3}){1,2}\b|rgba?\([^)]*\)/gi;

/** Cores distintas usadas num SVG (para o painel "cores da decoração"). */
export function svgColors(svg: string): string[] {
  const found = new Set<string>();
  for (const m of svg.matchAll(COLOR_RE)) found.add(normalize(m[0]));
  return [...found].filter((c) => c !== '#ffffff00');
}

function normalize(c: string): string {
  const lc = c.toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(lc)) return `#${lc[1]}${lc[1]}${lc[2]}${lc[2]}${lc[3]}${lc[3]}`;
  return lc.replace(/\s+/g, '');
}

/** Aplica a troca de cores (original → nova). Aceita "$primary" como destino. */
export function recolorSvg(svg: string, colors: Record<string, string> | undefined): string {
  if (!colors || Object.keys(colors).length === 0) return svg;
  return svg.replace(COLOR_RE, (m) => {
    const target = colors[normalize(m)];
    if (!target) return m;
    return target.startsWith('$') ? `var(--inv-c-${target.slice(1)})` : target;
  });
}
