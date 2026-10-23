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
  CircularProgress,
  Alert,
  TextField,
  TablePagination,
  TableSortLabel,
  IconButton,
  Tooltip,
  useMediaQuery,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';
import { 
  Search,
  Edit,
  Delete,
  Refresh,
  PersonAdd
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useManagers, useDeleteUser } from '../../hooks/useAdmin';
import './styles/ManagersList.css';

const ManagersList = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('id');
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState(null);

  const isMobile = useMediaQuery('(max-width:768px)');

  const { 
    data: managers = [], 
    isLoading, 
    refetch 
  } = useManagers();

  const deleteUser = useDeleteUser();

  const handleDeleteClick = (managerId) => {
    setSelectedManagerId(managerId);
    setOpenDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    deleteUser.mutate(selectedManagerId, {
      onSuccess: (response) => {
        toast.success(response?.message || 'Gestor removido com sucesso', {
          position: 'top-right',
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          theme: 'colored',
        });
        setOpenDeleteDialog(false);
        setSelectedManagerId(null);
        refetch(); // Atualiza a lista após exclusão
      },
      onError: (err) => {
        toast.error(
          err.response?.data?.error || 'Erro ao deletar gestor',
          {
            position: 'top-right',
            autoClose: 3000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
            theme: 'colored',
          }
        );
      }
    });
  };

  const handleDeleteCancel = () => {
    setOpenDeleteDialog(false);
    setSelectedManagerId(null);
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

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const filteredManagers = managers.filter(manager => {
    const searchLower = searchTerm.toLowerCase();
    return (
      manager.email?.toLowerCase().includes(searchLower) ||
      manager.id?.toString().includes(searchTerm)
    );
  });

  const sortedManagers = [...filteredManagers].sort((a, b) => {
    const isAsc = order === 'asc';
    if (orderBy === 'id') {
      return isAsc ? a.id - b.id : b.id - a.id;
    } else if (orderBy === 'created_at') {
      return isAsc 
        ? new Date(a.created_at) - new Date(b.created_at)
        : new Date(b.created_at) - new Date(a.created_at);
    } else {
      return isAsc 
        ? (a[orderBy] || '').localeCompare(b[orderBy] || '')
        : (b[orderBy] || '').localeCompare(a[orderBy] || '');
    }
  });

  const paginatedManagers = sortedManagers.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (isLoading) {
    return (
      <motion.div 
        className="managers-loading"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <CircularProgress style={{ color: '#e9be5d' }} size={isMobile ? 40 : 60} />
      </motion.div>
    );
  }

  if (!managers || managers.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Alert severity="info" sx={{ margin: 2 }}>
          Nenhum gestor encontrado.
        </Alert>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="managers-list"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <ToastContainer />
      
      <div className="managers-header">
        <Typography variant={isMobile ? "h5" : "h4"} className="managers-title">
          Gestores ({filteredManagers.length})
        </Typography>
        
        <div className="managers-actions">
          <TextField
            variant="outlined"
            size="small"
            placeholder="Buscar gestores..."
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
            <Tooltip title="Recarregar">
              <IconButton onClick={() => refetch()} sx={{ color: '#e9be5d' }}>
                <Refresh />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Adicionar gestor">
              <IconButton sx={{ color: '#e9be5d' }}>
                <PersonAdd />
              </IconButton>
            </Tooltip>
          </div>
        </div>
      </div>

      <TableContainer 
        component={Paper} 
        className="managers-table"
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
                  active={orderBy === 'email'}
                  direction={orderBy === 'email' ? order : 'asc'}
                  onClick={() => handleSort('email')}
                >
                  Email
                </TableSortLabel>
              </TableCell>
              
              <TableCell>Eventos Associados</TableCell>
              
              <TableCell>
                <TableSortLabel
                  active={orderBy === 'created_at'}
                  direction={orderBy === 'created_at' ? order : 'asc'}
                  onClick={() => handleSort('created_at')}
                >
                  Data de Criação
                </TableSortLabel>
              </TableCell>
              
              <TableCell align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          
          <TableBody>
            {paginatedManagers.map((manager) => (
              <TableRow 
                key={manager.id} 
                hover
                component={motion.tr}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <TableCell>{manager.id}</TableCell>
                <TableCell>{manager.email}</TableCell>
                <TableCell>
                  {manager.eventos?.length > 0 ? (
                    manager.eventos.map((evento) => (
                      <div key={evento.evento_id}>
                        Evento ID {evento.evento_id}: {evento.user_email}
                      </div>
                    ))
                  ) : (
                    'Nenhum evento associado'
                  )}
                </TableCell>
                <TableCell>
                  {new Date(manager.created_at).toLocaleDateString('pt-PT', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                  })}
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="Editar">
                    <IconButton size="small" sx={{ color: '#5d8ce9' }}>
                      <Edit fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Remover">
                    <IconButton 
                      size="small" 
                      sx={{ color: '#e95d5d' }}
                      onClick={() => handleDeleteClick(manager.id)}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredManagers.length}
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

      <Dialog
        open={openDeleteDialog}
        onClose={handleDeleteCancel}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Tem certeza de que deseja excluir este gestor? Esta ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} color="primary">
            Cancelar
          </Button>
          <Button 
            onClick={handleDeleteConfirm} 
            color="error" 
            autoFocus
            disabled={deleteUser.isPending}
          >
            {deleteUser.isPending ? 'Excluindo...' : 'Excluir'}
          </Button>
        </DialogActions>
      </Dialog>
    </motion.div>
  );
};

export default ManagersList;