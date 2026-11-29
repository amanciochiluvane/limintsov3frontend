// Lista das mesas do evento (id e nome), para filtros noutras páginas (ex.: envio manual).
// O mapa de mesas tem a sua própria API (src/mesas/api.ts).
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
