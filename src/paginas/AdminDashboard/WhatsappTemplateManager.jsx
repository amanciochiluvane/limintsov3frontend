import { useState } from 'react';
import './WhatsAppTemplateManager.css';
import {
  useTemplates,
  useAvailableSources,
  useCreateTemplate,
  useUpdateTemplate,
  useDeleteTemplate,
  usePacoteTemplates,
  useUpsertPacoteTemplate,
  useDeletePacoteTemplate,
  useEventoTemplates,
  useUpsertEventoTemplate,
  useDeleteEventoTemplate,
} from '../../hooks/useWhatsappTemplates';
import { useAllEventos } from '../../hooks/useAdmin';

const TIPOS_ENVIO = [
  { value: 'convite',                  label: 'Convite' },
  { value: 'lembrete_confirmados',     label: 'Lembrete (confirmados)' },
  { value: 'lembrete_nao_confirmados', label: 'Lembrete (não confirmados)' },

];

const SOURCE_LABELS = {
  'convidado.nome':          'Nome do convidado',
  'protagonistas.nomes':     'Nomes dos protagonistas',
  'evento.data_formatada':   'Data do evento',
};

const TIPO_COLOR = {
  convite:                  'indigo',
  lembrete_confirmados:     'emerald',
  lembrete_nao_confirmados: 'amber',
  '7_dias':                 'amber',
  '1_dia':                  'rose',
};

const Badge = ({ children, color = 'indigo' }) => (
  <span className={`wtm-badge wtm-badge-${color}`}>{children}</span>
);

