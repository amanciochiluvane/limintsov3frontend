import React from 'react';
import { Navigate } from 'react-router-dom';
import { CircularProgress, Box } from '@mui/material';
import { useAdminUser } from '../hooks/useAdmin'; 

const AdminRoute = ({ children }) => {
  const {
    data: user,
    isLoading,
    isError,
  } = useAdminUser();

 
  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
       <CircularProgress sx={{ color: "#e9be5d" }} />
      </Box>
    );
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