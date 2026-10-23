import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mensagensManuaisService } from '../services/mensagensManuaisService';

export const MM_KEYS = {
  contactos: ['mensagens-manuais', 'contactos'],
  convidadosEvento: (eventoId, filtros) => ['mensagens-manuais', 'convidados-evento', eventoId, filtros],
  relatorio: (filtros) => ['mensagens-manuais', 'relatorio', filtros],
  lote: (loteId) => ['mensagens-manuais', 'lote', loteId],
  lotes: ['mensagens-manuais', 'lotes'],
  recebidas: ['mensagens-manuais', 'recebidas'],
};

// ─── Contactos manuais ────────────────────────────────────────────────────────
export const useContactosManuais = (params = {}) =>
  useQuery({
    queryKey: [...MM_KEYS.contactos, params],
    queryFn: () => mensagensManuaisService.getContactos(params),
  });

export const useUploadContactosManuais = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: mensagensManuaisService.uploadContactos,
    onSuccess: () => qc.invalidateQueries({ queryKey: MM_KEYS.contactos }),
  });
};

export const useDeleteContactoManual = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: mensagensManuaisService.deleteContacto,
    onSuccess: () => qc.invalidateQueries({ queryKey: MM_KEYS.contactos }),
  });
};

// ─── Convidados de um evento registado ────────────────────────────────────────
export const useConvidadosEventoParaEnvio = (eventoId, filtros = {}) =>
  useQuery({
    queryKey: MM_KEYS.convidadosEvento(eventoId, filtros),
    queryFn: () => mensagensManuaisService.getConvidadosEvento(eventoId, filtros),
    enabled: !!eventoId,
  });

// ─── Estrutura de um template do WhatsApp (parâmetros, header, botões) ────────
export const useEstruturaTemplate = (nome, idioma) =>
  useQuery({
    queryKey: ['mensagens-manuais', 'template', nome, idioma],
    queryFn: () => mensagensManuaisService.getEstruturaTemplate(nome, idioma),
    enabled: !!nome && nome.length >= 3,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

// ─── Upload de imagem de header ───────────────────────────────────────────────
export const useUploadHeaderImagem = () =>
  useMutation({
    mutationFn: mensagensManuaisService.uploadHeaderImagem,
  });

// ─── Envio de campanha ─────────────────────────────────────────────────────────
export const useEnviarCampanha = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: mensagensManuaisService.enviarCampanha,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mensagens-manuais', 'relatorio'] });
      qc.invalidateQueries({ queryKey: ['mensagens-manuais', 'lote'] });
      qc.invalidateQueries({ queryKey: MM_KEYS.lotes });
    },
  });
};

// ─── Relatório de entrega ──────────────────────────────────────────────────────
export const useRelatorioEnvios = (filtros = {}, options = {}) =>
  useQuery({
    queryKey: MM_KEYS.relatorio(filtros),
    queryFn: () => mensagensManuaisService.getRelatorio(filtros),
    refetchInterval: 15000,
    ...options,
  });

/**
 * Detalhe de um lote: todas as linhas de envio desse lote.
 * Usa o endpoint /relatorio?lote_id=… já existente no backend.
 */
export const useLoteDetalhe = (loteId, options = {}) =>
  useQuery({
    queryKey: MM_KEYS.lote(loteId),
    queryFn: () => mensagensManuaisService.getRelatorio({ lote_id: loteId }),
    enabled: !!loteId,
    refetchInterval: 15000,
    ...options,
  });

export const useResumoLotes = () =>
  useQuery({
    queryKey: MM_KEYS.lotes,
    queryFn: mensagensManuaisService.getResumoLotes,
    refetchInterval: 20000,
  });

/**
 * Todas as linhas de envio (até 500), usadas para cruzar mensagens recebidas
 * com o lote de origem sem precisar de alterações no backend.
 */
export const useTodosEnvios = () =>
  useQuery({
    queryKey: MM_KEYS.relatorio({ all: true }),
    queryFn: () => mensagensManuaisService.getRelatorio({}),
    refetchInterval: 30000,
  });

// ─── Central de mensagens recebidas ────────────────────────────────────────────
export const useMensagensRecebidasManuais = () =>
  useQuery({
    queryKey: MM_KEYS.recebidas,
    queryFn: mensagensManuaisService.getMensagensRecebidas,
    refetchInterval: 20000,
  });

export const useMarcarMensagensComoLidas = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: mensagensManuaisService.marcarComoLidas,
    onSuccess: () => qc.invalidateQueries({ queryKey: MM_KEYS.recebidas }),
  });
};

export const useDeleteMensagensRecebidasManuais = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: mensagensManuaisService.deleteMensagensRecebidas,
    onSuccess: () => qc.invalidateQueries({ queryKey: MM_KEYS.recebidas }),
  });
};
