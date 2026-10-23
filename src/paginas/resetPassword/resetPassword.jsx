import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import styled from 'styled-components';
import { FiEye, FiEyeOff } from 'react-icons/fi';

// Componentes estilizados
const Container = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #E9BE5D;
  padding: 20px;
`;

const Card = styled.div`
  background: white;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 450px;
  text-align: center;
  transition: transform 0.3s ease;

  &:hover {
    transform: translateY(-5px);
  }
`;

const Title = styled.h2`
  color: rgb(0, 0, 0);
  margin-bottom: 8px;
  font-size: 28px;
  font-weight: 700;
`;

const Subtitle = styled.p`
  color: rgb(0, 0, 0);
  margin-bottom: 32px;
  font-size: 16px;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const FormGroup = styled.div`
  text-align: left;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 8px;
  color: rgb(0, 0, 0);
  font-weight: 600;
  font-size: 14px;
`;

const InputContainer = styled.div`
  position: relative;
  width: 100%;
`;

const Input = styled.input`
  width: 100%;
  padding: 14px 40px 14px 16px;
  border: 2px solid rgb(0, 0, 0);
  border-radius: 8px;
  font-size: 16px;
  transition: all 0.3s;
  outline: none;
  box-sizing: border-box;

  &:focus {
    border-color: #E9BE5D;
    box-shadow: 0 0 0 1px #E9BE5D;
  }
`;

const PasswordToggleIcon = styled.span`
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  color: #666;
  font-size: 18px;

  &:hover {
    color: #E9BE5D;
  }
`;

const Button = styled.button`
  background: #E9BE5D;
  color: white;
  border: none;
  padding: 16px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  margin-top: 10px;

  &:hover {
    background: rgb(0, 0, 0);
  }

  &:disabled {
    background: #a0aec0;
    cursor: not-allowed;
  }
`;

const Loader = styled.div`
  display: inline-block;
  width: 20px;
  height: 20px;
  border: 3px solid rgba(255,255,255,.3);
  border-radius: 50%;
  border-top-color: white;
  animation: spin 1s ease-in-out infinite;
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

export default function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      toast.error('Token de recuperação inválido ou faltando');
      navigate('/login');
    }
  }, [token, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!password || !confirmPassword) {
      toast.error('Por favor, preencha todos os campos');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }

    setLoading(true);

    try {
      await axios.post(`${import.meta.env.VITE_APP_BACKEND_URL}/api/auth/reset-password`, { 
        token, 
        newPassword: password 
      });
      
      toast.success('Senha alterada com sucesso!');
      setTimeout(() => navigate('/login'), 2000);
      
    } catch (error) {
      if (error.response) {
        const message = error.response.data.error || 'Erro ao resetar senha';
        toast.error(message);
        
        if (message.includes('Token')) {
          setTimeout(() => navigate('/login'), 3000);
        }
      } else {
        toast.error('Erro ao conectar com o servidor');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <ToastContainer 
        position="top-center"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      
      <Card>
        <Title>Redefinir Senha</Title>
        <Subtitle>Crie uma nova senha para sua conta</Subtitle>
        
        <Form onSubmit={handleSubmit}>
          <FormGroup>
            <Label>Nova Senha</Label>
            <InputContainer>
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength="8"
                placeholder="Digite sua nova senha"
              />
              <PasswordToggleIcon onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </PasswordToggleIcon>
            </InputContainer>
          </FormGroup>
          
          <FormGroup>
            <Label>Confirmar Nova Senha</Label>
            <InputContainer>
              <Input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Confirme sua nova senha"
              />
              <PasswordToggleIcon onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
              </PasswordToggleIcon>
            </InputContainer>
          </FormGroup>
          
          <Button type="submit" disabled={loading}>
            {loading ? <Loader /> : 'Redefinir Senha'}
          </Button>
        </Form>
      </Card>
    </Container>
  );
}