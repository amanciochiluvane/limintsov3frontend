import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  withCredentials:true,
  headers: { 'Content-Type': 'application/json' },
});

export const adminLogin = async ({ username, password }) => {
  const response = await api.post('/api/admin/login', { username, password });
  return response.data;
};

export const getAdminUser = async () => {
  const response = await api.get('/api/admin/me');
  return response.data;
}; 

export const getTabelas = async () => {
  const response = await api.get('/api/admin/tabelas');
  return response.data;
};

export const impersonateUser = async (email) => {
  const response = await api.post('/api/admin/impersonate', { email });
  return response.data;
};

export const updatePacote = async (id, pacote_id) => {
  const response = await api.put(`/api/admin/eventos/${id}/pacote`, { pacote_id });
  return response.data;
};

export const toggleFeature = async (id, feature, enabled) => {
  const response = await api.put(`/api/admin/eventos/${id}/feature`, { feature, enabled });
  return response.data;
};

export const getAllEventos = async () => {
  const response = await api.get('/api/admin/eventos');
  return response.data;
};

export const getUsersCount = async () => {
  const response = await api.get('/api/admin/users');
  return response.data;
};

export const getSitesCount = async () => {
  const response = await api.get('/api/admin/sites');
  return response.data;
};

export const getManagers = async () => {
  const response = await api.get('/api/admin/managers');
  return response.data;
};

export const deleteEventAndUser = async (id) => {
  const response = await api.delete(`/api/admin/eventos/${id}`);
  return response.data;
};

export const approveUser = async (userId) => {
  const response = await api.post('/api/admin/approve-user', { userId });
  return response.data;
};

export const getUsersNotApproved = async () => {
  const response = await api.get('/api/admin/users-not-approved');
  return response.data;
};

export const deleteUser = async (userId) => {
  const response = await api.post('/api/admin/delete-user', { userId });
  return response.data;
};

export const getTemplates = async () => {
  const response = await api.get('/api/admin/templates');
  return response.data;
};

