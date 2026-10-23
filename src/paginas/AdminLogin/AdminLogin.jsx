import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  TextField,
  Button,
  Paper,
  Alert,
  CircularProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { useAdminLogin } from '../../hooks/useAdmin'; 


const StyledContainer = styled(Container)(({ theme }) => ({
  padding: theme.spacing(4),
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(4),
  width: '100%',
  maxWidth: 400,
  borderRadius: '12px',
  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
}));

const GoldButton = styled(Button)(({ theme }) => ({
  backgroundColor: '#e9be5d',
  color: 'white',
  '&:hover': {
    backgroundColor: '#d4a94e',
  },
  marginTop: theme.spacing(2),
}));

const AdminLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const { mutate: login, isPending, isError } = useAdminLogin();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
  

    login(
      { username, password },
      {
        onSuccess: () => {
          
          navigate("/admin")
        },
        onError: (err) => {
          setError(
            err.response?.data?.message ||
            err.message ||
            'Erro ao fazer login. Verifique suas credenciais.'
          );
        },
      }
    );
  };

  return (
    <StyledContainer maxWidth="sm">
      <StyledPaper>
        <Typography 
          variant="h5" 
          gutterBottom 
          style={{ color: '#e9be5d', textAlign: 'center' }}
        >
          Login do Administrador
        </Typography>

        {error && (
          <Alert severity="error" style={{ marginBottom: '16px' }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleLogin}>
          <TextField
            label="Username"
            fullWidth
            margin="normal"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={isPending}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isPending}
          />

          <GoldButton 
            type="submit" 
            fullWidth 
            disabled={isPending}
          >
            {isPending ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              'Entrar'
            )}
          </GoldButton>
        </form>
      </StyledPaper>
    </StyledContainer>
  );
};

export default AdminLogin;