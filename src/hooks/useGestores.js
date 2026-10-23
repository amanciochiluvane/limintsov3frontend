import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as gestoresService from '../services/gestoresService';

export const useGestores = (eventoId) => {
  return useQuery({
    queryKey: ['gestores', eventoId],
    queryFn: () => gestoresService.getGestores(eventoId),
    enabled: !!eventoId,
  });
};

export const useManagerEvents = () => {
  return useQuery({
    queryKey: ['managerEvents'],
    queryFn: gestoresService.getManagerEvents,
  });
};

export const useAddGestor = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, email }) => gestoresService.addGestor(eventoId, email),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['gestores', eventoId] });
    },
  });
};

export const useAcceptInvite = () => {
  return useMutation({
    mutationFn: gestoresService.acceptInvite,
  });
};

export const useRemoveGestor = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, userId }) => gestoresService.removeGestor(eventoId, userId),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['gestores', eventoId] });
    },
  });
};

export default {
  useGestores,
  useManagerEvents,
  useAddGestor,
  useAcceptInvite,
  useRemoveGestor,
};