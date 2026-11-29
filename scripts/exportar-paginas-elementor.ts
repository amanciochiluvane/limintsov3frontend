// Exporta as páginas da cópia do WordPress no formato do plugin de importação
// (backend/wordpress/limintso-importador.php), para importar por link sem o plugin instalado.
// Uso: npx tsx scripts/exportar-paginas-elementor.ts <dump.sql.gz> <fontes.sql> <pasta-saida>
// No backend: WP_PAGINAS_DIR=<pasta-saida>. A pasta tem dados de clientes: não vai para o repositório.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { invitePages, loadWordPress, parsePhpOrJson } from '../src/convite/importer/wordpress';

const [dump, fontes, saida] = process.argv.slice(2);
if (!saida) throw new Error('Uso: npx tsx scripts/exportar-paginas-elementor.ts <dump.sql.gz> <fontes.sql> <pasta-saida>');
const wp = loadWordPress(gunzipSync(readFileSync(dump)).toString('utf8'), readFileSync(fontes, 'utf8'));
mkdirSync(saida, { recursive: true });
const caminhos = new Map([...wp.attachmentByPath].map(([caminho, id]) => [id, caminho]));
const familias = Object.fromEntries([...wp.customFonts].map(([familia, l]) => [
  familia, l.map((f) => ({ font_weight: f.weight, font_style: f.style, [f.url.split('.').pop()!.toLowerCase()]: { url: f.url } })),
]));

let n = 0;
for (const p of invitePages(wp)) {
  if (p.type !== 'page' || p.status !== 'publish' || !p.slug) continue;
  const definicoes = p.meta._elementor_page_settings ? parsePhpOrJson(p.meta._elementor_page_settings) : null;
  const texto = (p.meta._elementor_data + JSON.stringify(definicoes) + JSON.stringify(wp.kit)).replace(/\\\//g, '/');
  const ids = new Set([...texto.matchAll(/"id":"?(\d+)"?[,}]/g)].map((m) => Number(m[1])));
  for (const m of texto.matchAll(/\/wp-content\/uploads\/([^"\s)?\\]+)/g)) {
    const id = wp.attachmentByPath.get(m[1]);
    if (id) ids.add(id);
  }
  const anexos = Object.fromEntries([...ids].filter((id) => wp.attachments.has(id)).map((id) => {
    const t = wp.attachmentSizes.get(id);
    return [id, { url: wp.attachments.get(id), caminho: caminhos.get(id) ?? null, w: t?.w ?? 0, h: t?.h ?? 0 }];
  }));
  writeFileSync(join(saida, `${p.slug}.json`), JSON.stringify({
    siteUrl: wp.siteUrl,
    post: { id: p.id, title: p.title, slug: p.slug, modified: p.modified },
    elementor: p.meta._elementor_data,
    definicoes, kit: wp.kit, anexos, fontes: familias,
  }));
  n++;
}
console.log(`${n} páginas exportadas para ${saida}`);
