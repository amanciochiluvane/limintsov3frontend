// Editor de templates do catálogo (admin). Mesmo editor; grava no catálogo em vez de num evento.
import { useEffect, useMemo, useRef, useState } from 'react';
import { LuSave } from 'react-icons/lu';
import { apiError, conviteApi } from '../api';
import { createBlankDocument } from '../documento/factory';
import { migrateDocument } from '../documento/migrations';
import type { InviteDoc } from '../documento/schema';
import { EditorShell } from '../editor/EditorShell';
import { useAutosave, type PersistenceAdapter } from '../editor/state/persistence';
import { createEditorStore } from '../editor/state/store';
import { FullMessage, Modal } from './ConviteEditorPage';

/** Evento fictício para pré-visualizar templates com dados realistas. */
const SAMPLE_CONTEXT = {
  evento: { tipo: 'Casamento', data: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10), hora: '15:00', local: 'Quinta das Flores, Maputo', organizacao: 'Família Silva', galeria: [], protagonistas: ['Maria', 'João'] },
};

export function TemplateEditorPage({ templateId, onBack }: { templateId: number | null; onBack: () => void }) {
  const [loaded, setLoaded] = useState<{ id: number | null; nome: string; categoria: string | null; doc: InviteDoc } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (templateId === null) {
      setLoaded({ id: null, nome: 'Novo template', categoria: 'Casamento', doc: createBlankDocument('Novo template') });
      return;
    }
    conviteApi.template(templateId)
      .then((t) => setLoaded({ id: t.id, nome: t.nome, categoria: t.categoria, doc: migrateDocument(t.documento) }))
      .catch((e) => setError(apiError(e)));
  }, [templateId]);

  if (error) return <FullMessage text={error} action={{ label: 'Voltar', onClick: onBack }} />;
  if (!loaded) return <FullMessage text="A abrir o template…" />;
  return <LoadedTemplate initial={loaded} onBack={onBack} />;
}

function LoadedTemplate({ initial, onBack }: { initial: { id: number | null; nome: string; categoria: string | null; doc: InviteDoc }; onBack: () => void }) {
  const id = useRef(initial.id);
  const [meta, setMeta] = useState({ nome: initial.nome, categoria: initial.categoria ?? '' });
  const [askMeta, setAskMeta] = useState(initial.id === null);
  const store = useMemo(() => createEditorStore(initial.doc, SAMPLE_CONTEXT), [initial]);

  // só grava automaticamente depois de o template existir (primeira gravação pede nome)
  const adapter = useMemo<PersistenceAdapter>(() => ({
    save: async (doc) => {
      if (id.current === null) return;
      await conviteApi.guardarTemplate({ id: id.current, nome: meta.nome, categoria: meta.categoria || undefined, documento: doc });
    },
  }), [meta]);
  useAutosave(store, adapter);

  const saveNow = async () => {
    const r = await conviteApi.guardarTemplate({ id: id.current ?? undefined, nome: meta.nome, categoria: meta.categoria || undefined, documento: store.getState().doc });
    id.current = r.id;
    store.getState().setSaveStatus('saved');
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
              {['Casamento', 'Noivado', 'Aniversário', 'Batizado', 'Graduação', 'Corporativo', 'Outro'].map((c) => <option key={c}>{c}</option>)}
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
