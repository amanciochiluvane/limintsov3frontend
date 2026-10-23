import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaSync, FaPaperPlane, FaUser, FaWhatsapp, FaEnvelope, FaInbox } from 'react-icons/fa';

import { useResumoLotes } from '../../../hooks/useMensagensManuais';
import { formatDateTime } from '../utils/loteUtils';

const num = (v) => Number(v || 0);

// Caminhos absolutos — ver nota em EnvioManualPage.jsx sobre porque não se
// deve usar navigate('individual'), navigate('novo'), etc. (relativos).
const BASE = '/admin/envio-manual';

const LotesDashboard = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [canal, setCanal] = useState('');

  const { data: lotes = [], refetch, isFetching, isLoading } = useResumoLotes();

  const filtrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lotes.filter((l) => {
      const okCanal = !canal || l.canal === canal;
      const okSearch = !q || (l.nome_lote || '').toLowerCase().includes(q) || (l.lote_id || '').includes(q);
      return okCanal && okSearch;
    });
  }, [lotes, search, canal]);

  const totais = useMemo(
    () =>
      lotes.reduce(
        (acc, l) => ({
          lotes: acc.lotes + 1,
          mensagens: acc.mensagens + num(l.total),
          entregues: acc.entregues + num(l.total_entregue) + num(l.total_visto),
          falhas: acc.falhas + num(l.total_falha),
          pendentes: acc.pendentes + num(l.total_pendente),
        }),
        { lotes: 0, mensagens: 0, entregues: 0, falhas: 0, pendentes: 0 }
      ),
    [lotes]
  );

  return (
    <div className="emm-dashboard">
      <div className="emm-kpis">
        <div className="emm-kpi">
          <span className="emm-kpi-valor">{totais.lotes}</span>
          <span className="emm-kpi-label">Lotes</span>
        </div>
        <div className="emm-kpi">
          <span className="emm-kpi-valor">{totais.mensagens}</span>
          <span className="emm-kpi-label">Mensagens</span>
        </div>
        <div className="emm-kpi emm-kpi-ok">
          <span className="emm-kpi-valor">{totais.entregues}</span>
          <span className="emm-kpi-label">Entregues / vistas</span>
        </div>
        <div className="emm-kpi emm-kpi-warn">
          <span className="emm-kpi-valor">{totais.pendentes}</span>
          <span className="emm-kpi-label">Pendentes</span>
        </div>
        <div className="emm-kpi emm-kpi-bad">
          <span className="emm-kpi-valor">{totais.falhas}</span>
          <span className="emm-kpi-label">Falhas</span>
        </div>
      </div>

      <div className="emm-toolbar">
        <div className="emm-search-box">
          <FaSearch />
          <input
            placeholder="Pesquisar lote pelo nome…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="emm-pill-group">
          <button className={`emm-pill emm-pill-sm${canal === '' ? ' active' : ''}`} onClick={() => setCanal('')}>
            Todos
          </button>
          <button
            className={`emm-pill emm-pill-sm${canal === 'whatsapp' ? ' active' : ''}`}
            onClick={() => setCanal('whatsapp')}
          >
            <FaWhatsapp /> WhatsApp
          </button>
          <button
            className={`emm-pill emm-pill-sm${canal === 'email' ? ' active' : ''}`}
            onClick={() => setCanal('email')}
          >
            <FaEnvelope /> Email
          </button>
        </div>
        <div className="emm-toolbar-right">
          <button className="emm-btn-ghost" onClick={() => refetch()} disabled={isFetching}>
            <FaSync className={isFetching ? 'emm-spin' : ''} /> Atualizar
          </button>
          <button className="emm-btn-ghost" onClick={() => navigate(`${BASE}/individual`)}>
            <FaUser /> Envio individual
          </button>
          <button className="emm-btn-primary" onClick={() => navigate(`${BASE}/novo`)}>
            <FaPaperPlane /> Novo envio
          </button>
        </div>
      </div>

      {isLoading && <p className="emm-hint">A carregar lotes…</p>}

      {!isLoading && filtrados.length === 0 && (
        <div className="emm-empty">
          <FaInbox />
          <p>Nenhum lote encontrado.</p>
          <button className="emm-btn-primary" onClick={() => navigate(`${BASE}/novo`)}>
            Criar o primeiro envio
          </button>
        </div>
      )}

      <div className="emm-lotes-grid">
        {filtrados.map((l) => {
          const total = num(l.total);
          const ok = num(l.total_entregue) + num(l.total_visto) + num(l.total_enviado);
          const pct = total ? Math.round((ok / total) * 100) : 0;

          return (
            <button key={l.lote_id} className="emm-lote-card" onClick={() => navigate(`${BASE}/lotes/${l.lote_id}`)}>
              <div className="emm-lote-card-top">
                <span className={`emm-tag emm-tag-${l.canal}`}>
                  {l.canal === 'whatsapp' ? <FaWhatsapp /> : <FaEnvelope />} {l.canal}
                </span>
                <span className="emm-hint">{formatDateTime(l.created_at)}</span>
              </div>

              <h4 className="emm-lote-card-nome">{l.nome_lote || 'Sem nome'}</h4>

              <div className="emm-progress">
                <div className="emm-progress-bar" style={{ width: `${pct}%` }} />
              </div>

              <div className="emm-lote-card-stats">
                <span>
                  <strong>{total}</strong> mensagens
                </span>
                <span className="emm-stat emm-stat-ok">{num(l.total_entregue) + num(l.total_visto)} entregues</span>
                {num(l.total_pendente) > 0 && (
                  <span className="emm-stat emm-stat-warn">{num(l.total_pendente)} pendentes</span>
                )}
                {num(l.total_falha) > 0 && (
                  <span className="emm-stat emm-stat-bad">{num(l.total_falha)} falhas</span>
                )}
              </div>

              <span className="emm-lote-card-cta">Ver detalhes e reenviar →</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LotesDashboard;