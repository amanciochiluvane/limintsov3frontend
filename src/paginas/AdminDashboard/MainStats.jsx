import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography, CircularProgress, Alert, useMediaQuery } from '@mui/material';
import { motion } from 'framer-motion';
import { People, Event } from '@mui/icons-material';
import AdminTemplates from './AdminTemplates';
import { useUsersCount, useSitesCount, useManagers } from '../../hooks/useAdmin';
import { Public } from '@mui/icons-material';
import './styles/MainStats.css';

const MainStats = () => {
  const isMobile = useMediaQuery('(max-width:768px)');
  const navigate = useNavigate();

  const { 
    data: usersCount = 0, 
    isLoading: loadingUsers, 
    isError: errorUsers 
  } = useUsersCount();

  


  const { 
    data: managers = [], 
    isLoading: loadingManagers 
  } = useManagers();

  const loading = loadingUsers || loadingManagers;
  const error = errorUsers;

  if (error && error.response?.status === 401) {
    navigate('/admin-login');
    return null;
  }

  const statCards = [
    { 
      key: 'users',
      title: 'Usuários',
      value: usersCount.count,
      icon: <People className="stat-icon531" />,
      color: '#e9be5d'
    },
    { 
      key: 'managers',
      title: 'Gestores',
      value: managers.length,
      icon: <Event className="stat-icon531" />,
      color: '#e9be5d'
    }
  ];

  if (loading) {
    return (
      <motion.div 
        className="stats-loading531"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <CircularProgress style={{ color: '#e9be5d' }} size={isMobile ? 40 : 60} />
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Alert severity="error" sx={{ margin: 2 }}>
          Erro ao carregar estatísticas. Tente novamente.
        </Alert>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="main-stats531"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Typography 
        variant={isMobile ? "h5" : "h4"} 
        className="stats-title531"
        sx={{ 
          color: '#333',
          marginBottom: 4,
          fontWeight: 600,
          textAlign: isMobile ? 'center' : 'left'
        }}
      >
        Estatísticas do Sistema
      </Typography>
      
      <div className="stats-grid531">
        {statCards.map((card, index) => (
          <motion.div
            key={card.key}
            className="stat-card531"
            whileHover={{ y: -5, boxShadow: '0 10px 20px rgba(0,0,0,0.1)' }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
          >
            <div className="stat-card-header531">
              <div className="stat-icon-container531" style={{ backgroundColor: `${card.color}20` }}>
                {React.cloneElement(card.icon, { style: { color: card.color } })}
              </div>
              <Typography variant="h6" className="stat-card-title531">
                {card.title}
              </Typography>
            </div>
            <Typography 
              variant="h3" 
              className="stat-card-value531"
              style={{ color: card.color }}
            >
              {card.value !== null ? card.value.toLocaleString() : '--'}
            </Typography>
            <div className="stat-card-footer531">
              <Typography variant="caption" className="stat-card-trend531">
                Atualizado agora
              </Typography>
            </div>
          </motion.div>
        ))}
      </div>

     
    </motion.div>
  );
};

export default MainStats;