import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import EnvioForm from './EnvioForm';

/**
 * Envio a UM único destinatário — contacto avulso ou convidado de um evento.
 * Pode receber um destinatário pré-definido via navigate(state), por exemplo
 * quando se responde a alguém a partir das mensagens recebidas.
 */
const EnvioIndividual = () => {
  const navigate = useNavigate();
  const { state } = useLocation();

  const destinatario = state?.destinatario || null;
  const eventoId = state?.eventoId || null;

  return (
    <div className="emm-page-section">
      <div className="emm-page-section-head">
        <button className="emm-btn-link" onClick={() => navigate('/admin/envio-manual')}>
          <FaArrowLeft /> Lotes
        </button>
        <div>
          <h2>Envio individual</h2>
          <p>Enviar uma mensagem a uma única pessoa, sem criar uma campanha em massa.</p>
        </div>
      </div>

      <EnvioForm
        modo="individual"
        preset={{
          nomeLote: destinatario ? `Mensagem a ${destinatario.nome}` : '',
          modoContactos: destinatario?.convidado_id ? 'evento' : 'manual',
          eventoId,
        }}
        destinatariosIniciais={destinatario ? [destinatario] : []}
        ctaLabel="Enviar mensagem"
        onEnviado={(res) => navigate(`/admin/envio-manual/lotes/${res.lote_id}`)}
      />
    </div>
  );
};

export default EnvioIndividual;
