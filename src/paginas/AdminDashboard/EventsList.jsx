import React, { useState } from 'react';
import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  CircularProgress,
  Alert,
  Chip,
  Avatar,
  TextField,
  TablePagination,
  TableSortLabel,
  Tooltip,
  useMediaQuery,
  Menu,
  MenuItem,
  Badge
} from '@mui/material';
import { 
  ExpandMore, 
  Delete, 
  Person, 
  Search,
  FilterList,
  Refresh,
} from '@mui/icons-material';
import { QrCode } from '@mui/icons-material';
import { FiMail } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import EventDetails from './EventDetails';
import { 
  useAllEventos, 
  useDeleteEventAndUser, 
  useToggleFeature, 
  useImpersonateUser 
} from '../../hooks/useAdmin';
import './styles/EventsList.css';

const EventsList = () => {
  const [expandedEvento, setExpandedEvento] = useState(null);
  const [attendedEventos, setAttendedEventos] = useState(() => {
    const saved = sessionStorage.getItem('attendedEventos');
    return saved ? JSON.parse(saved) : {};
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('data_evento');
  const [filterMenuAnchor, setFilterMenuAnchor] = useState(null);
  const [eventTypeFilter, setEventTypeFilter] = useState('all');

  const isMobile = useMediaQuery('(max-width:768px)');

  const { 
    data: eventos = [], 
    isLoading, 
    refetch 
  } = useAllEventos();

  const deleteEvent = useDeleteEventAndUser();
  const toggleFeature = useToggleFeature();
  const impersonateUser = useImpersonateUser();

  // Persistir attendedEventos no sessionStorage
  React.useEffect(() => {
    sessionStorage.setItem('attendedEventos', JSON.stringify(attendedEventos));
  }, [attendedEventos]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPage(0);
  };

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleEventoExpand = (eventoId) => {
    setExpandedEvento(expandedEvento === eventoId ? null : eventoId);
  };

  const handleDeleteEvento = (eventoId) => {
    if (!window.confirm('Tem certeza que deseja excluir este evento e o usuário associado? Esta ação é irreversível e removerá todos os dados relacionados ao usuário e seus eventos.')) {
      return;
    }

    deleteEvent.mutate(eventoId, {
      onSuccess: () => {
        setAttendedEventos(prev => {
          const updated = { ...prev };
          delete updated[eventoId];
          return updated;
        });
        if (expandedEvento === eventoId) setExpandedEvento(null);
      }
    });
  };

  const handleToggleFeature = (eventoId, feature, enabled) => {
    toggleFeature.mutate({ id: eventoId, feature, enabled });
  };

  const handleImpersonate = (email) => {
    impersonateUser.mutate(email, {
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

  const toggleAttended = (eventoId) => {
    setAttendedEventos(prev => ({
      ...prev,
      [eventoId]: !prev[eventoId],
    }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-PT');
  };

  const filteredEventos = eventos.filter(evento => {
    const matchesSearch = 
      evento.tipo_evento?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evento.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      evento.id?.toString().includes(searchTerm) ||
      evento.protagonistas?.some(p => 
        `${p.primeiro_nome} ${p.ultimo_nome}`.toLowerCase().includes(searchTerm.toLowerCase())
      );

    const matchesFilter = 
      eventTypeFilter === 'all' || 
      evento.tipo_evento?.toLowerCase() === eventTypeFilter.toLowerCase();

    return matchesSearch && matchesFilter;
  });

  const sortedEventos = [...filteredEventos].sort((a, b) => {
    const isAsc = order === 'asc';
    
    if (orderBy === 'data_evento') {
      return isAsc 
        ? new Date(a.data_evento) - new Date(b.data_evento)
        : new Date(b.data_evento) - new Date(a.data_evento);
    }
    
    if (orderBy === 'id') {
      return isAsc ? a.id - b.id : b.id - a.id;
    }
    
    return isAsc 
      ? (a[orderBy] || '').localeCompare(b[orderBy] || '')
      : (b[orderBy] || '').localeCompare(a[orderBy] || '');
  });

  const paginatedEventos = sortedEventos.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const eventTypes = [...new Set(eventos.map(evento => evento.tipo_evento))];

  if (isLoading) {
    return (
      <motion.div 
        className="events-loading"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <CircularProgress style={{ color: '#e9be5d' }} size={isMobile ? 40 : 60} />
      </motion.div>
    );
  }

  if (!eventos || eventos.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Alert severity="info" sx={{ margin: 2 }}>Nenhum evento encontrado.</Alert>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="events-list"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }} 
      transition={{ duration: 0.5 }}
    >
      <div className="events-header">
        <Typography variant={isMobile ? "h5" : "h4"} className="events-title">
          Eventos ({filteredEventos.length})
          <Badge 
            badgeContent={Object.values(attendedEventos).filter(v => v).length} 
            color="primary" 
            sx={{ ml: 2 }}
          >
            <Typography variant="caption">Atendidos</Typography>
          </Badge>
        </Typography>
        
        <div className="events-actions">
          <TextField
            variant="outlined"
            size="small"
            placeholder="Buscar eventos..."
            value={searchTerm}
            onChange={handleSearch}
            InputProps={{
              startAdornment: <Search color="action" sx={{ mr: 1 }} />
            }}
            sx={{
              width: isMobile ? '100%' : 300,
              backgroundColor: 'white',
              borderRadius: 1
            }}
          />
          
          <div className="action-buttons">
            <Tooltip title="Filtrar">
              <IconButton 
                onClick={(e) => setFilterMenuAnchor(e.currentTarget)}
                sx={{ color: '#e9be5d' }}
              >
                <FilterList />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Recarregar">
              <IconButton onClick={() => refetch()} sx={{ color: '#e9be5d' }}>
                <Refresh />
              </IconButton>
            </Tooltip>
          </div>
        </div>
      </div>

      <Menu
        anchorEl={filterMenuAnchor}
        open={Boolean(filterMenuAnchor)}
        onClose={() => setFilterMenuAnchor(null)}
      >
        <MenuItem 
          onClick={() => {
            setEventTypeFilter('all');
            setFilterMenuAnchor(null);
          }}
          selected={eventTypeFilter === 'all'}
        >
          Todos os Tipos
        </MenuItem>
        {eventTypes.map((type, index) => (
          <MenuItem 
            key={index}
            onClick={() => {
              setEventTypeFilter(type);
              setFilterMenuAnchor(null);
            }}
            selected={eventTypeFilter === type}
          >
            {type}
          </MenuItem>
        ))}
      </Menu>

      {filteredEventos.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="no-results"
        >
          <Typography variant="h6">Nenhum evento encontrado</Typography>
          <Typography variant="body2">Tente ajustar sua busca ou filtros</Typography>
        </motion.div>
      ) : (
        <TableContainer 
          component={Paper} 
          className="events-table"
          sx={{ 
            borderRadius: 2,
            boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
            overflowX: 'auto'
          }}
        >
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell>
                  <TableSortLabel
                    active={orderBy === 'id'}
                    direction={orderBy === 'id' ? order : 'asc'}
                    onClick={() => handleSort('id')}
                  >
                    ID
                  </TableSortLabel>
                </TableCell>
                
                <TableCell>
                  <TableSortLabel
                    active={orderBy === 'tipo_evento'}
                    direction={orderBy === 'tipo_evento' ? order : 'asc'}
                    onClick={() => handleSort('tipo_evento')}
                  >
                    Tipo de Evento
                  </TableSortLabel>
                </TableCell>
                
                <TableCell> 
                  <TableSortLabel
                    active={orderBy === 'user_email'}
                    direction={orderBy === 'user_email' ? order : 'asc'}
                    onClick={() => handleSort('user_email')}
                  >
                    Usuário
                  </TableSortLabel>
                </TableCell>
                
                <TableCell>Protagonistas</TableCell>
                
                <TableCell>
                  <TableSortLabel
                    active={orderBy === 'data_evento'}
                    direction={orderBy === 'data_evento' ? order : 'asc'}
                    onClick={() => handleSort('data_evento')}
                  >
                    Data do Evento
                  </TableSortLabel>
                </TableCell>
                
                <TableCell>Funcionalidades</TableCell>
                
                <TableCell align="right">Ações</TableCell>
              </TableRow>
            </TableHead>
            
            <TableBody>
              {paginatedEventos.map((evento) => (
                <React.Fragment key={evento.id}>
                  <TableRow
                    hover
                    className={attendedEventos[evento.id] ? 'attended-row' : ''}
                    component={motion.tr}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <TableCell>{evento.id}</TableCell>
                    <TableCell>{evento.tipo_evento}</TableCell>
                    <TableCell>{evento.user_email}</TableCell>
                    <TableCell>
                      {evento.protagonistas?.length > 0 ? (
                        <Tooltip 
                          title={evento.protagonistas.map(p => 
                            `${p.tipo}: ${p.primeiro_nome} ${p.ultimo_nome}`
                          ).join(', ')}
                        >
                          <div className="protagonistas-container">
                            {evento.protagonistas.slice(0, 2).map((protagonista, idx) => (
                              <Chip
                                key={idx}
                                avatar={<Avatar>{protagonista.tipo?.charAt(0)}</Avatar>}
                                label={`${protagonista.primeiro_nome} ${protagonista.ultimo_nome}`}
                                className="protagonista-chip"
                                size="small"
                              />
                            ))}
                            {evento.protagonistas.length > 2 && (
                              <Chip
                                label={`+${evento.protagonistas.length - 2}`}
                                size="small"
                                className="more-chip"
                              />
                            )}
                          </div>
                        </Tooltip>
                      ) : (
                        <Typography variant="body2">Sem protagonistas</Typography>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(evento.data_evento)}</TableCell>

                    <TableCell>
                      <div className="feature-toggles">
                      <Tooltip title={evento.convite_manual ? 'Convite Manual Ativado' : 'Convite Manual Desativado'}>
                    <IconButton
                      size="small"
                      onClick={() => handleToggleFeature(evento.id, 'convite_manual', !evento.convite_manual)}
                      sx={{
                        color: evento.convite_manual ? '#ff9800' : '#999',
                        bgcolor: evento.convite_manual ? '#fff3e0' : '#f5f5f5',
                        '&:hover': {
                          bgcolor: evento.convite_manual ? '#ffe0b2' : '#e0e0e0'
                        },
                        ml: 0.5
                      }}
                    >
                     <FiMail size={16} />
                    </IconButton>
                  </Tooltip>

                        <Tooltip title={evento.whatsapp_enabled ? 'WhatsApp Ativado' : 'WhatsApp Desativado'}>
                          <IconButton
                            size="small"
                            onClick={() => handleToggleFeature(evento.id, 'whatsapp', !evento.whatsapp_enabled)}
                            sx={{
                              color: evento.whatsapp_enabled ? '#25D366' : '#999',
                              bgcolor: evento.whatsapp_enabled ? '#e8f5e8' : '#f5f5f5',
                              '&:hover': {
                                bgcolor: evento.whatsapp_enabled ? '#c8e6c8' : '#e0e0e0'
                              },
                              ml: 0.5
                            }}
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.884 3.488"/>
                            </svg>
                          </IconButton>
                        </Tooltip>
                      </div>
                    </TableCell>

                    <TableCell align="right">
                      <Tooltip title="Ver detalhes">
                        <IconButton
                          onClick={() => handleEventoExpand(evento.id)}
                          sx={{ color: '#e9be5d' }}
                        >
                          <ExpandMore
                            style={{
                              transform: expandedEvento === evento.id ? 'rotate(180deg)' : 'rotate(0)',
                            }}
                          />
                        </IconButton>
                      </Tooltip>
                      
                      <Tooltip title="Excluir evento e usuário">
                        <IconButton
                          onClick={() => handleDeleteEvento(evento.id)}
                          sx={{ color: '#e95d5d' }}
                        >
                          <Delete />
                        </IconButton>
                      </Tooltip>
                      
                      <Tooltip title="Personificar usuário">
                        <IconButton
                          onClick={() => handleImpersonate(evento.user_email)}
                          sx={{ color: '#5d8ce9' }}
                        >
                          <Person />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  
                  <AnimatePresence>
                    {expandedEvento === evento.id && (
                      <TableRow
                        component={motion.tr}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <TableCell colSpan={7} style={{ padding: 0 }}>
                          <EventDetails evento={evento} />
                        </TableCell>
                      </TableRow>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
          
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredEventos.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Linhas por página:"
            sx={{
              borderTop: '1px solid #eee',
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
                marginBottom: 0
              }
            }}
          />
        </TableContainer>
      )}
    </motion.div>
  );
};

export default EventsList;