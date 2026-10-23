import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

export const getMesas = async (eventoId) => {
  const response = await api.get(`/api/mesas/${eventoId}`);
  return response.data;
};

export const createMesa = async (eventoId, data) => {
  const response = await api.post(`/api/mesas/${eventoId}`, data);
  return response.data;
};

export const updateMesa = async (id, data) => {
  const response = await api.put(`/api/mesas/${id}`, data);
  return response.data;
};

export const updateMesaDrag = async (id, { x, y }) => {
  const response = await api.put(`/api/mesas/drag/${id}`, { x, y });
  return response.data;
};

export const deleteMesa = async (id) => {
  await api.delete(`/api/mesas/${id}`);   
};