// Editor do convite de um evento: carrega (ou cria) o convite, guarda automaticamente e publica.
import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { LuCheck, LuCopy, LuExternalLink, LuSend, LuX } from 'react-icons/lu';
import { apiError, conviteApi, type ConviteDTO, type Eu, type EventoContexto, type Versao } from '../api';
import { createBlankDocument } from '../documento/factory';
import { migrateDocument } from '../documento/migrations';
import type { InviteDoc } from '../documento/schema';
import type { InviteContext } from '../documento/variables';
import { EditorShell } from '../editor/EditorShell';
import { ConflictError, useAutosave, type PersistenceAdapter } from '../editor/state/persistence';
import { createEditorStore, type EditorStore } from '../editor/state/store';
import { colorFor, useCollabConnection, useCollaboration, waitForSync } from '../editor/state/collab';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type * as Y from 'yjs';
import { TemplatePicker } from './TemplatePicker';
import '../editor/editor.css';

export function eventoToContext(e: EventoContexto): InviteContext {
  return {
    evento: {
      tipo: e.tipo, data: e.data, hora: e.hora, local: e.local, organizacao: e.organizacao, mapa: e.mapa, galeria: e.galeria, musica: e.musica, protagonistas: e.protagonistas,
      programa: e.programa, contas: e.contas, carteiras: e.carteiras, presentes: e.presentes, declaracoes: e.declaracoes,
    },
  };
}

export function ConviteEditorPage({ eventoId, onBack }: { eventoId: number | string; onBack: () => void }) {
  const [state, setState] = useState<
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    | { kind: 'pick'; evento: EventoContexto }
    | { kind: 'ready'; convite: ConviteDTO; evento: EventoContexto; eu?: Eu }
  >({ kind: 'loading' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    conviteApi.doEvento(eventoId)
      .then(({ convite, evento, eu }) => setState(convite ? { kind: 'ready', convite, evento, eu } : { kind: 'pick', evento }))
      .catch((e) => setState({ kind: 'error', message: apiError(e) }));
  }, [eventoId]);

  const create = async (body: { template_id?: number; documento?: InviteDoc }) => {
    setCreating(true);
    try {
      const { convite, evento, eu } = await conviteApi.criar(eventoId, body);
      setState({ kind: 'ready', convite, evento, eu });
    } catch (e) {
      setState({ kind: 'error', message: apiError(e) });
    } finally {
      setCreating(false);
    }
  };

  if (state.kind === 'loading') return <FullMessage text="A abrir o editor…" />;
  if (state.kind === 'error') return <FullMessage text={state.message} action={{ label: 'Voltar', onClick: onBack }} />;
  if (state.kind === 'pick') {
    const title = state.evento.protagonistas.join(' & ') || 'Convite';
    return <TemplatePicker eventoId={eventoId} busy={creating} onBack={onBack} onBlank={() => create({ documento: createBlankDocument(title) })} onPick={(t) => create({ template_id: t.id })} />;
  }
  return <LoadedEditor convite={state.convite} evento={state.evento} eu={state.eu} onBack={onBack} />;
}

/** Liga à edição em tempo real (se possível) e abre o editor. */
function LoadedEditor({ convite, evento, eu, onBack }: { convite: ConviteDTO; evento: EventoContexto; eu?: Eu; onBack: () => void }) {
  const me = useMemo(() => ({ name: eu?.nome ?? 'Eu', color: colorFor(eu?.nome ?? 'Eu') }), [eu]);
  const conn = useCollabConnection(convite.colaboracao, me);
  if (conn.kind === 'connecting') return <FullMessage text="A abrir o editor…" />;
  if (conn.kind === 'stale') {
    return <FullMessage text="Este convite foi atualizado noutro lado (por exemplo, uma versão restaurada). Recarregue para continuar com a versão mais recente." action={{ label: 'Recarregar', onClick: () => window.location.reload() }} />;
  }
  return (
    <EditorSession convite={convite} evento={evento} onBack={onBack} advanced={!!eu?.admin}
      ydoc={conn.kind === 'ready' ? conn.ydoc : undefined} provider={conn.kind === 'ready' ? conn.provider : null} />
  );
}

