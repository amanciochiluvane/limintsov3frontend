import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as convidadosService from '../services/convidadosService';


export const useConvidados = (eventoId) => {
  return useQuery({
    queryKey: ['convidados', eventoId],
    queryFn: () => convidadosService.getConvidados(eventoId),
    enabled: !!eventoId,
    staleTime: 1000 * 60 * 2,     
    gcTime: 1000 * 60 * 10,       
    refetchInterval: 5000,         
    refetchIntervalInBackground: true,   
    refetchOnWindowFocus: true,          
   
  });
};
export const useConvidadoConviteUrl = (eventoId, id) => {
  return useQuery({
    queryKey: ['conviteUrl', eventoId, id],
    queryFn: () => convidadosService.getConvidadoConviteUrl(eventoId, id),
    enabled: !!eventoId && !!id,
  });
};

export const useCreateConvidado = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, data }) => convidadosService.createConvidado(eventoId, data),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['convidados', eventoId] });
    },
  });
};

export const useUpdateConvidado = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => convidadosService.updateConvidado(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['convidados'] });
    },
  });
};

export const useDeleteConvidado = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: convidadosService.deleteConvidado,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['convidados'] });
    },
  });
};

export const useCheckInConvidado = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, checkin }) => convidadosService.checkInConvidado(id, checkin),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['convidados'] });
    },
  });
};

export const useUploadConvidados = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, convidados, atualizarExistentes }) =>
      convidadosService.uploadConvidados(eventoId, convidados, atualizarExistentes),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['convidados', eventoId] });
    },
  });
};

export const useSendConvidadoInvite = () => {
  return useMutation({
    mutationFn: ({ id, site_url }) => convidadosService.sendConvidadoInvite(id, site_url),
  });
};

export const useSendBulkConvidadoInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, site_url }) => convidadosService.sendBulkConvidadoInvite(ids, site_url),
    // os emails ficam na fila: o aviso de progresso começa logo a acompanhá-los
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['enviosEmail'] }),
  });
};

/** Progresso dos convites por email (saem aos poucos: o Gmail não aceita muitos de uma vez). */
export const useEnviosEmail = (eventoId) => {
  return useQuery({
    queryKey: ['enviosEmail', eventoId],
    queryFn: () => convidadosService.getEnviosEmail(eventoId),
    enabled: !!eventoId,
    // a enviar: atualiza a cada 4 s; sem envios, só de vez em quando
    refetchInterval: (query) => ((query.state.data ?? []).some((l) => !l.concluido) ? 4000 : 30000),
    refetchIntervalInBackground: true,
  });
};

export const useSendConvidadoInvitePDF = () => {
  return useMutation({
    mutationFn: ({ id, site_url }) => convidadosService.sendConvidadoInvitePDF(id, site_url),
  });
};

export const useVerificarConvidado = () => {
  return useMutation({
    mutationFn: convidadosService.verificarConvidado,
  });
};

export const useAtualizarRestricoesAlimentares = () => {
  return useMutation({
    mutationFn: convidadosService.atualizarRestricoesAlimentares,
  });
};

export const useMensagensRecebidas = (eventoId) => {
  return useQuery({
    queryKey: ['mensagensRecebidas', eventoId],
    queryFn: () => convidadosService.getMensagensRecebidas(eventoId),
    enabled: !!eventoId,
  });
};

export const useDeleteMensagensRecebidas = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, ids }) => convidadosService.deleteMensagensRecebidas(eventoId, ids),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['mensagensRecebidas', eventoId] });
    },
  });
};


export const useConfirmarPresencaAdmin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, convidadoId, confirmacao, numero_pessoas }) =>
      convidadosService.confirmarPresencaAdmin(eventoId, convidadoId, confirmacao, numero_pessoas),
    
    onSuccess: (data, { eventoId }) => {
 
      queryClient.invalidateQueries({ queryKey: ['convidados', eventoId] });     

    },
    
    onError: (error) => {
      console.error('Erro ao confirmar presença:', error);
    },
  });
};

// Export default mantendo compatibilidade
export default {
  useConvidados,
  useConvidadoConviteUrl,
  useCreateConvidado,
  useUpdateConvidado,
  useDeleteConvidado,
  useCheckInConvidado,
  useUploadConvidados,
  useSendConvidadoInvite,
  useSendBulkConvidadoInvite,
  useEnviosEmail,
  useSendConvidadoInvitePDF,
  useVerificarConvidado,
  useAtualizarRestricoesAlimentares,
  useMensagensRecebidas,
  useDeleteMensagensRecebidas,
  useConfirmarPresencaAdmin,   // ← Nova exportação
};