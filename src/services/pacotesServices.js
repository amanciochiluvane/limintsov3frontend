
import axios from 'axios';

const API_URL = import.meta.env.VITE_APP_BACKEND_URL;


const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});


export const getAllPacotes = async () => {
  try {
    const response = await api.get('/api/pacotes');
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar pacotes:', error);
    throw error.response?.data || {
      success: false,
      message_pt: 'Erro ao carregar os pacotes',
      message_en: 'Error loading packages',
    };
  }
};

export const getPacoteById = async (id) => {
  try {
    const response = await api.get(`/api/pacotes/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Erro ao buscar pacote ${id}:`, error);
    throw error.response?.data || {
      success: false,
      message_pt: 'Pacote não encontrado ou erro no servidor',
      message_en: 'Package not found or server error',
    };
  }
};