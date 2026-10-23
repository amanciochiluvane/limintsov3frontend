import { useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import EnvioForm from './EnvioForm';

const NovoEnvio = () => {
  const navigate = useNavigate();

  return (
    <div className="emm-page-section">
      <div className="emm-page-section-head">
        <button className="emm-btn-link" onClick={() => navigate('/admin/envio-manual')}>
          <FaArrowLeft /> Lotes
        </button>
        <div>
          <h2>Novo envio</h2>
          <p>Envie WhatsApp ou email para uma lista de contactos ou para convidados de um evento registado.</p>
        </div>
      </div>

      <EnvioForm
        modo="completo"
        ctaLabel="Enviar mensagens"
        onEnviado={(res) => navigate(`/admin/envio-manual/lotes/${res.lote_id}`)}
      />
    </div>
  );
};

export default NovoEnvio;
