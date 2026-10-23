import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: {
    "Content-Type": "application/json"
  },
  withCredentials: true   
});

const normalizeAuthError = (error) => {
  if (error.response) {
    return {
      ...error.response.data,
      status: error.response.status,
    };
  }
  if (error.request) {
    return { isNetworkError: true };
  }
  return { isUnexpectedError: true, message: error.message };
};

export const loginWithEmail = async ({ email, password }) => {
  try {
    const response = await api.post('/api/auth/login', { email, password });
    return response.data;
  } catch (error) {
    throw normalizeAuthError(error);
  }
};

export const loginWithGoogle = async (credential) => {
  try {
    const response = await api.post('/api/auth/google', { credential });
    return response.data;
  } catch (error) {
    throw normalizeAuthError(error);
  }
};

export const forgotPassword = async (email) => {
  try {
    const response = await api.post('/api/auth/forgot-password', { email });
    return response.data;
  } catch (error) {
    throw normalizeAuthError(error);
  }
};


export const getCurrentUser = async () => {
  const response = await api.get('/api/auth/me');   
  return response.data;
};

export const logout = async () => {
  const response = await api.post('/api/auth/logout'); 
  return response.data;
};

