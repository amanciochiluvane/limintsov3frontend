// Análise do dump do WordPress: que widgets e definições do Elementor os convites usam.
// Uso: npx tsx scripts/analisar-elementor.ts <dump.sql.gz> <saida.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { invitePages, loadWordPress } from '../src/convite/importer/wordpress';

const [dumpPath, outPath] = process.argv.slice(2);
const sql = gunzipSync(readFileSync(dumpPath)).toString('utf8');
const wp = loadWordPress(sql);
const pages = invitePages(wp);

const count = <K,>(m: Map<K, number>, k: K, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
const byType = new Map<string, number>();
const byTemplate = new Map<string, number>();
const elTypes = new Map<string, number>();
const widgets = new Map<string, number>();
const widgetPages = new Map<string, Set<number>>();
const settingKeys = new Map<string, Map<string, number>>();
const pageSettingKeys = new Map<string, number>();
let parseErrors = 0;
let maxDepth = 0;

interface El { elType: string; widgetType?: string; settings?: Record<string, unknown>; elements?: El[] }

const walk = (els: El[], pageId: number, depth: number) => {
  maxDepth = Math.max(maxDepth, depth);
  for (const el of els) {
    count(elTypes, el.elType);
    if (el.elType === 'widget' && el.widgetType) {
      count(widgets, el.widgetType);
      (widgetPages.get(el.widgetType) ?? widgetPages.set(el.widgetType, new Set()).get(el.widgetType)!).add(pageId);
    }
    const key = el.elType === 'widget' ? `widget:${el.widgetType}` : el.elType;
    const sk = settingKeys.get(key) ?? settingKeys.set(key, new Map()).get(key)!;
    for (const k of Object.keys(el.settings ?? {})) count(sk, k.replace(/_(tablet|mobile|laptop|widescreen|mobile_extra|tablet_extra)$/, '_*'));
    if (el.elements?.length) walk(el.elements, pageId, depth + 1);
  }
};

for (const p of pages) {
  count(byType, `${p.type}/${p.status}`);
  count(byTemplate, p.meta._wp_page_template || '(nenhum)');
  try {
    walk(JSON.parse(p.meta._elementor_data) as El[], p.id, 1);
  } catch {
    parseErrors++;
  }
  const ps = p.meta._elementor_page_settings;
  if (ps) {
    const m = ps.match(/s:\d+:"([a-z_]+)"/g) ?? [];
    for (const k of new Set(m.map((x) => x.replace(/s:\d+:"|"/g, '')))) count(pageSettingKeys, k);
  }
}

const top = (m: Map<string, number>, n = 50) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
const report = {
  site: wp.siteUrl,
  totalPostsComElementor: pages.length,
  anexos: wp.attachments.size,
  porTipoEstado: Object.fromEntries(top(byType)),
  porTemplateWp: Object.fromEntries(top(byTemplate)),
  errosJson: parseErrors,
  profundidadeMax: maxDepth,
  elTypes: Object.fromEntries(top(elTypes)),
  widgets: top(widgets, 80).map(([w, n]) => ({ widget: w, usos: n, paginas: widgetPages.get(w)!.size })),
  definicoesPorTipo: Object.fromEntries([...settingKeys.entries()].filter(([k]) => !k.startsWith('widget:') || (widgets.get(k.slice(7)) ?? 0) > 30).map(([k, m]) => [k, Object.fromEntries(top(m, 40))])),
  definicoesDePagina: Object.fromEntries(top(pageSettingKeys, 40)),
  kit: wp.kit ? {
    chaves: Object.keys(wp.kit).slice(0, 80),
    system_colors: wp.kit.system_colors,
    custom_colors: (wp.kit.custom_colors as unknown[] | undefined)?.slice(0, 20),
    system_typography: wp.kit.system_typography,
  } : null,
};
writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log(`site: ${report.site}`);
console.log(`posts com Elementor: ${pages.length} | anexos: ${wp.attachments.size} | erros JSON: ${parseErrors} | profundidade máx.: ${maxDepth}`);
console.log('tipo/estado:', report.porTipoEstado);
console.log('template WP:', report.porTemplateWp);
console.log('elTypes:', report.elTypes);
console.log('widgets (usos / páginas):');
for (const w of report.widgets.slice(0, 45)) console.log(`  ${w.widget.padEnd(32)} ${String(w.usos).padStart(6)} ${String(w.paginas).padStart(5)}`);
console.log('kit:', wp.kit ? Object.keys(wp.kit).length + ' chaves' : 'não encontrado');
