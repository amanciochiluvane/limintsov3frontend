import { Routes, Route, NavLink, useNavigate, Navigate } from 'react-router-dom';
import { FaLayerGroup, FaPaperPlane, FaUser, FaInbox, FaChartBar, FaArrowLeft } from 'react-icons/fa';

import LotesDashboard from './componentes/LotesDashboard';
import LoteDetalhe from './componentes/LoteDetalhe';
import NovoEnvio from './componentes/NovoEnvio';
import EnvioIndividual from './componentes/EnvioIndividual';
import MensagensRecebidas from './componentes/MensagensRecebidas';
import RelatorioGeral from './componentes/RelatorioGeral';
import './EnvioManual.css';

// Caminhos SEMPRE absolutos (a começar em "/admin/envio-manual"). Usar
// caminhos relativos aqui ("novo", "individual", …) faz o React Router
// resolvê-los em relação à rota onde o utilizador está NO MOMENTO do clique
// em vez da raiz do módulo — foi o que causava URLs erradas como
// ".../novoindividual" ao navegar de uma sub-página para outra.
const BASE = '/admin/envio-manual';

const NAV = [
  { to: BASE, label: 'Lotes', icon: <FaLayerGroup />, end: true },
  { to: `${BASE}/novo`, label: 'Novo envio', icon: <FaPaperPlane /> },
  { to: `${BASE}/individual`, label: 'Envio individual', icon: <FaUser /> },
  { to: `${BASE}/recebidas`, label: 'Recebidas', icon: <FaInbox /> },
  { to: `${BASE}/relatorio`, label: 'Relatório', icon: <FaChartBar /> },
];

/**
 * Página própria e dedicada ao envio manual (/admin/envio-manual/*).
 * Toda a navegação é feita por rotas do react-router — sem refresh nem
 * redireccionamentos para fora da página.
 */
const EnvioManualPage = () => {
  const navigate = useNavigate();

  return (
    <div className="emm-page">
      <header className="emm-page-header">
        <div className="emm-page-header-left">
          <button className="emm-btn-voltar" onClick={() => navigate('/admin')} title="Voltar ao painel admin">
            <FaArrowLeft />
          </button>
          <div>
            <h1>Envio manual de mensagens</h1>
            <p>Campanhas de WhatsApp e email, respostas recebidas e reenvios — tudo num só sítio.</p>
          </div>
        </div>
      </header>

      <nav className="emm-page-nav">
        {NAV.map((item) => (
          <NavLink
            key={item.to || 'root'}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `emm-nav-item${isActive ? ' active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <main className="emm-page-body">
        <Routes>
          <Route index element={<LotesDashboard />} />
          <Route path="novo" element={<NovoEnvio />} />
          <Route path="individual" element={<EnvioIndividual />} />
          <Route path="lotes/:loteId" element={<LoteDetalhe />} />
          <Route
            path="recebidas"
            element={
              <div className="emm-page-section">
                <div className="emm-page-section-head">
                  <div>
                    <h2>Mensagens recebidas</h2>
                    <p>Respostas dos destinatários, organizadas pelo lote de envio que as originou.</p>
                  </div>
                </div>
                <MensagensRecebidas />
              </div>
            }
          />
          <Route path="relatorio" element={<RelatorioGeral />} />
          <Route path="*" element={<Navigate to={BASE} replace />} />
        </Routes>
      </main>
    </div>
  );
};

export default EnvioManualPage;