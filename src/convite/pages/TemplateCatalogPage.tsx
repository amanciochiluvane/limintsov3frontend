// Gestão do catálogo de templates (admin): rever, ativar/desativar, renomear e categorizar
// os templates, um a um ou vários de uma vez, e abrir cada um no editor.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LuArrowLeft, LuCheck, LuLink, LuPencil, LuPlus, LuSearch, LuTrash2, LuTriangleAlert, LuX } from 'react-icons/lu';
import { apiError, conviteApi, TEMPLATE_CATEGORIES, type TemplateAdmin, type TemplatePatch } from '../api';
import { Toggle } from '../editor/inspector/controls';
import { Modal } from './ConviteEditorPage';
import { ImportarLinkModal } from './ImportarLinkModal';
import { TemplatePreviewModal } from './TemplatePreviewModal';
import '../editor/editor.css';
import './catalog.css';

type Status = 'todos' | 'ativos' | 'revisao';

export function TemplateCatalogPage({ onBack, onEdit, onNew, importar: pedirImportar, onImportarFechado }: {
  /** Abre logo o diálogo de importar por link. */
  importar?: boolean;
  onImportarFechado?: () => void;
  onBack: () => void;
  onEdit: (id: number) => void;
  onNew: () => void;
}) {
  const [templates, setTemplates] = useState<TemplateAdmin[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status>('todos');
  const [cat, setCat] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [importar, setImportar] = useState(!!pedirImportar);
  useEffect(() => { if (pedirImportar) setImportar(true); }, [pedirImportar]);
  const [apagar, setApagar] = useState<TemplateAdmin | null>(null);
  const [aApagar, setAApagar] = useState(false);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    conviteApi.templatesAdmin().then(setTemplates).catch((e) => { setError(apiError(e)); setTemplates([]); });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  /** Altera localmente já, e desfaz se o servidor recusar. */
  const update = useCallback(async (ids: number[], patch: TemplatePatch, message?: string) => {
    const before = templates;
    setTemplates((list) => list?.map((t) => (ids.includes(t.id) ? { ...t, ...patch } : t)) ?? null);
    try {
      if (ids.length === 1) await conviteApi.atualizarTemplate(ids[0], patch);
      else await conviteApi.atualizarTemplates(ids, patch);
      if (message) setToast({ text: message });
    } catch (e) {
      setTemplates(before);
      setToast({ text: `Não foi possível guardar: ${apiError(e)}`, error: true });
    }
  }, [templates]);

  const apagarRascunho = async (t: TemplateAdmin) => {
    setAApagar(true);
    try {
      await conviteApi.descartarImportado(t.id);
      setTemplates((list) => list?.filter((x) => x.id !== t.id) ?? null);
      setSelected((s) => { const next = new Set(s); next.delete(t.id); return next; });
      setToast({ text: 'Rascunho apagado.' });
    } catch (e) {
      setToast({ text: `Não foi possível apagar: ${apiError(e)}`, error: true });
    } finally {
      setAApagar(false);
      setApagar(null);
    }
  };

  const counts = useMemo(() => {
    const list = templates ?? [];
    const byCat = new Map<string, number>();
    for (const t of list) byCat.set(t.categoria ?? 'Sem categoria', (byCat.get(t.categoria ?? 'Sem categoria') ?? 0) + 1);
    return { total: list.length, ativos: list.filter((t) => t.ativo).length, byCat };
  }, [templates]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (templates ?? []).filter((t) =>
      (status === 'todos' || (status === 'ativos') === t.ativo) &&
      (!cat || (t.categoria ?? 'Sem categoria') === cat) &&
      (!term || t.nome.toLowerCase().includes(term)));
  }, [templates, q, status, cat]);

  const toggleSelect = (id: number) => setSelected((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const allVisibleSelected = list.length > 0 && list.every((t) => selected.has(t.id));
  const selectVisible = () => setSelected(allVisibleSelected ? new Set() : new Set(list.map((t) => t.id)));
  const bulk = async (patch: Omit<TemplatePatch, 'nome'>, message: string) => {
    await update([...selected], patch, message);
    setSelected(new Set());
  };

  const preview = templates?.find((t) => t.id === previewId) ?? null;

  return (
    <div className="ed ed-screen cat">
      <div className="cat-wrap">
        <button className="ed-btn ghost" onClick={onBack}><LuArrowLeft size={16} /> Painel</button>

        <header className="cat-header">
          <div>
            <h1>Catálogo de convites</h1>
            <p>
              {templates === null ? 'A carregar…' : <><strong>{counts.ativos}</strong> visíveis para os clientes · <strong>{counts.total - counts.ativos}</strong> em revisão</>}
            </p>
          </div>
          <div className="cat-header-actions">
            <button className="ed-btn" onClick={() => setImportar(true)}><LuLink size={16} /> Importar de link</button>
            <button className="ed-btn primary" onClick={onNew}><LuPlus size={16} /> Novo template</button>
          </div>
        </header>

        <div className="cat-toolbar">
          <div className="ed-search cat-search">
            <LuSearch size={16} /><input placeholder="Procurar pelo nome…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="ed-seg">
            {([['todos', 'Todos'], ['ativos', 'Ativos'], ['revisao', 'Em revisão']] as const).map(([k, label]) => (
              <button key={k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="cat-cats">
          <button className={`cat-cat${!cat ? ' on' : ''}`} onClick={() => setCat(null)}>Todas <span>{counts.total}</span></button>
          {[...counts.byCat].sort((a, b) => b[1] - a[1]).map(([c, n]) => (
            <button key={c} className={`cat-cat${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>{c} <span>{n}</span></button>
          ))}
        </div>

        {list.length > 0 && (
          <div className="cat-listhead">
            <label className="cat-selectall">
              <input type="checkbox" checked={allVisibleSelected} onChange={selectVisible} />
              Selecionar os {list.length} visíveis
            </label>
          </div>
        )}

        <div className="cat-grid">
          {list.map((t) => (
            <article key={t.id} className={`cat-card${selected.has(t.id) ? ' selected' : ''}`}>
              <button className="cat-thumb" onClick={() => setPreviewId(t.id)} aria-label={`Pré-visualizar ${t.nome}`}>
                {t.thumbnail_url
                  ? <img src={t.thumbnail_url} alt="" loading="lazy" draggable={false} />
                  : <span className="cat-thumb-empty">Sem miniatura</span>}
                <span className={`cat-status${t.ativo ? ' on' : ''}`}>{t.ativo ? 'Ativo' : 'Em revisão'}</span>
              </button>
              <label className="cat-check" title="Selecionar">
                <input type="checkbox" checked={selected.has(t.id)} onChange={() => toggleSelect(t.id)} />
              </label>
              <div className="cat-card-body">
                <div className="cat-card-title" title={t.nome}>{t.nome}</div>
                <div className="cat-card-meta">
                  <span>{t.categoria ?? 'Sem categoria'}</span>
                  {t.avisos > 0 && (
                    <span className="cat-warn" title="Partes do convite original que não foram convertidas: convém rever antes de ativar">
                      <LuTriangleAlert size={12} /> {t.avisos}
                    </span>
                  )}
                </div>
                <div className="cat-card-actions">
                  <label className="cat-switch">
                    <Toggle value={t.ativo} onChange={(on) => update([t.id], { ativo: on }, on ? 'Template ativado: já aparece aos clientes.' : 'Template desativado.')} />
                    {t.ativo ? 'Visível' : 'Oculto'}
                  </label>
                  <span className="cat-card-btns">
                    {rascunhoImportado(t) && (
                      <button className="ed-icon-btn cat-apagar" title="Apagar rascunho" aria-label={`Apagar o rascunho ${t.nome}`} onClick={() => setApagar(t)}><LuTrash2 size={15} /></button>
                    )}
                    <button className="ed-btn sm" onClick={() => onEdit(t.id)}><LuPencil size={13} /> Editar</button>
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {templates === null && <div className="ed-empty">A carregar o catálogo…</div>}
        {templates !== null && list.length === 0 && !error && <div className="ed-empty">Nenhum template corresponde à procura.</div>}
        {error && <div className="ed-empty">Não foi possível carregar o catálogo: {error}</div>}
      </div>

      {selected.size > 0 && (
        <div className="cat-bulk" role="toolbar" aria-label="Ações para os templates selecionados">
          <strong>{selected.size} selecionado{selected.size > 1 ? 's' : ''}</strong>
          <button className="ed-btn sm accent" onClick={() => bulk({ ativo: true }, `${selected.size} templates ativados.`)}><LuCheck size={14} /> Ativar</button>
          <button className="ed-btn sm" onClick={() => bulk({ ativo: false }, `${selected.size} templates desativados.`)}>Desativar</button>
          <select
            className="ed-select cat-bulk-select"
            value=""
            onChange={(e) => e.target.value && bulk({ categoria: e.target.value }, `Categoria alterada para ${e.target.value}.`)}
          >
            <option value="">Mudar categoria…</option>
            {TEMPLATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button className="ed-icon-btn" onClick={() => setSelected(new Set())} aria-label="Limpar seleção"><LuX size={16} /></button>
        </div>
      )}

      {preview && (
        <TemplatePreviewModal
          src={`/admin/templates/${preview.id}/ver`}
          title={preview.nome}
          subtitle={preview.categoria ?? 'Sem categoria'}
          onClose={() => setPreviewId(null)}
        >
          <TemplateDetails template={preview} onUpdate={(patch, msg) => update([preview.id], patch, msg)} onEdit={() => onEdit(preview.id)} />
        </TemplatePreviewModal>
      )}

      {apagar && (
        <Modal title="Apagar rascunho" onClose={() => !aApagar && setApagar(null)}>
          <p>Apagar “{apagar.nome}”? As alterações feitas no editor também se perdem. Pode voltar a importar o convite pelo link.</p>
          <div className="ed-modal-actions">
            <button className="ed-btn" autoFocus onClick={() => setApagar(null)} disabled={aApagar}>Cancelar</button>
            <button className="ed-btn cat-apagar-sim" onClick={() => apagarRascunho(apagar)} disabled={aApagar}><LuTrash2 size={15} /> {aApagar ? 'A apagar…' : 'Apagar'}</button>
          </div>
        </Modal>
      )}

      {importar && <ImportarLinkModal onClose={() => { setImportar(false); onImportarFechado?.(); }} onEdit={onEdit} onCreated={() => { conviteApi.templatesAdmin().then(setTemplates).catch(() => {}); }} />}

      {toast && <div className={`cat-toast${toast.error ? ' error' : ''}`} role="status">{toast.text}</div>}
    </div>
  );
}

/** Só os rascunhos importados por link se apagam: os modelos do catálogo desativam-se. */
const rascunhoImportado = (t: TemplateAdmin) => t.origem === 'link' && !t.ativo;

function TemplateDetails({ template, onUpdate, onEdit }: {
  template: TemplateAdmin;
  onUpdate: (patch: TemplatePatch, message?: string) => void;
  onEdit: () => void;
}) {
  const [nome, setNome] = useState(template.nome);
  useEffect(() => setNome(template.nome), [template.nome]);
  const saveName = () => {
    const v = nome.trim();
    if (!v) setNome(template.nome);
    else if (v !== template.nome) onUpdate({ nome: v }, 'Nome guardado.');
  };

  return (
    <div className="cat-details">
      <div className="ed-row"><label>Nome</label><div className="ed-ctl">
        <input className="ed-input" value={nome} onChange={(e) => setNome(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
      </div></div>
      <div className="ed-row"><label>Categoria</label><div className="ed-ctl">
        <select className="ed-select" value={template.categoria ?? ''} onChange={(e) => onUpdate({ categoria: e.target.value || null }, 'Categoria guardada.')}>
          <option value="">Sem categoria</option>
          {TEMPLATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div></div>
      <div className="ed-row"><label>Visível para os clientes</label><div className="ed-ctl">
        <Toggle value={template.ativo} onChange={(on) => onUpdate({ ativo: on }, on ? 'Template ativado: já aparece aos clientes.' : 'Template desativado.')} />
      </div></div>
      {template.avisos > 0 && (
        <p className="cat-note"><LuTriangleAlert size={14} /> {template.avisos} parte{template.avisos > 1 ? 's' : ''} do convite original não {template.avisos > 1 ? 'foram convertidas' : 'foi convertida'} (por exemplo, efeitos com código próprio). Reveja no editor antes de ativar.</p>
      )}
      <p className="cat-note muted">Os nomes, datas e locais aparecem com dados de exemplo; cada cliente vê os do seu evento.</p>
      <button className="ed-btn primary block" onClick={onEdit}><LuPencil size={15} /> Abrir no editor</button>
    </div>
  );
}
