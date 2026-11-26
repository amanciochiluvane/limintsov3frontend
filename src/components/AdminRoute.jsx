import React from 'react';
import { Navigate } from 'react-router-dom';
import Carregando from './Carregando';
import { useAdminUser } from '../hooks/useAdmin'; 

const AdminRoute = ({ children }) => {
  const {
    data: user,
    isLoading,
    isError,
  } = useAdminUser();

 
  if (isLoading) {
    return <Carregando />;
  }


  if (isError || !user) {
    return <Navigate to="/admin-login" replace />;
  }


  if (!user.isAdmin) {
    return <Navigate to="/admin-login" replace />;
  }

  return children;
};

export default AdminRoute;