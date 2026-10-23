import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as eventosService from '../services/eventosServices';
import { getCurrentUser } from '../services/authService';


export const useCurrentUser = () => {
  return useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUser,
    staleTime: 1000 * 60 * 15,     
    retry: 1,
    refetchOnWindowFocus: false,
  });
};



export const useEventos = () => {
  return useQuery({
    queryKey: ['eventos'],
    queryFn: eventosService.getEventos,
    staleTime: 1000 * 60 * 5,      
    refetchOnWindowFocus: false,
  });
};


export const useEventoById = (eventoId) => {
  return useQuery({
    queryKey: ['evento', eventoId],
    queryFn: () => eventosService.getEventoById(eventoId),
    enabled: !!eventoId,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  });
};


export const useCreateEvento = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: eventosService.createEvento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eventos'] });
    },
  });
};


export const useUpdateEvento = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => eventosService.updateEvento(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['evento', id] });
      queryClient.invalidateQueries({ queryKey: ['eventos'] });
    },
  });
};


export const useUpdateEventoPATCH = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => eventosService.updateEventoPATCH(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['evento', id] });
      queryClient.invalidateQueries({ queryKey: ['eventos'] });
    },
  });
};


export const useDeleteEvento = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: eventosService.deleteEvento,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eventos'] });
    },
  });
};



export const useProtagonistas = (eventoId) => {
  return useQuery({
    queryKey: ['protagonistas', eventoId],
    queryFn: () => eventosService.getProtagonistas(eventoId),
    enabled: !!eventoId,
  });
};


export const useConvidados = (eventoId) => {
  return useQuery({
    queryKey: ['convidados', eventoId],
    queryFn: () => eventosService.getConvidados(eventoId),
    enabled: !!eventoId,
  });
};


export const useProgramasEvento = (eventoId) => {
  return useQuery({
    queryKey: ['programas', eventoId],
    queryFn: () => eventosService.getProgramasEvento(eventoId),
    enabled: !!eventoId,
  });
};


export const useCreateProgramasEvento = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, programas }) =>
      eventosService.createProgramasEvento(eventoId, programas),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['programas', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useContasBancarias = (eventoId) => {
  return useQuery({
    queryKey: ['contasBancarias', eventoId],
    queryFn: () => eventosService.getContasBancarias(eventoId),
    enabled: !!eventoId,
  });
};


export const useCreateContaBancaria = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, contas }) =>
      eventosService.createContaBancaria(eventoId, contas),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['contasBancarias', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useCarteirasMoveis = (eventoId) => {
  return useQuery({
    queryKey: ['carteirasMoveis', eventoId],
    queryFn: () => eventosService.getCarteirasMoveis(eventoId),
    enabled: !!eventoId,
  });
};


export const useCreateCarteiraMovel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, carteiras }) =>
      eventosService.createCarteiraMovel(eventoId, carteiras),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['carteirasMoveis', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useListaPresentes = (eventoId) => {
  return useQuery({
    queryKey: ['listaPresentes', eventoId],
    queryFn: () => eventosService.getListaPresentes(eventoId),
    enabled: !!eventoId,
  });
};


export const useCreateListaPresentes = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, itens }) =>
      eventosService.createListaPresentes(eventoId, itens),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['listaPresentes', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
}; 


export const useUploadFotos = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, formData }) =>
      eventosService.uploadFotos(eventoId, formData),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['fotos', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};

export const useUploadFotosPosicionadas = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, posicao, formData }) =>
      eventosService.uploadFotosPosicionadas(eventoId, posicao, formData),

    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['fotos', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};

export const useRemoveFotoPosicionada = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, posicao }) =>
      eventosService.removeFotoPosicionada(eventoId, posicao),

    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['fotos', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};

export const useRemoveFotoLivre = () => {
  const queryClient = useQueryClient();
 

  return useMutation({
    mutationFn: ({ eventoId,url }) =>
      
      eventosService.removeFotoLivre(eventoId,url),

    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['fotos', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useUploadFotoPerfil = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, formData }) =>
      eventosService.uploadFotoPerfil(eventoId, formData),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useFotos = (eventoId) => {
  return useQuery({
    queryKey: ['fotos', eventoId],
    queryFn: () => eventosService.getFotos(eventoId),
    enabled: !!eventoId,
  });
};


export const useMusica = (eventoId) => {
  return useQuery({
    queryKey: ['musica', eventoId],
    queryFn: () => eventosService.getMusica(eventoId),
    enabled: !!eventoId,
  });
};
export const useSaveMusica = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, formData, musicUrl }) => 
      eventosService.saveMusica(eventoId, formData, musicUrl),
    
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['musica', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useSaveMusicaYoutube = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, youtubeUrl, onProgress, signal }) =>
      eventosService.saveMusicaYoutube(eventoId, youtubeUrl, onProgress, signal),

    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['musica', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};

export const useDeleteMusica =() => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: eventosService.deleteMusica,
    onSuccess: (_, eventoId) => {
      queryClient.invalidateQueries({ queryKey: ['musica', eventoId] });
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useUpdatePaletaEscolhida = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, paleta_escolhida }) =>
      eventosService.updatePaletaEscolhida(eventoId, paleta_escolhida),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};


export const useUpdateEventoSiteUrl = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventoId, site_url }) =>
      eventosService.updateEventoSiteUrl(eventoId, site_url),
    onSuccess: (_, { eventoId }) => {
      queryClient.invalidateQueries({ queryKey: ['evento', eventoId] });
    },
  });
};

export default {
  useCurrentUser,
  useEventos,
  useEventoById,
  useCreateEvento,
  useUpdateEvento,
  useUpdateEventoPATCH,
  useDeleteEvento,
  useProtagonistas,
  useConvidados,
  useProgramasEvento,
  useCreateProgramasEvento,
  useContasBancarias,
  useCreateContaBancaria,
  useCarteirasMoveis,
  useCreateCarteiraMovel,
  useListaPresentes,
  useCreateListaPresentes,
  useUploadFotos,
  useUploadFotoPerfil,
  useFotos,
  useMusica,
  useSaveMusica,
  useSaveMusicaYoutube,
  useDeleteMusica,
  useUpdatePaletaEscolhida,
  useUpdateEventoSiteUrl,
};