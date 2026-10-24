// Anonimiza os convites convertidos do Elementor para servirem de templates.
// Uso: npx tsx scripts/anonimizar-templates.ts <pasta-convertidos> <pasta-saida>
//        --pessoas=<dados-pessoais.json> --imagens=<classificacao.json> [--mapa=<urls-copiados.json>]
//        --foto=<url-imagem-exemplo> --fundo=<url-fundo-exemplo> [--nomes=<nomes-revistos.json>]
// Escreve <saida>/<wpId>.json (sem slug, título nem URL do convite original) e <saida>/_anonimizacao.json.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateDocument } from '../src/convite/documento/migrations';
import type { InviteDoc } from '../src/convite/documento/schema';
import { anonymizeDocument, buildNameDictionary, norm, plainText, type ImageClass } from '../src/convite/importer/anonymize';

const [inDir, outDir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const readJson = <T>(path: string | undefined, fallback: T): T => (path ? JSON.parse(readFileSync(path, 'utf8')) : fallback);

interface Converted { wpId: number; slug: string; titulo: string; categoria: string; relatorio: unknown; documento: InviteDoc }
interface Person { primeiro_nome?: string; ultimo_nome?: string; nome_pai?: string; nome_mae?: string }
interface PersonalEvent { site_url?: string; data_evento?: string | null; protagonistas: Person[] }

const photo = arg('foto');
const background = arg('fundo');
if (!inDir || !outDir || !photo || !background) {
  console.error('uso: anonimizar-templates.ts <entrada> <saida> --pessoas=... --imagens=... --foto=URL --fundo=URL [--mapa=...]');
  process.exit(1);
}
const events = readJson<PersonalEvent[]>(arg('pessoas'), []);
// nomes encontrados na revisão manual dos "suspeitos" (fora do git: são dados pessoais)
const reviewed = readJson<string[]>(arg('nomes'), []);
const classes = readJson<Record<string, { classe: ImageClass }>>(arg('imagens'), {});
const images = Object.fromEntries(Object.entries(classes).map(([url, v]) => [url, v.classe]));
const assetMap = readJson<Record<string, string>>(arg('mapa'), {});
mkdirSync(outDir, { recursive: true });

const converted: Converted[] = readdirSync(inDir)
  .filter((f) => /^\d+-.*\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(join(inDir, f), 'utf8')) as Converted)
  .sort((a, b) => a.wpId - b.wpId);

// eventos da base de dados ligados a um convite do WordPress (pelo endereço do convite)
const slugOf = (url?: string) => (url ? new URL(url, 'https://x').pathname.replace(/^\/|\/$/g, '') : '');
const eventBySlug = new Map(events.map((e) => [slugOf(e.site_url), e]));
const fullName = (p: Person) => [p.primeiro_nome, p.ultimo_nome].filter(Boolean).join(' ').trim();
const people = [...events.flatMap((e) => e.protagonistas.flatMap((p) => [fullName(p), p.nome_pai ?? '', p.nome_mae ?? ''])), ...reviewed];

const dict = buildNameDictionary(converted.map((c) => ({ title: c.titulo, doc: c.documento })), people);
console.log(`nomes conhecidos: ${dict.names.size} | palavras comuns: ${dict.generic.size}`);

// verificação final: nomes da base de dados (≥ 4 letras) que ainda apareçam no texto
const knownTokens = new Set(
  people.flatMap((n) => n.split(/\s+/)).map((t) => norm(t.replace(/[().,]/g, ''))).filter((t) => t.length >= 4 && !dict.generic.has(t) && !['nome', 'apelido'].includes(t)),
);
const textOf = (doc: InviteDoc) =>
  Object.values(doc.nodes).map((n) => ('html' in n.props ? plainText(String(n.props.html)) : 'label' in n.props ? String(n.props.label) : '')).join(' \n ');

const perCategory: Record<string, number> = {};
const summary = {
  total: 0, nomes: 0, datas: 0, contactos: 0, ligacoes: 0, imagensPessoais: 0, imagensIndisponiveis: 0, imagensCopiadas: 0, decoracoesRemovidas: 0,
  galerias: 0, videos: 0, semProtagonistas: 0, semData: 0, comDadosDaBase: 0,
};
const details: unknown[] = [];

for (const c of converted) {
  const n = (perCategory[c.categoria] = (perCategory[c.categoria] ?? 0) + 1);
  const title = `${c.categoria} — Modelo ${String(n).padStart(2, '0')}`;
  const ev = eventBySlug.get(c.slug);
  const { doc, report } = anonymizeDocument(c.documento, {
    dict, title, sourceTitle: c.titulo, images, assetMap, placeholders: { photo, background },
    protagonists: ev?.protagonistas.map((p) => p.primeiro_nome ?? '').filter(Boolean),
    eventDate: ev?.data_evento ?? null,
  });
  migrateDocument(JSON.parse(JSON.stringify(doc))); // continua válido para o editor

  const words = new Set((textOf(doc).match(/[\p{L}'’-]{4,}/gu) ?? []).map(norm));
  const restantes = [...knownTokens].filter((t) => words.has(t));
  const { suspeitos, ...counts } = report;
  for (const k of ['nomes', 'datas', 'contactos', 'ligacoes', 'imagensPessoais', 'imagensIndisponiveis', 'imagensCopiadas', 'decoracoesRemovidas', 'galerias', 'videos'] as const) summary[k] += counts[k];
  summary.total++;
  if (!report.protagonistas.length) summary.semProtagonistas++;
  if (!report.dataEvento) summary.semData++;
  if (ev) summary.comDadosDaBase++;
  details.push({ wpId: c.wpId, titulo: title, ...counts, nomesDaBaseAindaPresentes: restantes, suspeitos: [...suspeitos] });

  writeFileSync(join(outDir, `${c.wpId}.json`), JSON.stringify({
    origem: 'elementor', wpId: c.wpId, titulo: title, categoria: c.categoria, relatorio: { importacao: c.relatorio, anonimizacao: counts }, documento: doc,
  }));
}

writeFileSync(join(outDir, '_anonimizacao.json'), JSON.stringify({ ...summary, porConvite: details }, null, 2));
console.log(summary);
const left = details.filter((d) => (d as { nomesDaBaseAindaPresentes: string[] }).nomesDaBaseAindaPresentes.length);
console.log(`convites com nomes da base ainda presentes: ${left.length}`);
for (const d of left.slice(0, 15)) console.log(' ', (d as { wpId: number }).wpId, (d as { nomesDaBaseAindaPresentes: string[] }).nomesDaBaseAindaPresentes.join(', '));
const suspects = details.reduce((s: number, d) => s + (d as { suspeitos: string[] }).suspeitos.length, 0);
console.log(`sequências suspeitas para revisão: ${suspects}`);
