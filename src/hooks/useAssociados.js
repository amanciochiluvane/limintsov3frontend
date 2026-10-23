import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as associadosService from '../services/associadosService';

export const useAssociados = (eventoId) => {
  return useQuery({
    queryKey: ['associados', eventoId],
    queryFn: () => associadosService.getAssociados(eventoId),
    enabled: !!eventoId,
    staleTime: 1000 * 60 * 5,
  });
};

export const useAddAssociado = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, email }) =>
      associadosService.addAssociado(eventoId, email),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['associados', eventoId] });
    },
  });
};

export const useRemoveAssociado = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventoId, associadoId }) =>
      associadosService.removeAssociado(eventoId, associadoId),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['associados', eventoId] });
    },
  });
};

export const useImpersonate = () => {
  return useMutation({
    mutationFn: associadosService.impersonate,
  });
};

export default {
  useAssociados,
  useAddAssociado,
  useRemoveAssociado,
  useImpersonate,
};