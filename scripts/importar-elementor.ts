// Converte os convites do Elementor (dump do WordPress) em documentos do editor.
// Uso: npx tsx scripts/importar-elementor.ts <dump.sql.gz> <fontes.sql> <pasta-saida> [limite]
// Escreve <pasta>/<wpId>-<slug>.json (documento + metadados) e <pasta>/_relatorio.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { migrateDocument } from '../src/convite/documento/migrations';
import { convertElementorPage, type ImportReport } from '../src/convite/importer/elementor/convert';
import { invitePages, loadWordPress } from '../src/convite/importer/wordpress';

const [dumpPath, fontsPath, outDir, limitArg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
// --mapa=<ficheiro>: ficheiros copiados para o nosso armazenamento (URL WordPress → URL novo)
const mapArg = process.argv.find((a) => a.startsWith('--mapa='))?.slice('--mapa='.length);
const assetMap: Record<string, string> = mapArg ? JSON.parse(readFileSync(mapArg, 'utf8')) : {};
mkdirSync(outDir, { recursive: true });

const wp = loadWordPress(gunzipSync(readFileSync(dumpPath)).toString('utf8'), readFileSync(fontsPath, 'utf8'));

// convites: páginas em "tela inteira" (o layout dos convites), sem as do lixo nem as de administração
const pages = invitePages(wp)
  .filter((p) => p.type === 'page' && p.meta._wp_page_template === 'elementor_canvas' && p.status !== 'trash')
  .filter((p) => !/ninja_tables/.test(p.meta._elementor_data))
  .slice(0, limitArg ? Number(limitArg) : undefined);

const CATEGORIES: [RegExp, string][] = [
  [/wedding|casamento|matrimon|boda|lobolo/i, 'Casamento'],
  [/noivado|engagement|pedido/i, 'Noivado'],
  [/cha[-_ ]?(de[-_ ])?(panela|bebe|bebé|lingerie)|cha-da|bridal|baby[-_ ]?shower/i, 'Chá'],
  [/anivers|birthday|bday|\d+th|\d+anos|years/i, 'Aniversário'],
  [/gradua|formatura/i, 'Graduação'],
  [/batiz|baptis|crisma/i, 'Batizado'],
  [/confer|lancamento|lançamento|workshop|summit|gala|forum|corporat|empresa/i, 'Corporativo'],
];
const categoryOf = (slug: string, title: string) => CATEGORIES.find(([re]) => re.test(`${slug} ${title}`))?.[1] ?? 'Outro';

const summary = {
  total: pages.length,
  convertidos: 0,
  falhas: [] as { wpId: number; slug: string; erro: string; detalhes?: string[] }[],
  porCategoria: {} as Record<string, number>,
  widgetsConvertidos: {} as Record<string, number>,
  ignorados: {} as Record<string, number>,
  avisos: {} as Record<string, number>,
  fontesPersonalizadas: {} as Record<string, number>,
  comMusica: 0,
  nosMedio: 0,
};
const add = (m: Record<string, number>, k: string, n = 1) => { m[k] = (m[k] ?? 0) + n; };
const reports: ImportReport[] = [];

for (const post of pages) {
  try {
    const { doc, report } = convertElementorPage(post, wp, { assetMap });
    migrateDocument(JSON.parse(JSON.stringify(doc))); // mesma validação que o editor aplica ao abrir
    const categoria = categoryOf(post.slug, post.title);
    writeFileSync(join(outDir, `${post.id}-${post.slug}.json`), JSON.stringify({
      origem: 'elementor', wpId: post.id, slug: post.slug, titulo: post.title, estado: post.status, modificado: post.modified,
      url: `${wp.siteUrl}/${post.slug}/`, categoria, relatorio: report, documento: doc,
    }));
    summary.convertidos++;
    add(summary.porCategoria, categoria);
    for (const [k, v] of Object.entries(report.convertidos)) add(summary.widgetsConvertidos, k, v);
    for (const [k, v] of Object.entries(report.ignorados)) add(summary.ignorados, k, v);
    for (const a of report.avisos) add(summary.avisos, a.replace(/\b[0-9a-f]{6,8}\b/g, '…'));
    for (const f of report.fontesPersonalizadas) add(summary.fontesPersonalizadas, f);
    if (report.musica) summary.comMusica++;
    summary.nosMedio += report.nos;
    reports.push(report);
  } catch (e) {
    const err = e as Error & { issues?: string[] };
    summary.falhas.push({ wpId: post.id, slug: post.slug, erro: err.message, detalhes: err.issues?.slice(0, 5) });
  }
}
summary.nosMedio = Math.round(summary.nosMedio / Math.max(1, summary.convertidos));
writeFileSync(join(outDir, '_relatorio.json'), JSON.stringify({ ...summary, porConvite: reports }, null, 2));

const sorted = (m: Record<string, number>) => Object.entries(m).sort((a, b) => b[1] - a[1]);
console.log(`convites: ${summary.total} | convertidos: ${summary.convertidos} | falhas: ${summary.falhas.length} | nós por convite (média): ${summary.nosMedio} | com música: ${summary.comMusica}`);
console.log('por categoria:', summary.porCategoria);
console.log('ignorados:'); for (const [k, v] of sorted(summary.ignorados).slice(0, 20)) console.log(`  ${String(v).padStart(5)}  ${k}`);
console.log('avisos:'); for (const [k, v] of sorted(summary.avisos).slice(0, 8)) console.log(`  ${String(v).padStart(5)}  ${k}`);
console.log('fontes personalizadas usadas:', sorted(summary.fontesPersonalizadas).map(([k, v]) => `${k} (${v})`).join(', '));
for (const f of summary.falhas.slice(0, 8)) console.log('FALHA', f.wpId, f.slug, f.erro, f.detalhes ?? '');