function EditorSession({ convite, evento, onBack, ydoc, provider, advanced }: {
  convite: ConviteDTO; evento: EventoContexto; onBack: () => void; advanced: boolean;
  /** Documento já sincronizado com o servidor de colaboração (ausente: grava pela API). */
  ydoc?: Y.Doc; provider: HocuspocusProvider | null;
}) {
  const revisao = useRef(convite.revisao);
  const [dialog, setDialog] = useState<null | 'publish' | 'versions'>(null);
  const [conflict, setConflict] = useState<{ documento: InviteDoc; revisao: number } | null>(null);

  const store = useMemo<EditorStore | Error>(() => {
    try {
      return createEditorStore(migrateDocument(convite.documento), eventoToContext(evento), ydoc, { advanced });
    } catch (e) {
      return e as Error;
    }
  }, [convite, evento, ydoc, advanced]);

  const adapter = useMemo<PersistenceAdapter>(() => ({
    save: async (doc) => {
      try {
        const r = await conviteApi.guardar(convite.id, doc, revisao.current);
        revisao.current = r.revisao;
      } catch (e) {
        if (axios.isAxiosError(e) && e.response?.status === 409) {
          const latest = (e.response.data as { convite: ConviteDTO }).convite;
          setConflict({ documento: latest.documento, revisao: latest.revisao });
          throw new ConflictError({ documento: latest.documento, revisao: latest.revisao });
        }
        throw e;
      }
    },
  }), [convite.id]);

  const storeOk = store instanceof Error ? null : store;
  // em tempo real o servidor grava; sem ligação em tempo real, grava pela API
  const flushApi = useAutosave(storeOk!, storeOk && !provider ? adapter : null);
  useCollaboration(storeOk, provider);
  const flush = useMemo(() => (provider ? () => waitForSync(provider) : flushApi), [provider, flushApi]);

  if (store instanceof Error) return <FullMessage text={`Não foi possível abrir este convite: ${store.message}`} action={{ label: 'Voltar', onClick: onBack }} />;

  return (
    <EditorShell
      store={store}
      topbar={{
        onBack: async () => { await flush().catch(() => {}); onBack(); },
        onVersions: () => setDialog('versions'),
        primaryAction: { label: 'Publicar', icon: <LuSend size={15} />, onClick: () => setDialog('publish') },
      }}
    >
      {dialog === 'publish' && <PublishDialog convite={convite} evento={evento} flush={flush} onClose={() => setDialog(null)} />}
      {dialog === 'versions' && <VersionsDialog conviteId={convite.id} store={store} onClose={() => setDialog(null)} />}
      {conflict && (
        <Modal title="O convite foi alterado noutro lado" onClose={() => setConflict(null)}>
          <p>Alguém (ou outra janela) guardou alterações a este convite enquanto editava. O que prefere fazer?</p>
          <div className="ed-modal-actions">
            <button className="ed-btn" onClick={() => {
              revisao.current = conflict.revisao;
              store.getState().replaceDocument(migrateDocument(conflict.documento));
              store.getState().setSaveStatus('saved');
              setConflict(null);
            }}>Carregar a versão mais recente</button>
            <button className="ed-btn primary" onClick={() => {
              revisao.current = conflict.revisao;
              store.getState().setSaveStatus('dirty');
              setConflict(null);
              flush().catch(() => {});
            }}>Manter as minhas alterações</button>
          </div>
        </Modal>
      )}
    </EditorShell>
  );
}

function PublishDialog({ convite, evento, flush, onClose }: { convite: ConviteDTO; evento: EventoContexto; flush: () => Promise<void>; onClose: () => void }) {
  const [step, setStep] = useState<'confirm' | 'busy' | 'done' | 'error'>('confirm');
  const [result, setResult] = useState<{ url: string; links: number } | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const externo = evento.conviteModo === 'link_externo' && evento.siteUrl;

  const publish = async () => {
    setStep('busy');
    try {
      await flush();
      const r = await conviteApi.publicar(convite.id);
      setResult({ url: r.url_publica, links: r.links_atualizados });
      setStep('done');
    } catch (e) {
      setError(apiError(e));
      setStep('error');
    }
  };

  return (
    <Modal title={step === 'done' ? 'Convite publicado' : 'Publicar convite'} onClose={onClose}>
      {step === 'confirm' && (
        <>
          <p>A versão atual passa a ser a que os convidados veem. Pode continuar a editar e voltar a publicar quando quiser.</p>
          {externo && (
            <p style={{ background: '#fff7ed', color: '#9a3412', padding: 12, borderRadius: 8 }}>
              Este evento usa hoje um convite externo ({evento.siteUrl}). Ao publicar, os links já enviados aos convidados passam a abrir este convite.
            </p>
          )}
          <div className="ed-modal-actions">
            <button className="ed-btn" onClick={onClose}>Cancelar</button>
            <button className="ed-btn accent" onClick={publish}><LuSend size={15} /> Publicar agora</button>
          </div>
        </>
      )}
      {step === 'busy' && <p>A publicar…</p>}
      {step === 'error' && (
        <>
          <p style={{ color: 'var(--ed-danger)' }}>{error}</p>
          <div className="ed-modal-actions"><button className="ed-btn" onClick={onClose}>Fechar</button><button className="ed-btn primary" onClick={publish}>Tentar de novo</button></div>
        </>
      )}
      {step === 'done' && result && (
        <>
          <p>{result.links > 0 ? `Os ${result.links} links já enviados aos convidados mostram agora esta versão.` : 'O convite está disponível no endereço abaixo.'}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="ed-input" style={{ height: 36 }} readOnly value={result.url} onFocus={(e) => e.target.select()} />
            <button className="ed-btn" onClick={() => { navigator.clipboard.writeText(result.url); setCopied(true); }}>{copied ? <LuCheck size={15} /> : <LuCopy size={15} />}</button>
            <a className="ed-btn" href={result.url} target="_blank" rel="noreferrer"><LuExternalLink size={15} /></a>
          </div>
          <div className="ed-modal-actions"><button className="ed-btn primary" onClick={onClose}>Continuar a editar</button></div>
        </>
      )}
    </Modal>
  );
}

