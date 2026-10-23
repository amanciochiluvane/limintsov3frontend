// ConfirmacaoConvite.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ConfirmacaoConvite.css';

const ConfirmacaoConvite = ({
  fontFamily,
  color,
  backgroundColor,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [convidado, setConvidado] = useState(null);
  const [isConfirmed, setIsConfirmed] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showEditButton, setShowEditButton] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const backendUrl = import.meta.env.VITE_APP_BACKEND_URL;

  // Pega o token da URL
  const getQueryParam = (name) => {
    const url = window.location.search;
     const fixed = url.split('?').slice(1).join('?').replace('?token=', '&token=');
    const urlParams = new URLSearchParams(fixed);
    return urlParams.get(name);
  };

  const token = getQueryParam('token');

  const fetchData = async () => {
    if (!token) {
      setError('Somente para Convidados');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(`${backendUrl}/api/convidados/verificar-convite/${token}`);
      const data = response.data;

      setConvidado(data.convidado);
      const status = data.convidado.status;

      const confirmed = status === 'Confirmado' ? true : status === 'Rejeitado' ? false : null;
      setIsConfirmed(confirmed);
      setShowEditButton(confirmed !== null);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao carregar convite');
    } finally {
      setLoading(false);
    }
  };

  const confirmAttendance = async (confirm) => {
    try {
      setIsProcessing(true);
      setStatusMessage(null);

      const response = await axios.post(`${backendUrl}/api/convidados/confirmar-presenca`, {
        token,
        confirmacao: confirm,
      });

      setIsConfirmed(confirm);
      setConvidado((prev) => ({ ...prev, status: confirm ? 'Confirmado' : 'Rejeitado' }));
      setShowEditButton(true);
      setStatusMessage(response.data.message || (confirm ? 'Confirmado com sucesso!' : 'Recusado com sucesso!'));
    } catch (err) {
      setStatusMessage(err.response?.data?.error || 'Erro ao processar confirmação');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = () => confirmAttendance(true);
  const handleReject = () => confirmAttendance(false);
  const handleEdit = () => {
    setShowEditButton(false);
    setStatusMessage(null);
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return <div className="loadingConfirmacaoConvite">Carregando...</div>;
  }

  if (error) {
    return <div className="errorConfirmacaoConvite" style={{ padding: "40px 20px",fontFamily, color:"#9b9b9b"}} > {error}</div>;
  }

  const statusClass = isConfirmed === true ? 'confirmed' : isConfirmed === false ? 'rejected' : '';

  return (
    <div
      className="cardConfirmacaoConvite"
      style={{
        fontFamily
      }}
    >
       
      <h2 className="guest-nameConfirmacaoConvite" style={{ color, fontFamily }}>
        {convidado?.nome || 'Convidado'}
      </h2>

      <div className="guest-info-due-textConfirmacaoConvite" style={{fontFamily}}>
        O seu convite é válido para{' '}
        <span className="guest-info-due-valueConfirmacaoConvite">{convidado?.validade || '?'}</span> pessoa(s)
      </div>

      <div className="guest-info-table-textConfirmacaoConvite" style={{fontFamily}}>
        Mesa:{' '}
        <span className="guest-info-table-valueConfirmacaoConvite" style={{fontFamily}}>
          {convidado?.mesa_name || 'Não atribuída'}
        </span>
      </div>

      <div className="separatorConfirmacaoConvite"></div>


      {statusMessage && (
        <div className={`status-messageConfirmacaoConvite ${statusClass}`}>
          {statusMessage}
        </div>
      )}

      <div className={`spinner ${isProcessing ? 'visible' : ''}`}></div>

      <div className="buttonsConfirmacaoConvite">
        {showEditButton ? (
          <button className="buttonConfirmacaoConvite edit-buttonConfirmacaoConvite" onClick={handleEdit}>
            <i className="fas fa-edit"></i> Editar Presença
          </button>
        ) : (
          <>
            <button className="buttonConfirmacaoConvite confirm-buttonConfirmacaoConvite" style={{fontFamily}} onClick={handleConfirm} disabled={isProcessing}>
              <i className="fas fa-check-circle"></i> Confirmar Presença
            </button>

            <button className="buttonConfirmacaoConvite reject-buttonConfirmacaoConvite" style={{fontFamily}} onClick={handleReject} disabled={isProcessing}>
              <i className="fas fa-times-circle"></i> Recusar Convite
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default ConfirmacaoConvite;