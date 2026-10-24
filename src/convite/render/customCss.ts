// CSS adicional do convite (vindo do Elementor ou escrito pela equipa): fica preso ao convite
// (.inv-root) e sem nada que carregue código ou recursos de fora.
//
//  - "html", "body", ":root" e "selector" (do Elementor) passam a ser o próprio convite;
//  - os outros seletores ficam dentro do convite (".inv-root .x");
//  - @media/@supports/@container mantêm-se (com o interior tratado), @keyframes passam como estão;
//  - @import, @charset, @namespace e outros @ saem; url() só com https: ou data:image/.

const ROOT_TOKEN = /^(?:html|body|:root|selector)((?:[.#][\w-]+|\[[^\]]*\])*)((?:::?[\w-]+(?:\([^)]*\))?)*)/i;
const NESTED_AT = /^@(media|supports|container)\b/i;
const KEEP_AT = /^@(-webkit-)?keyframes\b/i;
const BAD_VALUE = /expression\s*\(|javascript:|vbscript:|-moz-binding|behavior\s*:|@import/i;

/** Uma lista de seletores, cada um preso ao âmbito. */
export function scopeSelector(list: string, scope: string): string {
  return splitTop(list, ',')
    .map((raw) => {
      let sel = raw.trim();
      if (!sel) return '';
      let head = '';
      // "html body.x::before .y" → âmbito + pseudo-elementos, e o resto por baixo
      for (let m = sel.match(ROOT_TOKEN); m && (m[0].length === sel.length || /^[\s>+~]/.test(sel.slice(m[0].length))); m = sel.match(ROOT_TOKEN)) {
        head = scope + m[2];
        sel = sel.slice(m[0].length).replace(/^\s*>?\s*/, '');
        if (!sel) return head;
      }
      return head ? `${head} ${sel}` : `${scope} ${sel}`;
    })
    .filter(Boolean)
    .join(',');
}

/** Declarações sem valores perigosos; url() só para https e imagens embutidas. */
function cleanDeclarations(body: string): string {
  return splitTop(body, ';')
    .map((d) => d.trim())
    .filter((d) => {
      if (!d || !d.includes(':') || BAD_VALUE.test(d)) return false;
      const urls = [...d.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)].map((m) => m[2].trim());
      return urls.every((u) => /^https:\/\//i.test(u) || /^data:image\//i.test(u));
    })
    .join(';');
}

/** Folha de estilo presa ao âmbito; o que não se consegue ler é descartado. */
export function scopeCss(css: string | undefined, scope = '.inv-root'): string {
  if (!css) return '';
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<\/?\s*style[^>]*>/gi, '').replace(/</g, '');
  return walk(src, scope);
}

function walk(src: string, scope: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const open = indexOutsideStrings(src, '{', i);
    const semi = indexOutsideStrings(src, ';', i);
    // instrução sem bloco (ex.: @import url(...);) → sai
    if (semi !== -1 && (open === -1 || semi < open)) { i = semi + 1; continue; }
    if (open === -1) break;
    const prelude = src.slice(i, open).trim();
    const close = matchingBrace(src, open);
    if (close === -1) break; // bloco por fechar: o resto não se aproveita
    const body = src.slice(open + 1, close);
    i = close + 1;
    if (!prelude) continue;
    if (prelude.startsWith('@')) {
      if (NESTED_AT.test(prelude)) {
        const inner = walk(body, scope);
        if (inner) out += `${prelude}{${inner}}`;
      } else if (KEEP_AT.test(prelude) && !BAD_VALUE.test(body)) {
        out += `${prelude}{${body}}`;
      }
      continue;
    }
    const decls = cleanDeclarations(body);
    const selector = scopeSelector(prelude, scope);
    if (decls && selector) out += `${selector}{${decls}}`;
  }
  return out;
}

function matchingBrace(s: string, open: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return -1;
}

function indexOutsideStrings(s: string, ch: string, from: number): number {
  let quote: string | null = null;
  let paren = 0;
  for (let i = from; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(') paren++;
    else if (c === ')') paren = Math.max(0, paren - 1);
    else if (c === ch && paren === 0) return i;
  }
  return -1;
}

/** Divide no separador ao nível de topo (fora de parênteses, colchetes e aspas). */
function splitTop(s: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === sep && depth === 0) { parts.push(s.slice(start, i)); start = i + 1; }
  }
  parts.push(s.slice(start));
  return parts;
}

/** Classes escritas à mão: só nomes válidos. */
export function cleanClassName(value: string | undefined): string {
  return (value ?? '').split(/\s+/).filter((c) => /^-?[A-Za-z_][\w-]*$/.test(c)).join(' ');
}
