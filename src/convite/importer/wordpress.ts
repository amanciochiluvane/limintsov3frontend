// Modelo dos dados do WordPress necessários para importar convites do Elementor.
import { parseInserts, rowsAsObjects, type SqlValue } from './sqlDump';

export interface WpPost {
  id: number;
  title: string;
  slug: string;
  type: string;
  status: string;
  modified: string;
  guid: string;
  meta: Record<string, string>;
}

export interface WordPressData {
  siteUrl: string;
  posts: Map<number, WpPost>;
  /** id do anexo → URL pública da imagem */
  attachments: Map<number, string>;
  /** id do anexo → dimensões originais (para manter a proporção das decorações) */
  attachmentSizes: Map<number, { w: number; h: number }>;
  /** URL antigo (ex.: de um ambiente local) → id do anexo, pelo caminho em /uploads/ */
  attachmentByPath: Map<string, number>;
  /** Fontes carregadas no Elementor: família → ficheiros */
  customFonts: Map<string, { url: string; weight: string; style: 'normal' | 'italic' }[]>;
  options: Record<string, string>;
  /** Definições globais do Elementor (cores, tipografia), do "kit" ativo */
  kit: Record<string, unknown> | null;
}

const str = (v: SqlValue) => (v == null ? '' : String(v));

export function loadWordPress(sql: string, fontsSql = ''): WordPressData {
  const tables = parseInserts(sql, ['wp_posts', 'wp_postmeta', 'wp_options']);
  const posts = new Map<number, WpPost>();
  for (const r of rowsAsObjects(sql, 'wp_posts', tables.get('wp_posts') ?? [])) {
    posts.set(Number(r.ID), {
      id: Number(r.ID),
      title: str(r.post_title),
      slug: str(r.post_name),
      type: str(r.post_type),
      status: str(r.post_status),
      modified: str(r.post_modified),
      guid: str(r.guid),
      meta: {},
    });
  }
  for (const r of rowsAsObjects(sql, 'wp_postmeta', tables.get('wp_postmeta') ?? [])) {
    const p = posts.get(Number(r.post_id));
    if (p && r.meta_key) p.meta[str(r.meta_key)] = str(r.meta_value);
  }

  const options: Record<string, string> = {};
  for (const r of rowsAsObjects(sql, 'wp_options', tables.get('wp_options') ?? [])) options[str(r.option_name)] = str(r.option_value);
  const siteUrl = (options.siteurl || options.home || '').replace(/\/+$/, '');

  const attachments = new Map<number, string>();
  const attachmentSizes = new Map<number, { w: number; h: number }>();
  const attachmentByPath = new Map<string, number>();
  for (const p of posts.values()) {
    if (p.type !== 'attachment') continue;
    const file = p.meta._wp_attached_file;
    attachments.set(p.id, file ? `${siteUrl}/wp-content/uploads/${file}` : p.guid);
    if (file) attachmentByPath.set(file, p.id);
    const meta = p.meta._wp_attachment_metadata ? parsePhpOrJson(p.meta._wp_attachment_metadata) : null;
    const w = Number(meta?.width), h = Number(meta?.height);
    if (w > 0 && h > 0) attachmentSizes.set(p.id, { w, h });
  }

  // ficheiros das fontes personalizadas (exportados à parte: só o wp_postmeta, sem CREATE TABLE)
  const customFonts = new Map<string, { url: string; weight: string; style: 'normal' | 'italic' }[]>();
  if (fontsSql) {
    for (const r of parseInserts(fontsSql, ['wp_postmeta']).get('wp_postmeta') ?? []) {
      const [, postId, key, value] = r;
      if (key !== 'elementor_font_files') continue;
      const post = posts.get(Number(postId));
      const files = parsePhpOrJson(String(value ?? '')) as unknown as Record<string, unknown>[] | null;
      if (!post || !Array.isArray(files)) continue;
      const list = files.map((f) => {
        // prefere woff2 > woff > ttf > otf
        const url = ['woff2', 'woff', 'ttf', 'otf'].map((k) => (f[k] as { url?: string } | undefined)?.url).find((u) => u);
        return url ? { url, weight: String(f.font_weight || '400').replace('normal', '400').replace('bold', '700'), style: (f.font_style === 'italic' ? 'italic' : 'normal') as 'normal' | 'italic' } : null;
      }).filter((x): x is { url: string; weight: string; style: 'normal' | 'italic' } => !!x);
      if (list.length) customFonts.set(post.title, list);
    }
  }

  let kit: Record<string, unknown> | null = null;
  const kitId = Number(options.elementor_active_kit);
  const kitSettings = kitId ? posts.get(kitId)?.meta._elementor_page_settings : undefined;
  if (kitSettings) kit = parsePhpOrJson(kitSettings);

  return { siteUrl, posts, attachments, attachmentSizes, attachmentByPath, customFonts, options, kit };
}

/**
 * O WordPress guarda alguns metadados serializados em PHP (a:2:{s:3:"foo";...}).
 * Converte o subconjunto usado pelo Elementor (arrays, strings, números, booleanos, null).
 */
export function parsePhpOrJson(value: string): Record<string, unknown> | null {
  const v = value.trim();
  if (v.startsWith('{') || v.startsWith('[')) {
    try { return JSON.parse(v); } catch { return null; }
  }
  try {
    const { value: parsed } = unserialize(v, 0);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function unserialize(s: string, i: number): { value: unknown; end: number } {
  const type = s[i];
  if (type === 'N') return { value: null, end: i + 2 };
  if (type === 'b') return { value: s[i + 2] === '1', end: s.indexOf(';', i) + 1 };
  if (type === 'i' || type === 'd') {
    const end = s.indexOf(';', i);
    return { value: Number(s.slice(i + 2, end)), end: end + 1 };
  }
  if (type === 's') {
    const colon = s.indexOf(':', i + 2);
    const len = Number(s.slice(i + 2, colon));
    // o comprimento é em bytes (UTF-8): avança carácter a carácter até perfazer os bytes
    let j = colon + 2;
    let bytes = 0;
    while (bytes < len) {
      const cp = s.codePointAt(j)!;
      bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
      j += cp > 0xffff ? 2 : 1;
    }
    return { value: s.slice(colon + 2, j), end: j + 2 };
  }
  if (type === 'a') {
    const colon = s.indexOf(':', i + 2);
    const count = Number(s.slice(i + 2, colon));
    let j = colon + 2; // depois de ":{"
    const obj: Record<string, unknown> = {};
    let isList = true;
    for (let k = 0; k < count; k++) {
      const key = unserialize(s, j);
      const val = unserialize(s, key.end);
      if (key.value !== k) isList = false;
      obj[String(key.value)] = val.value;
      j = val.end;
    }
    return { value: isList ? Object.values(obj) : obj, end: j + 1 };
  }
  throw new Error(`Tipo PHP não suportado: ${type} na posição ${i}`);
}

/** Convites: páginas com dados do Elementor e em layout de tela inteira. */
export function invitePages(wp: WordPressData): WpPost[] {
  return [...wp.posts.values()].filter((p) => p.meta._elementor_data && p.meta._elementor_data !== '[]' && (p.type === 'page' || p.type === 'elementor_library'));
}
