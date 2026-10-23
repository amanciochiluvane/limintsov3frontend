import React from 'react';
import { Navigate } from 'react-router-dom';
import { CircularProgress, Box } from '@mui/material';
import { useCurrentUser } from '../hooks/useEventos';

const UserRoute = ({ children }) => {
  const {
    data: user,
    isLoading,
    isError,
  } = useCurrentUser();

 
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
    return <Navigate to="/login" replace />;
  }


  

  return children;
};

export default UserRoute;