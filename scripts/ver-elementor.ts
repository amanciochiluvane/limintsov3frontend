// Mostra as definições relevantes (sem ruído de plugins) de um convite do Elementor.
// Uso: npx tsx scripts/ver-elementor.ts <dump.sql.gz> <slug> [secções: 0,1,2] [profundidade]
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadWordPress } from '../src/convite/importer/wordpress';

interface El { id: string; elType: string; widgetType?: string; settings?: Record<string, unknown>; elements?: El[] }
const [dump, slug, secs = '0,1', depthArg = '4'] = process.argv.slice(2);
const wp = loadWordPress(gunzipSync(readFileSync(dump)).toString('utf8'));
const post = [...wp.posts.values()].find((p) => p.slug === slug && p.meta._elementor_data);
if (!post) throw new Error('não encontrado');
const NOISE = /^(eael_|ekit_|_?background_(video|slideshow|hover)|_mask_image|_title$|_element_id$)/;
const data = JSON.parse(post.meta._elementor_data) as El[];
const show = (el: El, d: number) => {
  const s = Object.fromEntries(Object.entries(el.settings ?? {}).filter(([k, v]) => !NOISE.test(k) && v !== '' && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && v && 'size' in v && (v as { size: unknown }).size === '')));
  console.log(`${'  '.repeat(d)}[${el.elType}${el.widgetType ? `:${el.widgetType}` : ''} ${el.id}] ${JSON.stringify(s).slice(0, 900)}`);
  if (d < Number(depthArg)) for (const c of el.elements ?? []) show(c, d + 1);
};
for (const i of secs.split(',').map(Number)) show(data[i], 0);
