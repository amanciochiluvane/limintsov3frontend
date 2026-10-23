import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CircularProgress, Typography, Button, Box } from '@mui/material';
import { CheckCircleOutline, ErrorOutline, Construction } from '@mui/icons-material';

export default function SiteEvento() {
  const [siteUrl, setSiteUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSiteUrl = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) {
          throw new Error('Acesso não autorizado. Faça login novamente.');
        }

        const response = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (response.data?.site_url) {
          setSiteUrl(response.data.site_url);
        }
      } catch (error) {
        console.error('Erro ao buscar URL do evento:', error);
        setError(error.response?.data?.error || error.message || 'Erro ao carregar informações do evento');
      } finally {
        setLoading(false);
      }
    };

    fetchSiteUrl();
  }, []);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    const fetchSiteUrl = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) {
          throw new Error('Acesso não autorizado. Faça login novamente.');
        }

        const response = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (response.data[0]?.site_url) {
          setSiteUrl(response.data[0].site_url);
        }
      } catch (error) {
        console.error('Erro ao buscar URL do evento:', error);
        setError(error.response?.data?.error || error.message || 'Erro ao carregar informações do evento');
      } finally {
        setLoading(false);
      }
    };

    fetchSiteUrl();
  };

  if (loading) {
    return (
      <Box sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        gap: 2
      }}>
        <CircularProgress size={60} sx={{ color: '#e9be5d' }} />
        <Typography variant="h6" color="textSecondary">
          Buscando informações do evento...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        gap: 3,
        textAlign: 'center',
      }}>
        <ErrorOutline sx={{ fontSize: 60, color: 'error.main' }} />
        <Typography variant="h5" color="error.main">
          Ocorreu um erro
        </Typography>
        <Typography variant="body1" sx={{ maxWidth: 400 }}>
          {error}
        </Typography>
        <Button
          variant="contained"
          onClick={handleRetry}
          sx={{
            backgroundColor: '#e9be5d',
            '&:hover': { backgroundColor: '#d4a94e' },
          }}
        >
          Tentar Novamente
        </Button>
      </Box>
    );
  }

  if (siteUrl) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 3,
          width: '100%',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            width: '100%',
            maxWidth: '400px', // Limita o tamanho do mockup
            position: 'relative',
          }}
        >
          {/* Mockup do celular */}
          <Box
            sx={{
              width: '360px', // Largura do "celular"
              height: '550px', // Altura do "celular"
              border: '12px solid #333', // Moldura do celular
              borderRadius: '40px', // Bordas arredondadas
              background: '#000', // Cor de fundo da moldura
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)', // Sombra para efeito 3D
              position: 'relative',
              overflow: 'hidden', // Allow scrolling for the mockup
            }}
          >
            {/* Tela do celular */}
            <Box
              sx={{
                width: '100%',
                height: '100%',
                background: '#fff', // Fundo branco da tela
                borderRadius: '28px', // Bordas arredondadas internas
                // Allow scrolling for the content
                
              }}
            >
              <iframe
                src={siteUrl}
                title="Site do Evento"
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  transform: 'scale(1)',
                  
                }}
                scrolling="yes" // Enable scrolling
                allowFullScreen
              />
            </Box>
          </Box>
        </Box>
        <Typography
          variant="body2"
          sx={{ color: '#666', textAlign: 'center', mt: 2 }}
        >
          Visualize o convite do seu evento
        </Typography>
        <Typography
          component="a"
          href={siteUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{
            color: '#e9be5d',
            marginTop: '0px',
            fontSize: '1.2rem',
            textDecoration: 'none',
            borderBottom: '1px solid #e9be5d',
            paddingBottom: '2px',
            '&:hover': {
              color: '#d4a94e',
              borderBottomColor: '#d4a94e',
            },
          }}
        >
          Abrir em tela cheia
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      gap: 3
    }}>
      <Construction sx={{ fontSize: 60, color: '#e9be5d' }} />
      <Typography variant="h5">
        Convite em construção
      </Typography>
      <Typography variant="body1" sx={{ maxWidth: 400, textAlign: 'center' }}>
        O convite do seu evento ainda não está disponível. Por favor, verifique novamente mais tarde.
      </Typography>
    </Box>
  );
}