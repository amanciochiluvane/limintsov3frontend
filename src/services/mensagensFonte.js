// Pedidos da caixa de mensagens dos convidados. A mesma caixa serve o painel do cliente e o admin:
// cada um passa a sua ligação ao servidor (a sessão do cliente ou a da equipa).
import axios from "axios";

const apiCliente = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

/** `chave` separa a cache do cliente da do admin (as respostas não são iguais: o admin vê o contador). */
export const criarFonte = (api, chave) => ({
  chave,
  recebidas: (eventoId) => api.get(`/api/convidados/${eventoId}/mensagens`).then((r) => r.data),
  apagar: (eventoId, ids) => api.delete(`/api/convidados/${eventoId}/mensagens`, { data: { ids } }).then((r) => r.data),
  livres: (eventoId) => api.get(`/api/convidados/${eventoId}/mensagens-livres`).then((r) => r.data),
  enviar: (eventoId, numero, texto) => api.post(`/api/convidados/${eventoId}/mensagens-livres`, { numero, texto }).then((r) => r.data),
});

export const fonteCliente = criarFonte(apiCliente, "cliente");
