// src/pages/Impersonate.jsx
import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';

export default function Impersonate() {
  const { token } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const impersonate = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/associados/impersonate/${token}`);
        sessionStorage.setItem('token', response.data.token);
        sessionStorage.setItem('user', JSON.stringify(response.data.user));
        toast.success('Acesso concedido com sucesso!');
        navigate('/dashboard'); // Redireciona para o dashboard ou página inicial
      } catch (err) {
        toast.error(err.response?.data?.error || 'Erro ao acessar a conta');
        navigate('/login');
      }
    };

    impersonate();
  }, [token, navigate]);

  return <div>Processando acesso...</div>;
}