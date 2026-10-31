// Gera os modelos do catálogo (5 por pacote) a partir de scripts/modelos/catalogo.ts.
// Uso: npx tsx scripts/gerar-modelos.ts <pasta-saida> [--imagens=<mapa.json>]
//   --imagens: id do Unsplash → URL no nosso armazenamento (sem ele, usa o CDN do Unsplash)
// Escreve <pasta>/<slug>.json ({ slug, nome, categoria, tags, pacote_id, documento }).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateDocument } from '../src/convite/documento/migrations';
import { SCHEMA_VERSION, validateStructure, type InviteDoc, type Node } from '../src/convite/documento/schema';
import { Construtor, type Estilo, type ResolverImagem } from './modelos/blocos';
import { ESTILOS, FUNCOES, PACOTES, fotosUsadas } from './modelos/catalogo';
import type { Arvore } from './modelos/dsl';

const [saida] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!saida) throw new Error('Uso: npx tsx scripts/gerar-modelos.ts <pasta-saida> [--imagens=<mapa.json>]');
const mapaArg = process.argv.find((a) => a.startsWith('--imagens='))?.slice('--imagens='.length);
const mapa: Record<string, string> = mapaArg ? JSON.parse(readFileSync(mapaArg, 'utf8')) : {};

const img: ResolverImagem = (id, largura = 1600) => {
  const copia = mapa[id];
  if (copia) return copia.includes('cdn.sanity.io') ? `${copia}?w=${largura}&auto=format&q=80` : copia;
  return `https://images.unsplash.com/photo-${id}?w=${largura}&q=80&auto=format&fit=crop`;
};

function seccoes(S: Estilo, b: Construtor): Arvore[] {
  const f = FUNCOES[S.pacoteId];
  const lista: (Arvore | false)[] = [b.capa(), b.boasVindas()];
  if (S.tipo === 'corporativo') {
    lista.push(b.sobreCorporativo(), b.contagem(), b.programa(), b.local(), f.dressCode && b.dressCode(), b.rsvp(), b.rodape());
    return lista.filter(Boolean) as Arvore[];
  }
  lista.push(
    f.declaracao && b.declaracao(),
    b.contagem(),
    f.programa && b.programa(),
    b.local(),
    f.dressCode && b.dressCode(),
    f.galeria > 0 && b.galeria(f.galeria),
    f.videoPreWedding && b.video('O nosso filme', 'Pré-wedding', 'Um pequeno filme sobre nós, gravado antes do grande dia.'),
    f.menu && b.menu(),
    f.presentes && b.presentes(f.lojas),
    f.felicitacoes && b.felicitacoes(),
    f.capsula && b.capsula(),
    f.direto && b.video('Em direto', 'Para quem está longe', 'Não pode estar presente? Acompanhe a cerimónia em direto, a partir de qualquer lugar.'),
    b.rsvp(),
    b.rodape(),
  );
  return lista.filter(Boolean) as Arvore[];
}

function documento(S: Estilo): InviteDoc {
  const b = new Construtor(S, img);
  const arvores = seccoes(S, b);
  const nodes: Record<string, Node> = {};
  for (const a of arvores) Object.assign(nodes, a.nodes);
  const f = FUNCOES[S.pacoteId];
  const doc: InviteDoc = {
    schemaVersion: SCHEMA_VERSION,
    meta: { title: `${PACOTES[S.pacoteId]} — ${S.nome}`, locale: 'pt' },
    theme: S.tema,
    page: {
      background: { kind: 'color', color: S.tema.colors.background },
      contentWidth: 1100,
      ...(f.musica ? { music: { source: 'evento' as const, src: '', autoplay: true } } : {}),
      ...(S.envelope ? {
        opening: {
          kind: 'envelope' as const, ...S.envelope,
          sealText: S.tipo === 'casamento' || S.tipo === 'noivado' ? '{{protagonistas.iniciais}}' : '{{protagonista1}}',
          label: 'Para {{convidado.nome}}', textColor: '$text', background: { kind: 'color' as const, color: '$background' },
        },
      } : {}),
    },
    root: arvores.map((a) => a.rootId),
    nodes,
  };
  // o mesmo caminho que um documento guardado percorre ao abrir: falha já se algo não for válido
  const valido = migrateDocument(JSON.parse(JSON.stringify(doc)));
  const erros = validateStructure(valido);
  if (erros.length) throw new Error(`${S.slug}: ${erros.slice(0, 3).join('; ')}`);
  return valido;
}

mkdirSync(saida, { recursive: true });
const porPacote: Record<string, number> = {};
const slugs = new Set<string>();
for (const S of ESTILOS) {
  if (slugs.has(S.slug)) throw new Error(`slug repetido: ${S.slug}`);
  slugs.add(S.slug);
  const doc = documento(S);
  const pacote = PACOTES[S.pacoteId];
  writeFileSync(join(saida, `${S.slug}.json`), JSON.stringify({
    slug: S.slug,
    nome: `${pacote} — ${S.nome}`,
    categoria: S.categoria,
    tags: [pacote, `pacote:${S.pacoteId}`, S.tipo],
    pacote_id: S.pacoteId,
    documento: doc,
  }, null, 1));
  porPacote[pacote] = (porPacote[pacote] ?? 0) + 1;
}
// fotos usadas (para enviar para o nosso armazenamento: backend/scripts/enviar-imagens-modelos.js)
writeFileSync(join(saida, '_fotos.json'), JSON.stringify(fotosUsadas(), null, 1));
console.log(`modelos: ${ESTILOS.length} | fotos: ${fotosUsadas().length} |`, Object.entries(porPacote).map(([p, n]) => `${p} ${n}`).join(' · '));