const TIPO: Record<Versao['tipo'], string> = { automatica: 'Automática', nomeada: 'Guardada', publicacao: 'Publicada' };

function VersionsDialog({ conviteId, store, onClose }: { conviteId: number; store: EditorStore; onClose: () => void }) {
  const [versoes, setVersoes] = useState<Versao[] | null>(null);
  const [nome, setNome] = useState('');
  const [busy, setBusy] = useState<number | 'save' | null>(null);
  const load = () => conviteApi.versoes(conviteId).then(setVersoes).catch(() => setVersoes([]));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal title="Histórico de versões" onClose={onClose}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input className="ed-input" style={{ height: 36 }} placeholder="Nome desta versão (ex.: Antes das cores novas)" value={nome} onChange={(e) => setNome(e.target.value)} />
        <button className="ed-btn primary" disabled={!nome.trim() || busy !== null} onClick={async () => { setBusy('save'); await conviteApi.criarVersao(conviteId, nome.trim()).catch(() => {}); setNome(''); setBusy(null); load(); }}>Guardar</button>
      </div>
      <div className="ed-hint" style={{ marginTop: -8 }}>A versão com nome guarda o último estado gravado do convite.</div>
      {versoes === null ? <p>A carregar…</p> : versoes.length === 0 ? <p>Ainda não há versões.</p> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 360, overflow: 'auto' }}>
          {versoes.map((v) => (
            <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, background: 'var(--ed-surface-2)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{v.nome || `Versão ${v.numero}`}{v.publicada && <span className="ed-chip" style={{ marginLeft: 8, background: 'var(--ed-accent-soft)', color: 'var(--ed-accent-text)' }}>no ar</span>}</div>
                <div style={{ color: 'var(--ed-text-3)', fontSize: 12 }}>{TIPO[v.tipo]} · {new Date(v.created_at).toLocaleString('pt-PT')}</div>
              </div>
              <button className="ed-btn sm" disabled={busy !== null} onClick={async () => {
                setBusy(v.id);
                try {
                  const full = await conviteApi.versao(conviteId, v.id);
                  store.getState().replaceDocument(migrateDocument(full.documento));
                  onClose();
                } finally { setBusy(null); }
              }}>{busy === v.id ? 'A abrir…' : 'Restaurar'}</button>
            </div>
          ))}
        </div>
      )}
      <div className="ed-hint">Restaurar substitui o rascunho atual (pode desfazer com Ctrl+Z).</div>
    </Modal>
  );
}

export function Modal({ title, children, onClose, wide }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="ed ed-modal-back" style={{ display: 'grid', position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`ed-modal${wide ? ' wide' : ''}`} role="dialog" aria-label={title}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 12 }}>
          <h3>{title}</h3>
          <button className="ed-icon-btn" onClick={onClose} aria-label="Fechar"><LuX size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FullMessage({ text, action }: { text: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="ed ed-screen center">
      <div style={{ textAlign: 'center', maxWidth: 420, padding: 24 }}>
        <p style={{ fontSize: 15, color: 'var(--ed-text-2)' }}>{text}</p>
        {action && <button className="ed-btn primary" onClick={action.onClick}>{action.label}</button>}
      </div>
    </div>
  );
}
