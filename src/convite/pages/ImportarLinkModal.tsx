// Importar um convite de in.limintso.com (admin): link → escolher as imagens que ficam → rascunho.
import { useEffect, useState } from 'react';
import { LuPencil } from 'react-icons/lu';
import { apiError, conviteApi, TEMPLATE_CATEGORIES } from '../api';
import type { Analise } from '../importer/porLink';
import { Modal } from './ConviteEditorPage';

// só o importador traz os ícones todos: carrega quando é preciso
const importador = () => import('../importer/porLink');

type Resultado = { id: number; nome: string; avisos: string[]; problemas: string[] };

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
  const [nomes, setNomes] = useState('');
  const [analise, setAnalise] = useState<Analise | null>(null);
  const [manter, setManter] = useState<Set<string>>(new Set());
  const [passo, setPasso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => { conviteApi.pacotes().then(setPacotes).catch((e) => setErro(apiError(e))); }, []);

  const correr = async (fn: () => Promise<void>) => {
    setErro(null);
    try { await fn(); } catch (e) { setErro(apiError(e)); } finally { setPasso(null); }
  };

  const analisar = () => correr(async () => {
    setPasso('A ler o convite…');
    const pagina = await conviteApi.importarPagina(link);
    const a = (await importador()).analisarPagina(pagina);
    // os SVG são quase sempre ícones; as fotografias só ficam se o admin as escolher
    setManter(new Set(a.imagens.filter((i) => i.svg).map((i) => i.url)));
    setAnalise(a);
  });

  const criar = () => correr(async () => {
    if (!analise) return;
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
    const { doc, avisos } = (await importador()).montarRascunho(analise, { nome: titulo, nomes: nomes.split(/[,;\n]/), manter, copias });
    if (copias.falhas.length) avisos.push(`${copias.falhas.length} ficheiro(s) não foram copiados (${[...new Set(copias.falhas.map((f) => f.erro))].join(', ')})`);
    const r = await conviteApi.importarTemplate({
      nome: titulo, categoria, tags: [nomePacote, `pacote:${pacote}`, categoria.toLowerCase()], documento: doc,
      pacote_id: Number(pacote), wp_id: analise.pagina.post.id, avisos,
    });
    setResultado({ ...r, avisos });
    onCreated();
  });

  const alternar = (url: string) => setManter((s) => {
    const n = new Set(s);
    if (n.has(url)) n.delete(url); else n.add(url);
    return n;
  });
  const fechar = () => { if (!passo) onClose(); };

  if (resultado) {
    return (
      <Modal title="Rascunho criado" onClose={onClose}>
        <p>“{resultado.nome}” está em revisão: os clientes ainda não o veem.</p>
        {resultado.problemas.length > 0 && <p className="imp-erro">Antes de ativar: {resultado.problemas.join('; ')}.</p>}
        {resultado.avisos.length > 0 && <ul className="imp-avisos">{resultado.avisos.map((a) => <li key={a}>{a}</li>)}</ul>}
        <div className="ed-modal-actions">
          <button className="ed-btn" onClick={onClose}>Fechar</button>
          <button className="ed-btn primary" onClick={() => onEdit(resultado.id)}><LuPencil size={15} /> Abrir no editor</button>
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
        <label>Nomes de pessoas no convite
          <textarea className="ed-input" required rows={2} style={{ height: 'auto' }} placeholder="Ana Silva, Carlos Costa, pais, padrinhos…" value={nomes} onChange={(e) => setNomes(e.target.value)} />
          <small>Separados por vírgulas, protagonistas primeiro. São retirados do template.</small>
        </label>
        {analise.imagens.length > 0 && (
          <div>
            <label style={{ marginBottom: 6 }}>Imagens que ficam
              <small>Escolha só as decorações. Fotografias, iniciais e nomes de clientes não podem ficar: são trocadas por imagens de exemplo.</small>
            </label>
            <div className="imp-fotos">
              {analise.imagens.map(({ url }) => (
                <button type="button" key={url} className={`imp-foto${manter.has(url) ? ' on' : ''}`} aria-pressed={manter.has(url)} onClick={() => alternar(url)}>
                  <img src={url} alt="" loading="lazy" />
                  <span>{manter.has(url) ? 'Fica' : 'Sai'}</span>
                </button>
              ))}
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
