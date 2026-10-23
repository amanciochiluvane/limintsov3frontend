// hooks/usePacotes.js
import { useQuery } from '@tanstack/react-query';
import { getAllPacotes, getPacoteById } from '../services/pacotesServices';

export const usePacotes = () => {
  return useQuery({
    queryKey: ['pacotes'],
    queryFn: getAllPacotes,
    staleTime: 1000 * 60 * 5,     
    cacheTime: 1000 * 60 * 10,    
  });
};

export const usePacoteById = (id) => {
  return useQuery({
    queryKey: ['pacote', id],
    queryFn: () => getPacoteById(id),
    enabled: !!id,                    
    staleTime: 1000 * 60 * 5,
  });
};