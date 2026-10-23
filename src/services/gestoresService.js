import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

export const addGestor = async (eventoId, email) => {
  const response = await api.post(`/api/gestores/${eventoId}/add`, { email });
  return response.data;
};

export const acceptInvite = async (inviteToken) => {
  const response = await api.post(`/api/gestores/accept-invite/${inviteToken}`);
  return response.data;
};

export const removeGestor = async (eventoId, userId) => {
  const response = await api.delete(`/api/gestores/${eventoId}/remove/${userId}`);
  return response.data;
};

export const getGestores = async (eventoId) => {
  const response = await api.get(`/api/gestores/${eventoId}`);
  return response.data;
};

export const getManagerEvents = async () => {
  const response = await api.get('/api/gestores/my-events');
  return response.data;
};