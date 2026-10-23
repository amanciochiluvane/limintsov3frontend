import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FaArrowLeft,
  FaSync,
  FaRedo,
  FaPaperPlane,
  FaWhatsapp,
  FaEnvelope,
  FaSearch,
  FaExclamationTriangle,
} from 'react-icons/fa';

import { useLoteDetalhe, useEnviarCampanha } from '../../../hooks/useMensagensManuais';
import EnvioForm from './EnvioForm';
import MensagensRecebidas from './MensagensRecebidas';
import {
  STATUS_LABELS,
  STATUS_COLORS,
  formatDateTime,
  formatDateLong,
  getLoteConfig,
  resumirLote,
  inferBodyParams,
  inferBotoes,
  buildPayloadFromRow,
  rowsToDestinatarios,
} from '../utils/loteUtils';

const Badge = ({ status }) => (
  <span className={`emm-badge emm-badge-${STATUS_COLORS[status] || 'slate'}`}>
    {STATUS_LABELS[status] || status}
  </span>
);

const TABS = [
  { key: 'destinatarios', label: 'Destinatários' },
  { key: 'reenviar', label: 'Editar e reenviar' },
  { key: 'recebidas', label: 'Respostas recebidas' },
];

const LoteDetalhe = () => {
  const { loteId } = useParams();
  const navigate = useNavigate();

  const [tab, setTab] = useState('destinatarios');
  const [search, setSearch] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [selecionados, setSelecionados] = useState(new Set());
  const [reenvioDestinos, setReenvioDestinos] = useState([]);
  const [reenviandoId, setReenviandoId] = useState(null);

  const { data: rows = [], isLoading, refetch, isFetching } = useLoteDetalhe(loteId);
  const enviarCampanha = useEnviarCampanha();

  const config = useMemo(() => getLoteConfig(rows), [rows]);
  const resumo = useMemo(() => resumirLote(rows), [rows]);

  const linhas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const okStatus = !filtroStatus || r.status === filtroStatus;
      const okSearch =
        !q ||
        (r.nome_destinatario || '').toLowerCase().includes(q) ||
        (r.contacto || '').toLowerCase().includes(q);
      return okStatus && okSearch;
    });
  }, [rows, search, filtroStatus]);

  const preset = useMemo(
    () => ({
      nomeLote: `${config.nome_lote} — reenvio`,
      canal: config.canal,
      modoContactos: config.modo_contactos,
      eventoId: config.evento_id,
      templateName: config.template_name,
      languageCode: config.language_code,
      headerImagemUrl: config.header_media_url,
      assunto: config.assunto,
      corpoEmail: config.corpo_email,
      bodyParams: inferBodyParams(rows),
      botoes: inferBotoes(rows),
    }),
    [config, rows]
  );

  const abrirReenvio = (alvo) => {
    let selecao = [];
    if (alvo === 'todos') selecao = rows;
    else if (alvo === 'falhas') selecao = rows.filter((r) => r.status === 'falha');
    else if (alvo === 'pendentes') selecao = rows.filter((r) => r.status === 'pendente');
    else selecao = rows.filter((r) => selecionados.has(r.id));

    if (selecao.length === 0) {
      toast.error('Nenhum destinatário nessa selecção.');
      return;
    }
    setReenvioDestinos(rowsToDestinatarios(selecao));
    setTab('reenviar');
  };

  const reenviarLinha = async (row) => {
    if (!window.confirm(`Reenviar a mensagem para ${row.nome_destinatario} (${row.contacto})?`)) return;
    try {
      setReenviandoId(row.id);
      const res = await enviarCampanha.mutateAsync(
        buildPayloadFromRow(row, `${config.nome_lote} — reenvio individual`)
      );
      toast.success('Mensagem reenviada.');
      navigate(`/admin/envio-manual/lotes/${res.lote_id}`);
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Erro ao reenviar.');
    } finally {
      setReenviandoId(null);
    }
  };

  const toggleLinha = (id) =>
    setSelecionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleTodas = () => {
    if (selecionados.size === linhas.length) setSelecionados(new Set());
    else setSelecionados(new Set(linhas.map((r) => r.id)));
  };

  if (isLoading) return <p className="emm-hint">A carregar lote…</p>;

  if (rows.length === 0) {
    return (
      <div className="emm-empty">
        <FaExclamationTriangle />
        <p>Lote não encontrado ou já sem mensagens.</p>
        <button className="emm-btn-ghost" onClick={() => navigate('/admin/envio-manual')}>
          <FaArrowLeft /> Voltar aos lotes
        </button>
      </div>
    );
  }

  return (
    <div className="emm-detalhe">
      <div className="emm-detalhe-head">
        <button className="emm-btn-link" onClick={() => navigate('/admin/envio-manual')}>
          <FaArrowLeft /> Lotes
        </button>

        <div className="emm-detalhe-title">
          <h2>{config.nome_lote}</h2>
          <div className="emm-detalhe-meta">
            <span className={`emm-tag emm-tag-${config.canal}`}>
              {config.canal === 'whatsapp' ? <FaWhatsapp /> : <FaEnvelope />} {config.canal}
            </span>
            <span className="emm-tag">
              {config.modo_contactos === 'evento' ? 'Convidados de evento' : 'Lista de contactos'}
            </span>
            {config.canal === 'whatsapp' && config.template_name && (
              <span className="emm-tag">template: {config.template_name}</span>
            )}
            {config.canal === 'email' && config.assunto && (
              <span className="emm-tag">assunto: {config.assunto.slice(0, 40)}</span>
            )}
            <span className="emm-hint">{formatDateLong(config.created_at)}</span>
          </div>
        </div>

        <div className="emm-detalhe-actions">
          <button className="emm-btn-ghost" onClick={() => refetch()} disabled={isFetching}>
            <FaSync className={isFetching ? 'emm-spin' : ''} /> Atualizar
          </button>
          <button className="emm-btn-primary" onClick={() => abrirReenvio('todos')}>
            <FaRedo /> Reenviar a todos
          </button>
        </div>
      </div>

      <div className="emm-kpis emm-kpis-sm">
        <div className="emm-kpi">
          <span className="emm-kpi-valor">{resumo.total}</span>
          <span className="emm-kpi-label">Total</span>
        </div>
        <div className="emm-kpi emm-kpi-ok">
          <span className="emm-kpi-valor">{resumo.entregue + resumo.visto}</span>
          <span className="emm-kpi-label">Entregues / vistas</span>
        </div>
        <div className="emm-kpi">
          <span className="emm-kpi-valor">{resumo.enviado}</span>
          <span className="emm-kpi-label">Enviadas</span>
        </div>
        <div className="emm-kpi emm-kpi-warn">
          <span className="emm-kpi-valor">{resumo.pendente}</span>
          <span className="emm-kpi-label">Pendentes</span>
        </div>
        <div className="emm-kpi emm-kpi-bad">
          <span className="emm-kpi-valor">{resumo.falha}</span>
          <span className="emm-kpi-label">Falhas</span>
        </div>
      </div>

      <div className="emm-tabs">
        {TABS.map((t) => (
          <button key={t.key} className={`emm-tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'destinatarios' && (
        <>
          <div className="emm-toolbar">
            <div className="emm-search-box">
              <FaSearch />
              <input
                placeholder="Pesquisar destinatário…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="emm-select emm-select-sm"
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
            >
              <option value="">Todos os estados</option>
              {Object.keys(STATUS_LABELS).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <div className="emm-toolbar-right">
              <button className="emm-btn-ghost" onClick={() => abrirReenvio('falhas')}>
                <FaRedo /> Reenviar só às falhas
              </button>
              <button
                className="emm-btn-ghost"
                onClick={() => abrirReenvio('selecionados')}
                disabled={selecionados.size === 0}
              >
                <FaRedo /> Reenviar aos seleccionados ({selecionados.size})
              </button>
            </div>
          </div>

          <div className="emm-table-wrap">
            <table className="emm-table">
              <thead>
                <tr>
                  <th className="emm-th-check">
                    <input
                      type="checkbox"
                      checked={linhas.length > 0 && selecionados.size === linhas.length}
                      onChange={toggleTodas}
                    />
                  </th>
                  <th>Destinatário</th>
                  <th>Contacto</th>
                  <th>Estado</th>
                  <th>Enviado em</th>
                  <th>Erro</th>
                  <th className="emm-th-acao">Acção</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((r) => (
                  <tr key={r.id} className={selecionados.has(r.id) ? 'selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selecionados.has(r.id)}
                        onChange={() => toggleLinha(r.id)}
                      />
                    </td>
                    <td className="emm-td-nome">{r.nome_destinatario}</td>
                    <td>{r.contacto}</td>
                    <td>
                      <Badge status={r.status} />
                    </td>
                    <td>{formatDateTime(r.enviado_em)}</td>
                    <td className="emm-erro-cell" title={r.erro || ''}>
                      {r.erro ? `${r.erro.slice(0, 40)}…` : '—'}
                    </td>
                    <td>
                      <button
                        className="emm-btn-mini"
                        onClick={() => reenviarLinha(r)}
                        disabled={reenviandoId === r.id}
                        title="Enviar de novo só a este destinatário"
                      >
                        <FaPaperPlane /> {reenviandoId === r.id ? '…' : 'Reenviar'}
                      </button>
                    </td>
                  </tr>
                ))}
                {linhas.length === 0 && (
                  <tr>
                    <td colSpan={7} className="emm-hint emm-td-vazio">
                      Nenhum destinatário com estes filtros.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'reenviar' && (
        <>
          <div className="emm-banner">
            <strong>Editar e reenviar.</strong> A configuração foi recuperada do envio original. Os parâmetros que
            variavam por destinatário foram convertidos para fontes dinâmicas sempre que possível — confirme antes
            de enviar. Isto cria um novo lote, sem apagar o histórico deste.
          </div>
          <EnvioForm
            key={`${loteId}-${reenvioDestinos.length}`}
            modo="reenvio"
            preset={preset}
            destinatariosIniciais={reenvioDestinos.length > 0 ? reenvioDestinos : rowsToDestinatarios(rows)}
            ctaLabel="Reenviar mensagens"
            onEnviado={(res) => navigate(`/admin/envio-manual/lotes/${res.lote_id}`)}
          />
        </>
      )}

      {tab === 'recebidas' && <MensagensRecebidas loteFixo={loteId} />}
    </div>
  );
};

export default LoteDetalhe;
