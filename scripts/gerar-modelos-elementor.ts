// Gera os modelos do catálogo feitos a partir de convites do Elementor (scripts/modelos/elementor).
// Uso: npx tsx scripts/gerar-modelos-elementor.ts <dump.sql.gz> <fontes.sql> <pasta-saida>
//        [--imagens=<id unsplash → url>] [--recursos=<url wordpress → url>,...] [--pessoas=<json>] [--classes=<json>] [--so=slug,slug]
// Escreve <pasta>/<slug>.json no mesmo formato de gerar-modelos.ts (backend/scripts/importar-modelos.js).
// Sem --recursos, os ficheiros ainda no WordPress ficam listados em <pasta>/_por-copiar.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { migrateDocument } from '../src/convite/documento/migrations';
import { validateStructure, type InviteDoc, type Node, type NodeOf } from '../src/convite/documento/schema';
import { anonymizeDocument, buildNameDictionary, type ImageClass } from '../src/convite/importer/anonymize';
import { convertElementorPage } from '../src/convite/importer/elementor/convert';
import { loadWordPress } from '../src/convite/importer/wordpress';
import type { ResolverImagem } from './modelos/blocos';
import { PACOTES } from './modelos/catalogo';
import { RECEITAS } from './modelos/elementor';

const [dumpPath, fontsPath, saida] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!saida) throw new Error('Uso: npx tsx scripts/gerar-modelos-elementor.ts <dump.sql.gz> <fontes.sql> <pasta-saida> [--imagens=...] [--recursos=...]');
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const lerJson = <T>(p: string | undefined, d: T): T => (p && existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d);
const mapa = lerJson<Record<string, string>>(arg('imagens'), {});
const recursos: Record<string, string> = Object.assign({}, ...(arg('recursos') ?? '').split(',').filter(Boolean).map((p) => lerJson<Record<string, string>>(p, {})));
const classes = lerJson<Record<string, { classe: ImageClass }>>(arg('classes'), {});
const pessoas = lerJson<{ protagonistas: { primeiro_nome?: string; ultimo_nome?: string; nome_pai?: string; nome_mae?: string }[]; site_url?: string; data_evento?: string }[]>(arg('pessoas'), []);
const so = arg('so')?.split(',');

const img: ResolverImagem = (id, largura = 1600) => {
  const copia = mapa[id];
  if (copia) return copia.includes('cdn.sanity.io') ? `${copia}?w=${largura}&auto=format&q=80` : copia;
  return `https://images.unsplash.com/photo-${id}?w=${largura}&q=80&auto=format&fit=crop`;
};

/** Ícones em SVG: o Elementor põe-nos no HTML (as cores vêm do texto); como imagem ficavam escuros. */
const svgs = new Map<string, string | null>();
async function lerSvg(url: string): Promise<string | null> {
  if (svgs.has(url)) return svgs.get(url)!;
  let svg: string | null = null;
  try {
    const r = await fetch(url);
    const t = r.ok ? await r.text() : '';
    svg = t.match(/<svg[\s\S]*<\/svg>/i)?.[0].replace(/<style[\s\S]*?<\/style>/gi, '').replace(/\sclass="[^"]*"/g, '') ?? null;
  } catch { /* fica como imagem */ }
  svgs.set(url, svg);
  return svg;
}
async function iconesEmLinha(doc: InviteDoc) {
  for (const n of Object.values(doc.nodes)) {
    // os logótipos têm cores próprias: ficam como imagem
    if (n.type === 'image' && /\.svg(\?|$)/i.test(n.props.src) && !/(logo|emblem)[^/]*$/i.test(n.props.src)) {
      const svg = await lerSvg(n.props.src);
      if (svg) Object.assign(n, { type: 'icon', props: { svg, ...(n.props.action ? { action: n.props.action } : {}) } } as Partial<Node>);
    }
    if (n.type === 'divider' && n.props.icon?.startsWith('http')) {
      const svg = await lerSvg(n.props.icon);
      if (svg) n.props.icon = svg;
    }
  }
}

/** Todas as ligações a ficheiros do WordPress que ficaram no documento. */
const noWordpress = (doc: InviteDoc) => [...new Set(JSON.stringify(doc).match(/https?:\/\/[^"\\ )]*(limintso\.com\/wp-content|site\.local)[^"\\ )]*/g) ?? [])];

/** Troca os ficheiros já copiados para o nosso armazenamento. */
function trocarRecursos(doc: InviteDoc): InviteDoc {
  let s = JSON.stringify(doc);
  for (const url of noWordpress(doc)) if (recursos[url]) s = s.split(url).join(recursos[url]);
  return JSON.parse(s);
}

