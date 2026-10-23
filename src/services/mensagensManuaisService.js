import axios from 'axios';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_APP_BACKEND_URL}/api/mensagens-manuais`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

export const mensagensManuaisService = {
  // ─── Contactos manuais ────────────────────────────────────────────────────
  getContactos: (params = {}) =>
    api.get('/contactos', { params }).then((r) => r.data),

  uploadContactos: ({ contactos, evento_id }) =>
    api.post('/contactos/upload', { contactos, evento_id }).then((r) => r.data),

  deleteContacto: (id) =>
    api.delete(`/contactos/${id}`).then((r) => r.data),

  // ─── Convidados de um evento registado ───────────────────────────────────
  getConvidadosEvento: (eventoId, filtros = {}) =>
    api.get(`/evento/${eventoId}/convidados`, { params: filtros }).then((r) => r.data),

  // ─── Upload da imagem de header (Sanity) ─────────────────────────────────
  uploadHeaderImagem: (file) => {
    const formData = new FormData();
    formData.append('imagem', file);
    return api
      .post('/upload-header', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },

  // ─── Estrutura de um template do WhatsApp (Meta) ─────────────────────────
  getEstruturaTemplate: (nome, idioma) =>
    api
      .get(`/templates/${encodeURIComponent(nome)}/estrutura`, { params: { idioma } })
      .then((r) => r.data),

  // ─── Envio da campanha ────────────────────────────────────────────────────
  enviarCampanha: (payload) =>
    api.post('/enviar', payload).then((r) => r.data),

  // ─── Relatório de entrega ─────────────────────────────────────────────────
  getRelatorio: (filtros = {}) =>
    api.get('/relatorio', { params: filtros }).then((r) => r.data),

  getResumoLotes: () =>
    api.get('/relatorio/lotes').then((r) => r.data),

  // ─── Central de mensagens recebidas ───────────────────────────────────────
  getMensagensRecebidas: () =>
    api.get('/mensagens-recebidas').then((r) => r.data),

  marcarComoLidas: (ids) =>
    api.post('/mensagens-recebidas/marcar-lidas', { ids }).then((r) => r.data),

  deleteMensagensRecebidas: (ids) =>
    api.delete('/mensagens-recebidas', { data: { ids } }).then((r) => r.data),
};

export default mensagensManuaisService;
