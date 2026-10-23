import axios from 'axios';

const api = {
  signup: async (data) => {
    const response = await axios.post(`${import.meta.env.VITE_APP_BACKEND_URL}/api/auth/signup`, data);
    return response.data;
  },
  verifySignup: async (data) => {
    const response = await axios.post(`${import.meta.env.VITE_APP_BACKEND_URL}/api/auth/verify-signup`, data);
    return response.data;
  },
  login: async (data) => {
    const response = await axios.post(`${import.meta.env.VITE_APP_BACKEND_URL}/api/auth/login`, data);
    return response.data;
  },
  getPacotes: async () => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/pacotes`);
    return response.data;
  },
  getEventos: async (token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
  getProtagonistas: async (eventoId, token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
  getConvidados: async (eventoId, token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { eventoId },
    });
    return response.data;
  },
  getProgramasEvento: async (eventoId, token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/programas_evento`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { eventoId },
    });
    return response.data;
  },
  getContasBancarias: async (eventoId, token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/contas_bancarias`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { eventoId },
    });
    return response.data;
  },
  getCarteirasMoveis: async (eventoId, token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/carteiras_moveis`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { eventoId },
    });
    return response.data;
  },
  getListaPresentes: async (eventoId, token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/lista_presentes`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { eventoId },
    });
    return response.data;
  },
  getFotosEvento: async (eventoId, token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/fotos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
  uploadFoto: async (eventoId, formData, token) => {
    const response = await axios.post(
      `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/foto`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },
  getUsersForManager: async (token) => {
    const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};

export default api;