const Spinner = () => (
  <svg className="wtm-spinner" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

const EmptyState = ({ message }) => (
  <div className="wtm-empty">
    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
    <p>{message}</p>
  </div>
);

const TemplateModal = ({ template, sources, onClose }) => {
  const createMutation = useCreateTemplate();
  const updateMutation = useUpdateTemplate();
  const isEdit = !!template?.id;

  const [form, setForm] = useState({
    nome:          template?.nome          || '',
    template_name: template?.template_name || '',
    language_code: template?.language_code || 'pt_PT',
    tipo:          template?.tipo          || 'convite',
    body_params:   template?.body_params   || [],
  });

  const mutation = isEdit ? updateMutation : createMutation;

  const handleAddParam = () => {
    if (form.body_params.length >= 10) return;
    setForm(f => ({ ...f, body_params: [...f.body_params, sources[0] || ''] }));
  };

  const handleParamChange = (index, value) => {
    setForm(f => {
      const p = [...f.body_params];
      p[index] = value;
      return { ...f, body_params: p };
    });
  };

  const handleRemoveParam = (index) => {
    setForm(f => ({ ...f, body_params: f.body_params.filter((_, i) => i !== index) }));
  };

  // Keep nome and template_name in sync via a single handler
  const handleNameChange = (e) => {
    const value = e.target.value;
    setForm(f => ({ ...f, nome: value, template_name: value }));
  };

  const handleSubmit = async () => {
  if (!form.nome || !form.template_name || !form.tipo) return;
  try {
      if (isEdit) {
        await mutation.mutateAsync({ id: template.id, ...form });
      } else {
        await mutation.mutateAsync(form);
      }
      onClose();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="wtm-overlay">
      <div className="wtm-modal">
        <div className="wtm-modal-header">
          <h2>{isEdit ? 'Editar template' : 'Novo template'}</h2>
        
        </div>

        <div className="wtm-modal-body">
          {/* Single field — value written to both nome and template_name */}
          <div className="wtm-field">
            <label>
              Nome do template{' '}
              
            </label>
            <input
              className="wtm-input mono"
             
              value={form.nome}
              onChange={handleNameChange}
            />
          </div>

          <div className="wtm-grid-2">
            <div className="wtm-field">
              <label>Tipo de envio</label>
              <select
                className="wtm-select"
                value={form.tipo}
                onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))}
              >
                {TIPOS_ENVIO.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="wtm-field">
              <label>Idioma</label>
              <input
                className="wtm-input"
                value={form.language_code}
                onChange={e => setForm(f => ({ ...f, language_code: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <div className="wtm-params-header">
              <label>
                Body params <span>(ordem = posição no Meta)</span>
              </label>
              <button className="wtm-btn-link" onClick={handleAddParam}>
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Adicionar {'{{'+(form.body_params.length + 1)+'}}'}
              </button>
            </div>

            {form.body_params.length === 0 && (
              <p className="wtm-no-params">Este template não tem parâmetros dinâmicos.</p>
            )}

            <div className="wtm-param-rows">
              {form.body_params.map((param, i) => (
                <div key={i} className="wtm-param-row">
                  <span className="pos">{'{{'+(i+1)+'}}'}</span>
                  <select
                    value={param}
                    onChange={e => handleParamChange(i, e.target.value)}
                  >
                    {sources.map(s => (
                      <option key={s} value={s}>{SOURCE_LABELS[s] || s}</option>
                    ))}
                  </select>
                  <button className="wtm-remove-btn" onClick={() => handleRemoveParam(i)}>
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>

        <div className="wtm-modal-footer">
          <button className="wtm-btn-ghost" onClick={onClose}>Cancelar</button>
          <button
            className="wtm-btn-primary"
            onClick={handleSubmit}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <Spinner />}
            {isEdit ? 'Guardar alterações' : 'Criar template'}
          </button>
        </div>
      </div>
    </div>
  );
};

const AssociationPanel = ({ title, subtitle, id, mode }) => {
  const isPacote = mode === 'pacote';

  const { data: associations = [], isLoading } = isPacote
    ? usePacoteTemplates(id)
    : useEventoTemplates(id);

  const upsert = isPacote
    ? useUpsertPacoteTemplate(id)
    : useUpsertEventoTemplate(id);

  const remove = isPacote
    ? useDeletePacoteTemplate(id)
    : useDeleteEventoTemplate(id);

  const { data: allTemplates = [] } = useTemplates();
  const [newTipo, setNewTipo] = useState('convite');
  const [newTemplateId, setNewTemplateId] = useState('');

  const usedTipos = new Set(associations.map(a => a.tipo));

  const handleAdd = async () => {
    if (!newTipo || !newTemplateId) return;
    await upsert.mutateAsync({ tipo: newTipo, template_id: Number(newTemplateId) });
    setNewTemplateId('');
  };

  return (
    <div className="wtm-assoc-panel">
      <div className="wtm-assoc-panel-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="wtm-assoc-panel-body">
        {isLoading ? (
          <div className="wtm-spinner-center"><Spinner /></div>
        ) : (
          <div className="wtm-assoc-list">
            {associations.length === 0 && (
              <p className="wtm-no-assoc">Nenhuma associação configurada.</p>
            )}
            {associations.map(a => (
              <div key={a.tipo} className="wtm-assoc-row">
                <div className="wtm-assoc-row-info">
                  <Badge color="slate">
                    {TIPOS_ENVIO.find(t => t.value === a.tipo)?.label || a.tipo}
                  </Badge>
                  <span className="assoc-nome">{a.nome}</span>
                  <span className="assoc-meta">{a.template_name}</span>
                </div>
                <button
                  className="wtm-icon-btn delete"
                  onClick={() => remove.mutateAsync(a.tipo)}
                >
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="wtm-assoc-add">
          <select
            className="wtm-select-sm"
            value={newTipo}
            onChange={e => setNewTipo(e.target.value)}
          >
            {TIPOS_ENVIO.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          <select
            className="wtm-select-sm flex-1"
            value={newTemplateId}
            onChange={e => setNewTemplateId(e.target.value)}
          >
            <option value="">Escolher template…</option>
            {allTemplates
              .filter(t => t.tipo === newTipo)
              .map(t => (
                <option key={t.id} value={t.id}>{t.nome}</option>
              ))}
          </select>

          <button
            className="wtm-btn-sm"
            onClick={handleAdd}
            disabled={!newTemplateId || upsert.isPending}
          >
            {upsert.isPending ? <Spinner /> : (usedTipos.has(newTipo) ? 'Actualizar' : 'Associar')}
          </button>
        </div>
      </div>
    </div>
  );
};

const TemplateRow = ({ template, sources, onEdit }) => {
  const [expanded, setExpanded] = useState(false);
  const deleteMutation = useDeleteTemplate();

  const handleDelete = async () => {
    if (!window.confirm(`Apagar "${template.nome}"?`)) return;
    try {
      await deleteMutation.mutateAsync(template.id);
    } catch (e) {
      alert(e?.response?.data?.error || 'Erro ao apagar. Verifica se está em uso.');
    }
  };

  const color = TIPO_COLOR[template.tipo] || 'slate';

  return (
    <div className="wtm-card">
      <div className="wtm-card-row" onClick={() => setExpanded(e => !e)}>
        <div className="wtm-card-row-info">
          <div className="name-row">
            <span>{template.nome}</span>
            <Badge color={color}>
              {TIPOS_ENVIO.find(t => t.value === template.tipo)?.label || template.tipo}
            </Badge>
          </div>
          <p className="meta-name">{template.template_name}</p>
        </div>

        <div className="wtm-card-row-actions">
          <span className="wtm-param-count">{template.body_params?.length || 0} param(s)</span>
          <button
            className="wtm-icon-btn edit"
            onClick={e => { e.stopPropagation(); onEdit(template); }}
          >
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            className="wtm-icon-btn delete"
            onClick={e => { e.stopPropagation(); handleDelete(); }}
            disabled={deleteMutation.isPending}
          >
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
          <svg
            className={`wtm-chevron${expanded ? ' open' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {expanded && (
        <div className="wtm-card-detail">
          <div className="wtm-param-list">
            {template.body_params?.map((source, i) => (
              <div key={i} className="wtm-param-item">
                <span className="pos">{'{{'+(i+1)+'}}'}</span>
                <span className="label">{SOURCE_LABELS[source] || source}</span>
                <span className="source">({source})</span>
              </div>
            ))}
          </div>
          <div className="wtm-fixed-note">
            <span>Header → foto de perfil do evento (fixo)</span>
            <span>Button → link do convite (fixo)</span>
          </div>
        </div>
      )}
    </div>
  );
};

const WhatsAppTemplateManager = ({ pacotes = [] }) => {
  const [tab, setTab] = useState('templates');
  const [selectedPacoteId, setSelectedPacoteId] = useState(pacotes[0]?.id || null);
  const [selectedEventoId, setSelectedEventoId] = useState(null);
  const [eventoSearch, setEventoSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const { data: templates = [], isLoading } = useTemplates();
  const { data: sources = [] } = useAvailableSources();
  const { data: eventos = [] } = useAllEventos();


  const openCreate = () => { setEditingTemplate(null); setModalOpen(true); };
  const openEdit   = (t) => { setEditingTemplate(t);    setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditingTemplate(null); };

  const tabs = [
    { key: 'templates', label: 'Templates' },
    { key: 'pacotes',   label: 'Defaults por pacote' },
    { key: 'evento',    label: 'Override por evento' },
  ];

  const grouped = templates.reduce((acc, t) => {
    if (!acc[t.tipo]) acc[t.tipo] = [];
    acc[t.tipo].push(t);
    return acc;
  }, {});

  const eventosFiltrados = eventos.filter(ev =>
    ev.user_email?.toLowerCase().includes(eventoSearch.toLowerCase()) ||
    ev.tipo_evento?.toLowerCase().includes(eventoSearch.toLowerCase())
  );

  const eventoSelecionado = eventos.find(e => e.id === selectedEventoId);

  return (
    <div className="wtm-root">
      <div className="wtm-container">
        <div className="wtm-header">
          <div className="wtm-header-text">
            <h1>Templates WhatsApp</h1>
          </div>
          {tab === 'templates' && (
            <button className="wtm-btn-primary" onClick={openCreate}>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Novo template
            </button>
          )}
        </div>

        <div className="wtm-tabs">
          {tabs.map(t => (
            <button
              key={t.key}
              className={`wtm-tab${tab === t.key ? ' active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'templates' && (
          <div>
            {isLoading ? (
              <div className="wtm-spinner-center"><Spinner /></div>
            ) : templates.length === 0 ? (
              <EmptyState message="Nenhum template criado. Começa por adicionar um." />
            ) : (
              Object.entries(grouped).map(([tipo, list]) => (
                <div key={tipo} className="wtm-template-group">
                  <p className="wtm-group-label">
                    {TIPOS_ENVIO.find(t => t.value === tipo)?.label || tipo}
                  </p>
                  <div className="wtm-cards">
                    {list.map(t => (
                      <TemplateRow
                        key={t.id}
                        template={t}
                        sources={sources}
                        onEdit={openEdit}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'pacotes' && (
          <div>
            <div className="wtm-pacote-pills">
              {pacotes.map(p => (
                <button
                  key={p.id}
                  className={`wtm-pacote-pill${selectedPacoteId === p.id ? ' active' : ''}`}
                  onClick={() => setSelectedPacoteId(p.id)}
                >
                  {p.nome}
                </button>
              ))}
            </div>

            {selectedPacoteId ? (
              <AssociationPanel
                key={selectedPacoteId}
                title={`Templates do pacote ${pacotes.find(p => p.id === selectedPacoteId)?.nome}`}
                subtitle="Define qual template é usado por defeito para cada tipo de envio"
                id={selectedPacoteId}
                mode="pacote"
              />
            ) : (
              <EmptyState message="Selecciona um pacote para configurar os templates." />
            )}
          </div>
        )}

        {tab === 'evento' && (
          <div>
            <div className="wtm-evento-search">
              <input
                className="wtm-input"
                placeholder="Pesquisar por email ou tipo de evento…"
                value={eventoSearch}
                onChange={e => setEventoSearch(e.target.value)}
              />
            </div>

            <div className="wtm-pacote-pills">
              {eventosFiltrados.map(ev => (
                <button
                  key={ev.id}
                  className={`wtm-pacote-pill${selectedEventoId === ev.id ? ' active' : ''}`}
                  onClick={() => setSelectedEventoId(ev.id)}
                >
                  <span className="wtm-pill-main">{ev.user_email || `Evento #${ev.id}`}</span>
                  <span className="wtm-pill-sub">{ev.tipo_evento}</span>
                </button>
              ))}
              {eventosFiltrados.length === 0 && (
                <p className="wtm-no-assoc">Nenhum evento encontrado.</p>
              )}
            </div>

            {selectedEventoId ? (
              <AssociationPanel
                key={selectedEventoId}
                title={`Override — ${eventoSelecionado?.user_email || `Evento #${selectedEventoId}`}`}
                subtitle="Substitui os defaults do pacote. Tem prioridade máxima."
                id={selectedEventoId}
                mode="evento"
              />
            ) : (
              <EmptyState message="Selecciona um evento para configurar o override." />
            )}
          </div>
        )}
      </div>

      {modalOpen && (
        <TemplateModal
          template={editingTemplate}
          sources={sources}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

export default WhatsAppTemplateManager;