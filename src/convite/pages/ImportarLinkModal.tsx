// Importar um convite de in.limintso.com (admin): link → confirmar as sugestões e as imagens →
// rascunho, com o original ao lado para comparar.
import { useEffect, useMemo, useState } from 'react';
import { LuPencil, LuRefreshCw } from 'react-icons/lu';
import { apiError, conviteApi, TEMPLATE_CATEGORIES } from '../api';
import { sampleContext } from '../documento/sample';
import { captureThumbnail } from '../editor/shell/thumbnail';
import { BANCO_FOTOS } from '../importer/bancoFotos';
import type { Analise } from '../importer/porLink';
import { Modal } from './ConviteEditorPage';

// só o importador traz os ícones todos: carrega quando é preciso
const importador = () => import('../importer/porLink');

type Resultado = { id: number; nome: string; avisos: string[]; problemas: string[] };
type Bloco = 'programa' | 'presentes' | 'declaracoes' | 'felicitacoes' | 'rsvp';

const FOTOGRAFIA = /\.(jpe?g|webp)(\?.*)?$/i;
/** O que cada pacote não inclui (os outros têm presentes e felicitações). */
const SEM_PRESENTES = ['Crystal', 'Aniversário Essencial', 'Noivado Essencial'];
const SEM_FELICITACOES = SEM_PRESENTES;

