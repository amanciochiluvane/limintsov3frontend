import React, { useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { 
  Box, 
  CircularProgress, 
  Typography, 
  Button, 
  Paper 
} from '@mui/material';
import { motion } from 'framer-motion';

const AcceptManagerInvite = () => {
  const { inviteToken } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleAcceptInvite = async () => {
    setLoading(true);
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/gestores/accept-invite/${inviteToken}`
      );
      sessionStorage.setItem('token', response.data.token);
      sessionStorage.setItem('user', JSON.stringify(response.data.user));
      setSuccess(true);
      toast.success('Convite aceito com sucesso! Redirecionando...');
      setTimeout(() => {
        navigate('/manager-dashboard');
      }, 3000);
    } catch (err) {
      setError('Erro ao validar o convite');
      toast.error('Erro ao validar o convite');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f5f5',
        p: 2
      }}
    >
      <ToastContainer 
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      
      <Paper
        component={motion.div}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        sx={{
          p: 4,
          maxWidth: 400,
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          borderRadius: 2
        }}
      >
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <CircularProgress sx={{ color: '#e9be5d' }} />
          </Box>
        )}

        {!loading && !success && !error && (
          <>
            <Typography variant="h6" sx={{ color: '#e9be5d', mb: 2 }}>
              Aceitar Convite
            </Typography>
            <Typography variant="body1" sx={{ mb: 3 }}>
              Você recebeu um convite para gerenciar um evento. Clique no botão abaixo para aceitar.
            </Typography>
            <Button
              variant="contained"
              onClick={handleAcceptInvite}
              sx={{
                backgroundColor: '#e9be5d',
                color: 'white',
                '&:hover': { backgroundColor: '#d4a84d' }
              }}
            >
              Aceitar Convite
            </Button>
          </>
        )}

        {success && (
          <>
            <Typography variant="h6" sx={{ color: '#e9be5d', mb: 2 }}>
              Convite Aceito!
            </Typography>
            <Typography variant="body1">
              Você agora é um gestor do evento. Redirecionando para o dashboard...
            </Typography>
          </>
        )}

        {error && (
          <>
            <Typography variant="h6" sx={{ color: '#e9be5d', mb: 2 }}>
              Erro
            </Typography>
            <Typography variant="body1">
              {error}
            </Typography>
          </>
        )}
      </Paper>
    </Box>
  );
};

export default AcceptManagerInvite;