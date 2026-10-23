import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: { 'Content-Type': 'application/json' },
});

export const fetchPacotesByTipoEvento = async (tipoEvento) => {
  try {
    const response = await api.get('/api/pacotes/getpacotesbyname', {
      params: { tipo_evento: tipoEvento },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      success: false,
      message_pt: 'Erro ao carregar pacotes',
      message_en: 'Error loading packages',
    };
  }
};

export const signupRequest = async (payload) => {
  try {
    const response = await api.post('/api/auth/signup', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      success: false,
      message_pt: 'Erro ao enviar código de verificação',
      message_en: 'Error sending verification code',
    };
  }
};

export const verifySignup = async ({ tempToken, verificationCode, password }) => {
  try {
    const response = await api.post('/api/auth/verify-signup', {
      tempToken,
      verificationCode,
      password,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      success: false,
      message_pt: 'Erro ao verificar código',
      message_en: 'Error verifying code',
    };
  }
};


export const resendOtp = async (payload) => {
  try {
    const response = await api.post('/api/auth/resend-otp', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      success: false,
      message_pt: 'Erro ao reenviar código',
      message_en: 'Error resending code',
    };
  }
};