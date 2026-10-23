import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as mesasService from '../services/mesasService';

export const useMesas = (eventoId) => {
  return useQuery({
    queryKey: ['mesas', eventoId],
    queryFn: () => mesasService.getMesas(eventoId),
    enabled: !!eventoId,
  });
};

export const useCreateMesa = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, data }) => mesasService.createMesa(eventoId, data),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['mesas', eventoId] });
    },
  });
};

export const useUpdateMesa = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => mesasService.updateMesa(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mesas'] });
    },
  });
};

export const useUpdateMesaDrag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, x, y }) => mesasService.updateMesaDrag(id, { x, y }),   
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mesas'] });
    },
  });
};

export const useDeleteMesa = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => mesasService.deleteMesa(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mesas'] });
    },
  });
};

export default {
  useMesas,
  useCreateMesa,
  useUpdateMesa,
  useUpdateMesaDrag,
  useDeleteMesa,
};