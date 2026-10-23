import React, { useState } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { FaTrash } from 'react-icons/fa';
import { useUsersNotApproved, useApproveUser, useDeleteUser } from '../../hooks/useAdmin';
import './styles/UsersList.css';

const UsersList = () => {
  const [selectedUserId, setSelectedUserId] = useState(null);

  const { 
    data: users = [], 
    isLoading, 
    refetch 
  } = useUsersNotApproved();

  const approveUser = useApproveUser();
  const deleteUser = useDeleteUser();

  const handleApproveUser = (userId) => {
    approveUser.mutate(userId, {
      onSuccess: (response) => {
        toast.success(response?.message || 'Usuário aprovado com sucesso!');
        refetch(); // Atualiza a lista após aprovação
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Erro ao aprovar usuário');
      }
    });
  };

  const handleDeleteUser = (userId) => {
    if (!window.confirm('Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.')) {
      return;
    }

    deleteUser.mutate(userId, {
      onSuccess: (response) => {
        toast.success(response?.message || 'Usuário excluído com sucesso!');
        refetch(); 
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Erro ao excluir usuário');
      }
    });
  };

  return (
    <div className="users-list-container">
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
        toastClassName="custom-toast"
      />
      
      <div className="users-list-header">
        <h2>Usuários Não Aprovados</h2>
        <div className="users-list-stats">
          <span className="stat-badge">{users.length} pendentes</span>
        </div>
      </div>

      {isLoading ? (
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Carregando usuários...</p>
        </div>
      ) : users.length === 0 ? (
        <div className="empty-state">
          <p>Nenhum usuário aguardando aprovação</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Data de Criação</th>
                <th>É Gestor?</th>
                <th>Tipo de Evento</th>
                <th>Pacote</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td data-label="ID">{user.id}</td>
                  <td data-label="Email">{user.email}</td>
                  <td data-label="Data de Criação">
                    {new Date(user.created_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td data-label="É Gestor?">
                    {user.is_event_manager ? 'Sim' : 'Não'}
                  </td>
                  <td data-label="Tipo de Evento">
                    {!user.is_event_manager && user.tipo_evento 
                      ? user.tipo_evento 
                      : 'N/A'}
                  </td>
                  <td data-label="Pacote">
                    {!user.is_event_manager && user.pacote_nome 
                      ? user.pacote_nome 
                      : 'N/A'}
                  </td>
                  <td data-label="Ação">
                    <div className="action-buttons">
                      <button
                        onClick={() => handleApproveUser(user.id)}
                        className="approve-button"
                        disabled={approveUser.isPending}
                      >
                        {approveUser.isPending && selectedUserId === user.id 
                          ? 'Aprovando...' 
                          : 'Aprovar'}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="delete-button"
                        title="Excluir usuário"
                        disabled={deleteUser.isPending}
                      >
                        <FaTrash className="delete-icon" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UsersList;