// Editor de templates do catálogo (admin). Mesmo editor; grava no catálogo em vez de num evento.
import { useEffect, useMemo, useRef, useState } from 'react';
import { LuSave } from 'react-icons/lu';
import { apiError, conviteApi, TEMPLATE_CATEGORIES, type Eu } from '../api';
import { createBlankDocument } from '../documento/factory';
import { migrateDocument } from '../documento/migrations';
import { sampleContext } from '../documento/sample';
import type { InviteDoc } from '../documento/schema';
import { EditorShell } from '../editor/EditorShell';
import { useAutosave, type PersistenceAdapter } from '../editor/state/persistence';
import { createEditorStore } from '../editor/state/store';
import { captureThumbnail } from '../editor/shell/thumbnail';
import { colorFor, useCollabConnection, useCollaboration, waitForSync } from '../editor/state/collab';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type * as Y from 'yjs';
import { FullMessage, Modal } from './ConviteEditorPage';

interface LoadedTemplateData {
  id: number | null;
  nome: string;
  categoria: string | null;
  doc: InviteDoc;
  colaboracao?: string;
  eu?: Eu;
}

export function TemplateEditorPage({ templateId, onBack }: { templateId: number | null; onBack: () => void }) {
  const [loaded, setLoaded] = useState<LoadedTemplateData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (templateId === null) {
      setLoaded({ id: null, nome: 'Novo template', categoria: 'Casamento', doc: createBlankDocument('Novo template') });
      return;
    }
    conviteApi.templateAdmin(templateId)
      .then((t) => setLoaded({ id: t.id, nome: t.nome, categoria: t.categoria, doc: migrateDocument(t.documento), colaboracao: t.colaboracao, eu: t.eu }))
      .catch((e) => setError(apiError(e)));
  }, [templateId]);

  if (error) return <FullMessage text={error} action={{ label: 'Voltar', onClick: onBack }} />;
  if (!loaded) return <FullMessage text="A abrir o template…" />;
  return <TemplateCollab initial={loaded} onBack={onBack} />;
}

/** Template existente: edição em tempo real (vários admins ao mesmo tempo), se possível. */
function TemplateCollab({ initial, onBack }: { initial: LoadedTemplateData; onBack: () => void }) {
  const me = useMemo(() => ({ name: initial.eu?.nome ?? 'Admin', color: colorFor(initial.eu?.nome ?? 'Admin') }), [initial.eu]);
  const conn = useCollabConnection(initial.colaboracao, me);
  if (conn.kind === 'connecting') return <FullMessage text="A abrir o template…" />;
  if (conn.kind === 'stale') {
    return <FullMessage text="Este template foi atualizado noutro lado. Recarregue para continuar com a versão mais recente." action={{ label: 'Recarregar', onClick: () => window.location.reload() }} />;
  }
  return <LoadedTemplate initial={initial} onBack={onBack} ydoc={conn.kind === 'ready' ? conn.ydoc : undefined} provider={conn.kind === 'ready' ? conn.provider : null} />;
}

function LoadedTemplate({ initial, onBack, ydoc, provider }: { initial: LoadedTemplateData; onBack: () => void; ydoc?: Y.Doc; provider: HocuspocusProvider | null }) {
  const id = useRef(initial.id);
  const [meta, setMeta] = useState({ nome: initial.nome, categoria: initial.categoria ?? '' });
  const [askMeta, setAskMeta] = useState(initial.id === null);
  // templates: só a equipa os edita
  const store = useMemo(() => createEditorStore(initial.doc, sampleContext(initial.categoria), ydoc, { advanced: true }), [initial, ydoc]);

  // sem tempo real: grava pela API, só depois de o template existir (a primeira gravação pede nome)
  const adapter = useMemo<PersistenceAdapter>(() => ({
    save: async (doc) => {
      if (id.current === null) return;
      await conviteApi.guardarTemplate({ id: id.current, nome: meta.nome, categoria: meta.categoria || undefined, documento: doc });
    },
  }), [meta]);
  useAutosave(store, provider ? null : adapter);
  useCollaboration(store, provider);

  const saveNow = async () => {
    let templateId: number;
    if (provider && id.current !== null) {
      // em tempo real o conteúdo já está no servidor: aqui só o nome e a categoria
      await waitForSync(provider);
      await conviteApi.atualizarTemplate(id.current, { nome: meta.nome, categoria: meta.categoria || null });
      templateId = id.current;
    } else {
      const r = await conviteApi.guardarTemplate({ id: id.current ?? undefined, nome: meta.nome, categoria: meta.categoria || undefined, documento: store.getState().doc });
      templateId = r.id;
    }
    id.current = templateId;
    store.getState().setSaveStatus('saved');
    // miniatura do catálogo, em segundo plano (não atrasa nem impede a gravação)
    captureThumbnail(store.getState().doc, sampleContext(meta.categoria))
      .then((blob) => conviteApi.miniaturaTemplate(templateId, blob))
      .catch((e) => console.warn('Miniatura do template não atualizada:', e));
  };

  return (
    <EditorShell
      store={store}
      topbar={{ onBack, primaryAction: { label: 'Guardar template', icon: <LuSave size={15} />, onClick: () => setAskMeta(true) } }}
    >
      {askMeta && (
        <Modal title="Template do catálogo" onClose={() => setAskMeta(false)}>
          <div className="ed-row"><label>Nome</label><div className="ed-ctl"><input className="ed-input" value={meta.nome} onChange={(e) => setMeta({ ...meta, nome: e.target.value })} /></div></div>
          <div className="ed-row"><label>Categoria</label><div className="ed-ctl">
            <select className="ed-select" value={meta.categoria} onChange={(e) => setMeta({ ...meta, categoria: e.target.value })}>
              {TEMPLATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div></div>
          <div className="ed-modal-actions">
            <button className="ed-btn" onClick={() => setAskMeta(false)}>Cancelar</button>
            <button className="ed-btn primary" disabled={!meta.nome.trim()} onClick={async () => { await saveNow(); setAskMeta(false); }}>Guardar</button>
          </div>
        </Modal>
      )}
    </EditorShell>
  );
}
