import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSync, FaSearch, FaExternalLinkAlt } from 'react-icons/fa';

import { useRelatorioEnvios } from '../../../hooks/useMensagensManuais';
import { STATUS_LABELS, STATUS_COLORS, formatDateTime } from '../utils/loteUtils';

const Badge = ({ status }) => (
  <span className={`emm-badge emm-badge-${STATUS_COLORS[status] || 'slate'}`}>
    {STATUS_LABELS[status] || status}
  </span>
);

const RelatorioGeral = () => {
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState({ status: '', canal: '', search: '' });

  const { data: relatorio = [], refetch, isFetching } = useRelatorioEnvios(filtros);

  return (
    <div className="emm-page-section">
      <div className="emm-page-section-head">
        <div>
          <h2>Relatório de entrega</h2>
          <p>Todas as mensagens enviadas, de todos os lotes. Clique numa linha para abrir o lote.</p>
        </div>
      </div>

      <div className="emm-toolbar">
        <div className="emm-search-box">
          <FaSearch />
          <input
            placeholder="Pesquisar por nome ou contacto…"
            value={filtros.search}
            onChange={(e) => setFiltros((f) => ({ ...f, search: e.target.value }))}
          />
        </div>
        <select
          className="emm-select emm-select-sm"
          value={filtros.canal}
          onChange={(e) => setFiltros((f) => ({ ...f, canal: e.target.value }))}
        >
          <option value="">Todos os canais</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="email">Email</option>
        </select>
        <select
          className="emm-select emm-select-sm"
          value={filtros.status}
          onChange={(e) => setFiltros((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">Todos os estados</option>
          {Object.keys(STATUS_LABELS).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <div className="emm-toolbar-right">
          <button className="emm-btn-ghost" onClick={() => refetch()} disabled={isFetching}>
            <FaSync className={isFetching ? 'emm-spin' : ''} /> Atualizar
          </button>
        </div>
      </div>

      <div className="emm-table-wrap">
        <table className="emm-table">
          <thead>
            <tr>
              <th>Lote</th>
              <th>Destinatário</th>
              <th>Contacto</th>
              <th>Canal</th>
              <th>Template / Assunto</th>
              <th>Estado</th>
              <th>Enviado em</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {relatorio.map((r) => (
              <tr key={r.id} className="emm-tr-click" onClick={() => navigate(`/admin/envio-manual/lotes/${r.lote_id}`)}>
                <td className="emm-td-nome">{r.nome_lote || '—'}</td>
                <td>{r.nome_destinatario}</td>
                <td>{r.contacto}</td>
                <td>{r.canal}</td>
                <td>{r.canal === 'email' ? r.assunto : r.template_name}</td>
                <td>
                  <Badge status={r.status} />
                </td>
                <td>{formatDateTime(r.enviado_em)}</td>
                <td>
                  <FaExternalLinkAlt className="emm-hint-icon" />
                </td>
              </tr>
            ))}
            {relatorio.length === 0 && (
              <tr>
                <td colSpan={8} className="emm-hint emm-td-vazio">
                  Nenhum envio encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RelatorioGeral;
