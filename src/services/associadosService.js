import axios from "axios";
 

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: {
    "Content-Type": "application/json"
  },
  withCredentials: true   
});

export const addAssociado = async (eventoId, email) => {
  const response = await api.post(`/api/associados/${eventoId}/add`, { email });
  return response.data;
};

export const getAssociados = async (eventoId) => {
  const response = await api.get(`/api/associados/${eventoId}`);
  return response.data;
};

export const removeAssociado = async (eventoId, associadoId) => {
  const response = await api.delete(`/api/associados/${eventoId}/remove/${associadoId}`);
  return response.data;
};

export const impersonate = async (token) => {
  const response = await api.get(`/api/associados/impersonate/${token}`);
  return response.data;
};