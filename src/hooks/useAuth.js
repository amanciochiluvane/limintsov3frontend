import { useMutation } from '@tanstack/react-query';
import { loginWithEmail, loginWithGoogle, forgotPassword,logout } from '../services/authService';

export const useLoginEmail = () =>
  useMutation({ mutationFn: loginWithEmail });

export const useLoginGoogle = () =>
  useMutation({ mutationFn: loginWithGoogle });

export const useForgotPassword = () =>
  useMutation({ mutationFn: forgotPassword });

export const useLogout = () =>
  useMutation({
    mutationFn: logout,
  });