export function ImportarLinkModal({ onClose, onEdit, onCreated }: {
  onClose: () => void;
  onEdit: (id: number) => void;
  onCreated: () => void;
}) {
  const [link, setLink] = useState('');
  const [pacotes, setPacotes] = useState<{ id: number; nome: string }[]>([]);
  const [pacote, setPacote] = useState('');
  const [categoria, setCategoria] = useState('Casamento');
  const [nome, setNome] = useState('');
  const [escolhidos, setEscolhidos] = useState<Set<string>>(new Set());
  const [outros, setOutros] = useState('');
  const [analise, setAnalise] = useState<Analise | null>(null);
  const [manter, setManter] = useState<Set<string>>(new Set());
  const [livre, setLivre] = useState<Record<string, number>>({});
  const [blocos, setBlocos] = useState<Set<Bloco>>(new Set());
  const [inverter, setInverter] = useState(false);
  const [passo, setPasso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => { conviteApi.pacotes().then(setPacotes).catch((e) => setErro(apiError(e))); }, []);

  const banco = useMemo(() => BANCO_FOTOS.filter((f) => f.tipo === (['Casamento', 'Noivado'].includes(categoria) ? 'casal' : 'uma')), [categoria]);
  const fotoDe = (url: string) => (url in livre ? banco[livre[url] % banco.length].url : null);

  const correr = async (fn: () => Promise<void>) => {
    setErro(null);
    try { await fn(); } catch (e) { setErro(apiError(e)); } finally { setPasso(null); }
  };

  const analisar = () => correr(async () => {
    setPasso('A ler o convite…');
    const pagina = await conviteApi.importarPagina(link);
    const a = (await importador()).analisarPagina(pagina);
    const s = a.sugestoes;
    // os SVG são quase sempre ícones; as fotografias só ficam se o admin as escolher
    setManter(new Set(a.imagens.filter((i) => i.svg).map((i) => i.url)));
    setLivre(Object.fromEntries(a.imagens.filter((i) => FOTOGRAFIA.test(i.url)).map((i, k) => [i.url, k])));
    setEscolhidos(new Set(s.nomes.fortes));
    setOutros('');
    setInverter(false);
    setBlocos(new Set(([
      s.programa && 'programa', s.presentes && 'presentes', s.declaracoes && 'declaracoes', s.felicitacoes.length > 0 && 'felicitacoes', s.rsvp && 'rsvp',
    ] as (Bloco | false | null)[]).filter((x): x is Bloco => !!x)));
    if (/birthday|anivers|\bbd\b/i.test(pagina.post.title)) setCategoria('Aniversário');
    setAnalise(a);
  });

  const criar = () => correr(async () => {
    if (!analise) return;
    const s = analise.sugestoes;
    const nomes = [...[...s.nomes.fortes, ...s.nomes.fracos].filter((n) => escolhidos.has(n)), ...outros.split(/[,;\n]/)].map((n) => n.trim()).filter(Boolean);
    if (!nomes.length) throw new Error('Indique os nomes de pessoas que aparecem no convite');
    setPasso('A copiar os ficheiros…');
    const copias = { mapa: {} as Record<string, string>, svgs: {} as Record<string, string>, falhas: [] as { url: string; erro: string }[] };
    const urls = [...analise.ficheiros, ...manter];
    for (let i = 0; i < urls.length; i += 12) {
      const r = await conviteApi.importarFicheiros(urls.slice(i, i + 12));
      Object.assign(copias.mapa, r.mapa);
      Object.assign(copias.svgs, r.svgs);
      copias.falhas.push(...r.falhas);
      setPasso(`A copiar os ficheiros… ${Math.min(i + 12, urls.length)} de ${urls.length}`);
    }
    setPasso('A criar o rascunho…');
    const nomePacote = pacotes.find((p) => p.id === Number(pacote))?.nome ?? '';
    const titulo = `${nomePacote} — ${nome.trim()}`;
    const fotos = Object.fromEntries(Object.keys(livre).map((u) => [u, fotoDe(u)!]));
    const declaracoes = s.declaracoes?.config;
    const { doc, avisos } = (await importador()).montarRascunho(analise, {
      nome: titulo, nomes, manter, copias, fotos, categoria,
      semPresentes: SEM_PRESENTES.includes(nomePacote), semFelicitacoes: SEM_FELICITACOES.includes(nomePacote),
      blocos: {
        programa: blocos.has('programa') ? s.programa?.config : undefined,
        presentes: blocos.has('presentes') ? s.presentes?.config : undefined,
        declaracoes: blocos.has('declaracoes') && declaracoes ? (inverter && declaracoes.length === 2 ? [[declaracoes[1][0], 1], [declaracoes[0][0], 2]] : declaracoes) : undefined,
        felicitacoes: blocos.has('felicitacoes') ? s.felicitacoes : undefined,
        rsvp: blocos.has('rsvp') ? s.rsvp ?? undefined : undefined,
      },
    });
    if (copias.falhas.length) avisos.push(`${copias.falhas.length} ficheiro(s) não foram copiados (${[...new Set(copias.falhas.map((f) => f.erro))].join(', ')})`);
    const r = await conviteApi.importarTemplate({
      nome: titulo, categoria, tags: [nomePacote, `pacote:${pacote}`, categoria.toLowerCase()], documento: doc,
      pacote_id: Number(pacote), wp_id: analise.pagina.post.id, avisos,
    });
    setPasso('A fazer a miniatura…');
    try {
      await conviteApi.miniaturaTemplate(r.id, await captureThumbnail(doc, sampleContext(categoria)));
    } catch { avisos.push('Não consegui fazer a miniatura: faça-a ao gravar no editor'); }
    setResultado({ ...r, avisos });
    onCreated();
  });

  const descartar = () => correr(async () => {
    if (!resultado) return;
    setPasso('A descartar…');
    await conviteApi.descartarImportado(resultado.id);
    setResultado(null);
    onCreated();
  });

  const alternar = <T,>(set: (fn: (s: Set<T>) => Set<T>) => void, x: T) => set((s) => {
    const n = new Set(s);
    if (n.has(x)) n.delete(x); else n.add(x);
    return n;
  });
  const fechar = () => { if (!passo) onClose(); };

  if (resultado && analise) {
    return (
      <Modal title="Rascunho criado" onClose={fechar} wide>
        <p>“{resultado.nome}” está em revisão: os clientes ainda não o veem.</p>
        <div className="imp-lado">
          <figure><figcaption>Original</figcaption><div className="imp-tel"><iframe title="Convite original" src={`https://in.limintso.com/${analise.pagina.post.slug}/`} /></div></figure>
          <figure><figcaption>Rascunho, com dados de exemplo</figcaption><div className="imp-tel"><iframe title="Rascunho" src={`/admin/templates/${resultado.id}/ver`} /></div></figure>
          <div>
            {resultado.problemas.length > 0 && <p className="imp-erro">Antes de ativar: {resultado.problemas.join('; ')}.</p>}
            {resultado.avisos.length > 0 && <><strong style={{ fontSize: 13 }}>A confirmar</strong><ul className="imp-avisos">{resultado.avisos.map((a) => <li key={a}>{a}</li>)}</ul></>}
            {erro && <p className="imp-erro" role="alert">{erro}</p>}
          </div>
        </div>
        <div className="ed-modal-actions">
          <button className="ed-btn" onClick={descartar} disabled={!!passo}>{passo ?? 'Descartar e ajustar'}</button>
          <button className="ed-btn" onClick={fechar} disabled={!!passo}>Fechar</button>
          <button className="ed-btn primary" onClick={() => onEdit(resultado.id)} disabled={!!passo}><LuPencil size={15} /> Abrir no editor</button>
        </div>
      </Modal>
    );
  }

  if (!analise) {
    return (
      <Modal title="Importar de link" onClose={fechar}>
        <p>Cria um rascunho de template a partir de um convite publicado em in.limintso.com.</p>
        <form className="imp-form" onSubmit={(e) => { e.preventDefault(); analisar(); }}>
          <label>Link do convite
            <input className="ed-input" autoFocus required placeholder="https://in.limintso.com/nome-do-convite/" value={link} onChange={(e) => setLink(e.target.value)} />
          </label>
          {erro && <p className="imp-erro" role="alert">{erro}</p>}
          <div className="ed-modal-actions">
            <button type="button" className="ed-btn" onClick={fechar} disabled={!!passo}>Cancelar</button>
            <button className="ed-btn primary" disabled={!!passo || !link.trim()}>{passo ?? 'Ler o convite'}</button>
          </div>
        </form>
      </Modal>
    );
  }

  const s = analise.sugestoes;
  const sugestao = (id: Bloco, titulo: string, detalhe: string) => (
    <label className="imp-sug" key={id}>
      <input type="checkbox" checked={blocos.has(id)} onChange={() => alternar(setBlocos, id)} />
      <span>{titulo}<small>{detalhe}</small></span>
    </label>
  );
  const semBlocos = !s.programa && !s.presentes && !s.declaracoes && !s.felicitacoes.length && !s.rsvp;

  return (
    <Modal title="Importar de link" onClose={fechar}>
      <p>
        {analise.pagina.post.title} · {analise.relatorio.nos} elementos
        {analise.pagina.origem === 'copia' && ' · lido da cópia local do WordPress, pode não ser a versão atual'}
      </p>
      <form className="imp-form" onSubmit={(e) => { e.preventDefault(); criar(); }}>
        <label>Nome do template
          <input className="ed-input" required maxLength={80} placeholder="Ex.: Maresia" value={nome} onChange={(e) => setNome(e.target.value)} />
          <small>Não use nomes de clientes.</small>
        </label>
        <div className="imp-linha">
          <label>Pacote
            <select className="ed-select" required value={pacote} onChange={(e) => setPacote(e.target.value)}>
              <option value="">Escolher…</option>
              {pacotes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
          <label>Categoria
            <select className="ed-select" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {TEMPLATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>

        <div className="imp-bloco">
          <strong>Ligar ao painel do cliente</strong>
          {semBlocos && <small>Não encontrei nada para ligar: confirme no editor.</small>}
          {s.programa && sugestao('programa', `Programa (${s.programa.momentos.length} momento${s.programa.momentos.length > 1 ? 's' : ''})`, s.programa.momentos.join('  |  '))}
          {s.presentes && sugestao('presentes', 'Presentes', s.presentes.resumo.join('  |  '))}
          {s.declaracoes && sugestao('declaracoes', 'Declarações', (inverter ? [...s.declaracoes.resumo].reverse() : s.declaracoes.resumo).map((t, i) => `${i + 1}.º protagonista: ${t}`).join('  |  '))}
          {s.declaracoes?.config.length === 2 && blocos.has('declaracoes') && (
            <button type="button" className="imp-troca" onClick={() => setInverter(!inverter)}><LuRefreshCw size={12} /> Trocar a ordem das declarações</button>
          )}
          {s.felicitacoes.length > 0 && sugestao('felicitacoes', 'Felicitações', 'O botão passa a abrir o formulário e as mensagens')}
          {s.rsvp && sugestao('rsvp', 'Confirmação de presença', 'O convite não tem este bloco: acrescento-o depois do texto que a pede')}
        </div>

        <div className="imp-bloco">
          <strong>Nomes de pessoas a retirar</strong>
          <small>Os escuros saem do template. Confirme todos, incluindo pais, padrinhos e apelidos.</small>
          <div className="imp-chips">
            {[...s.nomes.fortes, ...s.nomes.fracos].map((n) => (
              <button type="button" key={n} className={`imp-chip${escolhidos.has(n) ? ' on' : ''}`} aria-pressed={escolhidos.has(n)} onClick={() => alternar(setEscolhidos, n)}>{n}</button>
            ))}
          </div>
          <label>Outros nomes
            <textarea className="ed-input" rows={2} style={{ height: 'auto' }} placeholder="Ana Silva, Carlos Costa…" value={outros} onChange={(e) => setOutros(e.target.value)} />
          </label>
        </div>

        {analise.imagens.length > 0 && (
          <div className="imp-bloco">
            <strong>Imagens</strong>
            <small>Deixe ficar só as decorações. Fotografias, iniciais e nomes de clientes não podem ficar: as fotografias são trocadas por uma livre, que pode mudar.</small>
            <div className="imp-fotos">
              {analise.imagens.map(({ url }) => {
                const fica = manter.has(url);
                const foto = fotoDe(url);
                return (
                  <div className="imp-tile" key={url}>
                    <button type="button" className={`imp-foto${fica ? ' on' : ''}`} aria-pressed={fica} onClick={() => alternar(setManter, url)}>
                      <img src={url} alt="" loading="lazy" />
                      <span>{fica ? 'Fica' : foto ? 'Troca' : 'Sai'}</span>
                    </button>
                    {!fica && foto && (
                      <button type="button" className="imp-troca" title="Outra fotografia" onClick={() => setLivre((l) => ({ ...l, [url]: l[url] + 1 }))}>
                        <img src={`${foto}?w=60&h=60&fit=crop`} alt="" /> <LuRefreshCw size={11} /> Outra
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {erro && <p className="imp-erro" role="alert">{erro}</p>}
        <div className="ed-modal-actions">
          <button type="button" className="ed-btn" onClick={() => { setAnalise(null); setErro(null); }} disabled={!!passo}>Voltar</button>
          <button className="ed-btn primary" disabled={!!passo}>{passo ?? 'Criar rascunho'}</button>
        </div>
      </form>
    </Modal>
  );
}
