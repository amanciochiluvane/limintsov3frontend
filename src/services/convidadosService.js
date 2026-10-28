import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials:true
});

export const getConvidados = async (eventoId) => {
  const response = await api.get(`/api/convidados/${eventoId}`);
  return response.data;
};

export const getConvidadoConviteUrl = async (eventoId, id) => {
  const response = await api.get(`/api/convidados/${eventoId}/convidados/${id}/convite-url`);
  return response.data;
};

export const createConvidado = async (eventoId, data) => {
  const response = await api.post(`/api/convidados/${eventoId}`, data);
  return response.data;
};

export const updateConvidado = async (id, data) => {
  const response = await api.put(`/api/convidados/${id}`, data);
  return response.data;
};

export const deleteConvidado = async (id) => {
  const response = await api.delete(`/api/convidados/${id}`);
  return response.data;
};

export const checkInConvidado = async (id, checkin) => {
  const response = await api.patch(`/api/convidados/${id}/checkin`, { checkin });
  return response.data;
};

export const uploadConvidados = async (eventoId, convidados, atualizarExistentes = false) => {
  const response = await api.post(`/api/convidados/upload/${eventoId}`, { convidados, atualizarExistentes });
  return response.data;
};

export const sendConvidadoInvite = async (id, site_url) => {
  const response = await api.post(`/api/convidados/${id}/enviar-convite`, { site_url });
  return response.data;
};

/** Envios de email do evento (últimas 24 h) com o progresso de cada lote. */
export const getEnviosEmail = async (eventoId) => {
  const response = await api.get(`/api/convidados/${eventoId}/envios-email`);
  return response.data;
};

export const sendBulkConvidadoInvite = async (ids, site_url) => {
  const response = await api.post('/api/convidados/bulk/enviar-convite', { ids, site_url });
  return response.data;
};

export const sendConvidadoInvitePDF = async (id, site_url) => {
  const response = await api.post(`/api/convidados/${id}/enviar-convite-pdf`, { site_url });
  return response.data;
};

export const verificarConvidado = async (token) => {
  const response = await api.get(`/api/convidados/verificar-convite/${token}`);
  return response.data;
};

export const atualizarRestricoesAlimentares = async (data) => {
  const response = await api.post('/api/convidados/restricoes-alimentares', data);
  return response.data;
};

export const getMensagensRecebidas = async (eventoId) => {
  const response = await api.get(`/api/convidados/${eventoId}/mensagens`);
  return response.data;
};

export const deleteMensagensRecebidas = async (eventoId, ids) => {
  const response = await api.delete(`/api/convidados/${eventoId}/mensagens`, { data: { ids } });
  return response.data;
};

export const confirmarPresencaAdmin = async (eventoId, convidadoId, confirmacao, numero_pessoas = null) => {
  const response = await api.post(
    `/api/convidados/${eventoId}/convidados/${convidadoId}/confirmar-presenca`,
    { 
      confirmacao,
      numero_pessoas 
    }
  );
  return response.data;
};