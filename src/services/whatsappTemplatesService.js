import axios from 'axios';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_APP_BACKEND_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});


export const templateService = {
  getAll: () =>
    api.get('/whatsapp-templates').then(r => r.data),

  getById: (id) =>
    api.get(`/whatsapp-templates/${id}`).then(r => r.data),

  create: (payload) =>
    api.post('/whatsapp-templates', payload).then(r => r.data),

  update: (id, payload) =>
    api.put(`/whatsapp-templates/${id}`, payload).then(r => r.data),

  delete: (id) =>
    api.delete(`/whatsapp-templates/${id}`).then(r => r.data),

  getAvailableSources: () =>
    api.get('/whatsapp-templates/sources').then(r => r.data),
};


export const pacoteTemplateService = {
  getByPacote: (pacoteId) =>
    api.get(`/whatsapp-templates/pacote/${pacoteId}`).then(r => r.data),

  upsert: (pacoteId, tipo, template_id) =>
    api.put(`/whatsapp-templates/pacote/${pacoteId}`, { tipo, template_id }).then(r => r.data),

  remove: (pacoteId, tipo) =>
    api.delete(`/whatsapp-templates/pacote/${pacoteId}/${tipo}`).then(r => r.data),
};

export const eventoTemplateService = {
  getByEvento: (eventoId) =>
    api.get(`/whatsapp-templates/evento/${eventoId}`).then(r => r.data),

  upsert: (eventoId, tipo, template_id) =>
    api.put(`/whatsapp-templates/evento/${eventoId}`, { tipo, template_id }).then(r => r.data),

  remove: (eventoId, tipo) =>
    api.delete(`/whatsapp-templates/evento/${eventoId}/${tipo}`).then(r => r.data),
};

export const previewService = {
  preview: (templateId, eventoId, convidadoId) =>
    api
      .get(`/whatsapp-templates/preview/${templateId}/evento/${eventoId}/convidado/${convidadoId}`)
      .then(r => r.data),
};