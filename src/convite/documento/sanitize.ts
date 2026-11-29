// O texto rico é HTML; vem de pessoas (e de imports do Elementor), por isso só passa
// uma lista fechada de etiquetas, atributos e propriedades de estilo. Nunca scripts,
// eventos (onclick...), iframes ou URLs javascript:.

const ALLOWED_TAGS = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'SPAN', 'A', 'SUB', 'SUP', 'UL', 'OL', 'LI']);
const ALLOWED_STYLE = new Set([
  'color', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing',
  'text-decoration', 'text-transform', 'background-color', 'line-height', 'text-align',
]);
const SAFE_URL = /^(https?:|mailto:|tel:|#|\/)/i;

function cleanStyle(value: string): string {
  return value
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const i = d.indexOf(':');
      if (i < 0) return null;
      const prop = d.slice(0, i).trim().toLowerCase();
      const val = d.slice(i + 1).trim();
      if (!ALLOWED_STYLE.has(prop) || /url\(|expression|javascript:/i.test(val)) return null;
      return `${prop}: ${val}`;
    })
    .filter(Boolean)
    .join('; ');
}

function cleanNode(node: Node, doc: Document): Node[] {
  if (node.nodeType === 3) return [doc.createTextNode(node.textContent ?? '')];
  if (node.nodeType !== 1) return [];
  const el = node as Element;
  const children = Array.from(el.childNodes).flatMap((c) => cleanNode(c, doc));

  // etiqueta não permitida: mantém só o conteúdo (ex.: <div> do Elementor vira texto + <br>)
  if (!ALLOWED_TAGS.has(el.tagName)) {
    if (el.tagName === 'DIV' || el.tagName.match(/^H[1-6]$/)) children.push(doc.createElement('br'));
    if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE'].includes(el.tagName)) return [];
    return children;
  }

  const out = doc.createElement(el.tagName.toLowerCase());
  const style = el.getAttribute('style');
  if (style) {
    const s = cleanStyle(style);
    if (s) out.setAttribute('style', s);
  }
  if (el.tagName === 'A') {
    const href = el.getAttribute('href') ?? '';
    if (SAFE_URL.test(href.trim())) {
      out.setAttribute('href', href.trim());
      out.setAttribute('target', '_blank');
      out.setAttribute('rel', 'noopener noreferrer');
    }
  }
  children.forEach((c) => out.appendChild(c));
  return [out];
}

export function sanitizeHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, ''); // fora do browser: só texto
  const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const out = parsed.createElement('div');
  Array.from(parsed.body.childNodes).flatMap((c) => cleanNode(c, parsed)).forEach((c) => out.appendChild(c));
  return out.innerHTML.replace(/(<br>)+$/, '');
}

/** Texto sem formatação (para nomes nas camadas e pesquisa). */
export function htmlToText(html: string): string {
  return html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}
