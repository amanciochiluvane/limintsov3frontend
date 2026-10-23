import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSearch, FaUserSecret, FaCalendarAlt, FaUserCircle, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import './ManagerDashboard.css';
import companyLogo from '../../assets/Logo.png';

// Hooks
import { useManagerEvents} from '../../hooks/useGestores';
import { useImpersonateUser } from '../../hooks/useAdmin';
import { useCurrentUser } from '../../hooks/useEventos';

const ManagerDashboard = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('data_evento');

  // ==================== HOOKS ====================
  const { data: events = [], isLoading, error } = useManagerEvents();

   const { data: currentUser, isLoading: userLoading } = useCurrentUser();


  const impersonateMutation = useImpersonateUser();

  // ==================== HANDLERS ====================
   const handleImpersonate = (email) => {
    impersonateMutation.mutate(email, {
      onSuccess: (data) => {
        sessionStorage.setItem('token', data.token);
        sessionStorage.setItem('user', JSON.stringify(data.user));
        alert('Você está agora impersonando o usuário. Redirecione para a interface do usuário.');
        window.location.href = '/dashboard';
      },
      onError: (err) => {
        alert(err.response?.data?.error || 'Erro ao impersonar usuário');
      }
    });
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPage(0);
  };

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (value) => {
    setRowsPerPage(parseInt(value, 10));
    setPage(0);
  };

  // ==================== FILTER & SORT ====================
  const filteredEvents = events.filter(event =>
    event.user_email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedEvents = [...filteredEvents].sort((a, b) => {
    const isAsc = order === 'asc';
    if (orderBy === 'data_evento') {
      return isAsc
        ? new Date(a.data_evento) - new Date(b.data_evento)
        : new Date(b.data_evento) - new Date(a.data_evento);
    }
    return isAsc
      ? a[orderBy]?.localeCompare(b[orderBy] || '')
      : b[orderBy]?.localeCompare(a[orderBy] || '');
  });

  const paginatedEvents = sortedEvents.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  // ==================== RENDER ====================
  if (isLoading) {
    return (
      <motion.div className="loading-container123" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="spinner123"></div>
        <p>Carregando seus eventos...</p>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div className="error-container123" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="error-message123">
          Erro ao carregar eventos: {error.message || 'Erro desconhecido'}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="dashboard-container123"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
      />

      <div className="dashboard-header123">
        <div className="welcome-section123">
          <div className="logo-welcome123">
            <img src={companyLogo} alt="Company Logo" className="company-logo123" />
            <div>
              <h2 className="welcome-text123">
                Bem-vindo, <span className="user-email123">
                  {currentUser?.user.email?.split('@')[0] || 'Gestor'}
                </span>
              </h2>
              <p className="welcome-subtext123">Gerencie os eventos associados à sua conta.</p>
            </div>
          </div>

          <motion.div className="dashboard-title-container123">
            <h1 className="dashboard-title123">
              <FaUserCircle className="title-icon123" /> Meus Eventos 
              <span className="badge123">{filteredEvents.length}</span>
            </h1>
          </motion.div>
        </div>

        <div className="search-container123">
          <FaSearch className="search-icon123" />
          <input
            type="text"
            placeholder="Pesquisar por email..."
            value={searchTerm}
            onChange={handleSearch}
            className="search-input123"
          />
        </div>
      </div>

      <div className="table-container123">
        <div className="table-header123">
          <div 
            className={`header-cell123 ${orderBy === 'data_evento' ? 'active123' : ''}`}
            onClick={() => handleSort('data_evento')}
          >
            <FaCalendarAlt /> Data do Evento
            {orderBy === 'data_evento' && <span className="sort-arrow123">{order === 'asc' ? '↑' : '↓'}</span>}
          </div>

          <div 
            className={`header-cell123 ${orderBy === 'user_email' ? 'active123' : ''}`}
            onClick={() => handleSort('user_email')}
          >
            <FaUserSecret /> Email do Usuário
            {orderBy === 'user_email' && <span className="sort-arrow123">{order === 'asc' ? '↑' : '↓'}</span>}
          </div>

          <div className="header-cell123 actions123">Ações</div>
        </div>

        <div className="table-body123">
          <AnimatePresence>
            {paginatedEvents.length > 0 ? (
              paginatedEvents.map((event) => (
                <motion.div
                  key={event.evento_id}
                  className="table-row123"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  whileHover={{ scale: 1.01, boxShadow: '0 4px 12px rgba(233, 190, 93, 0.2)' }}
                >
                  <div className="table-cell123">
                    {new Date(event.data_evento).toLocaleDateString('pt-PT', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })}
                  </div>
                  <div className="table-cell123">{event.user_email}</div>
                  <div className="table-cell123 actions-cell123">
                    <motion.button
                      className="impersonate-btn123"
                      onClick={() => handleImpersonate(event.user_email)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      disabled={impersonateMutation.isPending}
                    >
                      <FaUserSecret /> Gerir Evento
                    </motion.button>
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div className="no-results123">
                Nenhum evento encontrado
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Paginação */}
        <div className="pagination-container123">
          <div className="rows-per-page123">
            <span>Linhas por página:</span>
            <select value={rowsPerPage} onChange={(e) => handleChangeRowsPerPage(e.target.value)}>
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </div>

          <div className="page-controls123">
            <button onClick={() => handleChangePage(page - 1)} disabled={page === 0} className="pagination-btn123">
              <FaChevronLeft /> Anterior
            </button>

            <div className="page-numbers123">
              {Array.from({ length: Math.ceil(filteredEvents.length / rowsPerPage) }, (_, i) => (
                <button
                  key={i}
                  onClick={() => handleChangePage(i)}
                  className={page === i ? 'active123' : ''}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <button 
              onClick={() => handleChangePage(page + 1)}
              disabled={page >= Math.ceil(filteredEvents.length / rowsPerPage) - 1}
              className="pagination-btn123"
            >
              Próxima <FaChevronRight />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ManagerDashboard;