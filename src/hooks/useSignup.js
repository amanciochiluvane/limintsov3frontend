import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchPacotesByTipoEvento, signupRequest, verifySignup, resendOtp } from '../services/signupService';

export const usePacotesByTipo = (tipoEvento, enabled) =>
  useQuery({
    queryKey: ['pacotes-by-tipo', tipoEvento],
    queryFn: () => fetchPacotesByTipoEvento(tipoEvento),
    enabled: !!tipoEvento && enabled,
    staleTime: 1000 * 60 * 5,
  });

export const useSignupRequest = () =>
  useMutation({ mutationFn: signupRequest });

export const useVerifySignup = () =>
  useMutation({ mutationFn: verifySignup });

export const useResendOtp = () =>
  useMutation({ mutationFn: resendOtp });