const wp = loadWordPress(gunzipSync(readFileSync(dumpPath)).toString('utf8'), readFileSync(fontsPath, 'utf8'));
mkdirSync(saida, { recursive: true });

const receitas = RECEITAS.filter((r) => !so || so.includes(r.slug));
const convertidos = receitas.map((r) => {
  const post = wp.posts.get(r.wpId);
  if (!post) throw new Error(`${r.slug}: página ${r.wpId} não está no dump`);
  return { r, post, doc: convertElementorPage(post, wp).doc };
});
const nomesPessoas = pessoas.flatMap((e) => e.protagonistas.flatMap((p) => [[p.primeiro_nome, p.ultimo_nome].filter(Boolean).join(' '), p.nome_pai ?? '', p.nome_mae ?? '']));
const dict = buildNameDictionary(convertidos.map((c) => ({ title: c.post.title, doc: c.doc })), nomesPessoas);
const imagens = Object.fromEntries(Object.entries(classes).map(([u, v]) => [u, v.classe]));
// fotografias de objetos marcadas como pessoais pelo classificador
const NEUTRAS = /bible-golden-ring|2150785146|VIN00\d|Pngtree.*sansheng|Ad-flower|8201-e1762579455609|52381f25-ca84|cen-fundo|bg-cn\.png|pngegg/;
for (const u of Object.keys(imagens)) if (NEUTRAS.test(u)) imagens[u] = 'neutra';

/** Imagens que já não existem: no original não se viam. */
function semIndisponiveis(doc: InviteDoc) {
  for (const n of Object.values(doc.nodes)) {
    if (n.type !== 'image' || (n.props.src && imagens[n.props.src] !== 'indisponivel')) continue;
    const pai = n.parent ? (doc.nodes[n.parent] as NodeOf<'container'>) : null;
    if (pai) pai.children = pai.children.filter((c) => c !== n.id);
    delete doc.nodes[n.id];
  }
}

const porCopiar = new Set<string>();
for (const { r, post, doc: convertido } of convertidos) {
  await iconesEmLinha(convertido);
  semIndisponiveis(convertido);
  let doc = convertido;
  if (r.anonimizar) {
    doc = anonymizeDocument(doc, {
      dict, title: r.nome, sourceTitle: post.title, images: imagens, assetMap: recursos,
      placeholders: { photo: recursos['exemplo:foto'] ?? '', background: recursos['exemplo:fundo'] ?? '' },
    }).doc;
  }
  const final = migrateDocument(JSON.parse(JSON.stringify(trocarRecursos(r.aplicar(doc, img)))));
  const erros = validateStructure(final);
  // um convite com capa tem de ter por onde abrir, senão o convidado fica preso nela
  for (const id of final.root) {
    const capa = final.nodes[id];
    if (capa.type !== 'section' || !capa.props.cover) continue;
    const abre = (x: string): boolean => {
      const n = final.nodes[x];
      if ((n.props as { action?: { kind?: string } }).action?.kind === 'open') return true;
      return 'children' in n && n.children.some(abre);
    };
    if (!abre(id)) erros.push(`a capa ${id} não tem nada que abra o convite`);
  }
  if (erros.length) throw new Error(`${r.slug}: ${erros.slice(0, 3).join('; ')}`);
  // nenhuma conta ou telefone escritos no modelo: esses dados vêm do painel
  const numeros = Object.values(final.nodes).flatMap((n) => {
    const t = n.type === 'text' ? n.props.html.replace(/<[^>]+>/g, ' ') : n.type === 'button' ? n.props.label : '';
    return t.match(/\d[\d .-]{7,}\d/g) ?? [];
  });
  if (numeros.length) throw new Error(`${r.slug}: números de conta ou telefone no texto: ${numeros.slice(0, 3).join(', ')}`);
  // nada do WordPress pode ficar no modelo (fotos, músicas, fontes)
  const restos = noWordpress(final);
  restos.forEach((u) => porCopiar.add(u));
  const pacote = PACOTES[r.pacoteId];
  writeFileSync(join(saida, `${r.slug}.json`), JSON.stringify({
    slug: r.slug,
    nome: `${pacote} — ${r.nome}`,
    categoria: r.categoria,
    tags: [pacote, `pacote:${r.pacoteId}`, r.tipo],
    pacote_id: r.pacoteId,
    documento: final,
  }, null, 1));
  console.log(`${r.slug}: ${Object.keys(final.nodes).length} nós${restos.length ? ` | ${restos.length} ficheiro(s) por copiar` : ''}`);
}
if (porCopiar.size) {
  writeFileSync(join(saida, '_por-copiar.json'), JSON.stringify([...porCopiar], null, 1));
  console.log(`por copiar para o nosso armazenamento: ${porCopiar.size} (ver _por-copiar.json)`);
}
