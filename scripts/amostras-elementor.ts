// Amostras do conteúdo de widgets específicos e a árvore de um convite típico.
// Uso: npx tsx scripts/amostras-elementor.ts <dump.sql.gz>
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { invitePages, loadWordPress } from '../src/convite/importer/wordpress';

interface El { id: string; elType: string; widgetType?: string; settings?: Record<string, unknown>; elements?: El[]; isInner?: boolean }

const sql = gunzipSync(readFileSync(process.argv[2])).toString('utf8');
const wp = loadWordPress(sql);
const pages = invitePages(wp).filter((p) => p.type === 'page' && p.status === 'publish' && p.meta._wp_page_template === 'elementor_canvas');

const NOISE = /^(eael_|ekit_|_?background_(video|slideshow|hover)|_mask_image)/;
const clean = (s: Record<string, unknown> = {}) =>
  Object.fromEntries(Object.entries(s).filter(([k, v]) => !NOISE.test(k) && v !== '' && !(Array.isArray(v) && v.length === 0)));

const htmlKinds = new Map<string, number>();
const samples: Record<string, unknown[]> = {};
const want = new Set(['html', 'lottie', 'pp-formidable-forms', 'nested-accordion', 'eael-post-grid', 'call-to-action', 'blockquote', 'shortcode', 'gallery', 'countdown', 'social-icons']);

const walk = (els: El[], pageSlug: string) => {
  for (const el of els) {
    if (el.elType === 'widget' && el.widgetType && want.has(el.widgetType)) {
      const list = (samples[el.widgetType] ??= []);
      if (list.length < 2) list.push({ page: pageSlug, settings: clean(el.settings) });
      if (el.widgetType === 'html') {
        const h = String(el.settings?.html ?? '');
        const kind = /<audio|\.mp3|music|musica/i.test(h) ? 'audio/música'
          : /<script/i.test(h) ? 'script'
          : /<style/i.test(h) ? 'style'
          : /<iframe/i.test(h) ? 'iframe'
          : /<svg/i.test(h) ? 'svg'
          : /<img/i.test(h) ? 'img'
          : 'outro';
        htmlKinds.set(kind, (htmlKinds.get(kind) ?? 0) + 1);
        const key = `html:${kind}`;
        const l2 = (samples[key] ??= []);
        if (l2.length < 2) l2.push({ page: pageSlug, html: h.slice(0, 600) });
      }
    }
    if (el.elements) walk(el.elements, pageSlug);
  }
};
for (const p of pages) walk(JSON.parse(p.meta._elementor_data), p.slug);

console.log('tipos de HTML:', Object.fromEntries(htmlKinds));
for (const [k, v] of Object.entries(samples)) console.log(`\n### ${k}\n${JSON.stringify(v, null, 1).slice(0, 1800)}`);

// árvore de um convite recente
const recent = [...pages].sort((a, b) => b.modified.localeCompare(a.modified))[3];
console.log(`\n### árvore de ${recent.slug} (${recent.modified})`);
const tree = (els: El[], d: number) => {
  for (const el of els) {
    const s = el.settings ?? {};
    const label = el.elType === 'widget'
      ? `${el.widgetType}${s.title ? ` "${String(s.title).slice(0, 40)}"` : ''}${s.editor ? ` "${String(s.editor).replace(/<[^>]+>/g, '').slice(0, 40)}"` : ''}`
      : `${el.elType}${s.flex_direction ? ` dir=${s.flex_direction}` : ''}${s.content_width ? ` ${s.content_width}` : ''}${s.background_image ? ' [bg-img]' : ''}${s._position ? ` pos=${s._position}` : ''}`;
    const pos = s._position ? ` pos=${s._position}` : '';
    console.log(`${'  '.repeat(d)}${label}${el.elType === 'widget' ? pos : ''}`);
    if (el.elements && d < 6) tree(el.elements, d + 1);
  }
};
tree(JSON.parse(recent.meta._elementor_data), 0);
console.log('\npage settings:', JSON.stringify(recent.meta._elementor_page_settings ?? '').slice(0, 800));
