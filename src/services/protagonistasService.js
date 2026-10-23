import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials:"true"
});

export const getProtagonistas = async (eventoId) => {
  const response = await api.get(`/api/protagonistas/${eventoId}`);
  return response.data;
};

export const createProtagonista = async (data) => {
  const response = await api.post('/api/protagonistas', data);
  return response.data;
};

export const updateProtagonista = async (id, data) => {
  const response = await api.put(`/api/protagonistas/${id}`, data);
  return response.data;
};

export const deleteProtagonista = async (id) => {
  const response = await api.delete(`/api/protagonistas/${id}`);
  return response.data;
};

export const saveDeclaracoes = async (eventoId, declaracoes) => {
  const response = await api.post(`/api/protagonistas/declaracoes/${eventoId}`, declaracoes);
  return response.data;
};