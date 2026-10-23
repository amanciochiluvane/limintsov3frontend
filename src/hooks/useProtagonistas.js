import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as protagonistasService from '../services/protagonistasService';

export const useProtagonistas = (eventoId) => {
  return useQuery({
    queryKey: ['protagonistas', eventoId],
    queryFn: () => protagonistasService.getProtagonistas(eventoId),
    enabled: !!eventoId,
  });
};

export const useCreateProtagonista = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: protagonistasService.createProtagonista,
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({ queryKey: ['protagonistas', data.eventoId] });
    },
  });
};

export const useUpdateProtagonista = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => protagonistasService.updateProtagonista(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protagonistas'] });
      queryClient.invalidateQueries({ queryKey: ['evento'] });
    },
  });
};

export const useDeleteProtagonista = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: protagonistasService.deleteProtagonista,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protagonistas'] });
    },
  });
};

export const useSaveDeclaracoes = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, declaracoes }) => protagonistasService.saveDeclaracoes(eventoId, declaracoes),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['protagonistas', eventoId] });
    },
  });
};

export default {
  useProtagonistas,
  useCreateProtagonista,
  useUpdateProtagonista,
  useDeleteProtagonista,
  useSaveDeclaracoes,
};