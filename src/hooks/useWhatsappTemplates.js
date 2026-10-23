import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  templateService,
  pacoteTemplateService,
  eventoTemplateService,
  previewService,
} from '../services/whatsappTemplatesService';

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const TEMPLATE_KEYS = {
  all:              ['whatsapp-templates'],
  detail:    (id)  => ['whatsapp-templates', id],
  sources:         ['whatsapp-templates', 'sources'],
  pacote:   (id)  => ['whatsapp-templates', 'pacote', id],
  evento:   (id)  => ['whatsapp-templates', 'evento', id],
  preview:  (tId, eId, cId) => ['whatsapp-templates', 'preview', tId, eId, cId],
};

// ─── Templates CRUD ───────────────────────────────────────────────────────────

export const useTemplates = () =>
  useQuery({
    queryKey: TEMPLATE_KEYS.all,
    queryFn: templateService.getAll,
    staleTime: 1000 * 60 * 5,
  });

export const useTemplate = (id) =>
  useQuery({
    queryKey: TEMPLATE_KEYS.detail(id),
    queryFn: () => templateService.getById(id),
    enabled: !!id,
  });

export const useAvailableSources = () =>
  useQuery({
    queryKey: TEMPLATE_KEYS.sources,
    queryFn: templateService.getAvailableSources,
    staleTime: Infinity, // sources não mudam sem deploy
  });

export const useCreateTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: templateService.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.all }),
  });
};

export const useUpdateTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => templateService.update(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.all });
      qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.detail(id) });
    },
  });
};

export const useDeleteTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: templateService.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.all }),
  });
};

// ─── Pacote → Template ────────────────────────────────────────────────────────

export const usePacoteTemplates = (pacoteId) =>
  useQuery({
    queryKey: TEMPLATE_KEYS.pacote(pacoteId),
    queryFn: () => pacoteTemplateService.getByPacote(pacoteId),
    enabled: !!pacoteId,
  });

export const useUpsertPacoteTemplate = (pacoteId) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tipo, template_id }) =>
      pacoteTemplateService.upsert(pacoteId, tipo, template_id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.pacote(pacoteId) }),
  });
};

export const useDeletePacoteTemplate = (pacoteId) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tipo) => pacoteTemplateService.remove(pacoteId, tipo),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.pacote(pacoteId) }),
  });
};

// ─── Evento → Template (override) ────────────────────────────────────────────

export const useEventoTemplates = (eventoId) =>
  useQuery({
    queryKey: TEMPLATE_KEYS.evento(eventoId),
    queryFn: () => eventoTemplateService.getByEvento(eventoId),
    enabled: !!eventoId,
  });

export const useUpsertEventoTemplate = (eventoId) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tipo, template_id }) =>
      eventoTemplateService.upsert(eventoId, tipo, template_id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.evento(eventoId) }),
  });
};

export const useDeleteEventoTemplate = (eventoId) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tipo) => eventoTemplateService.remove(eventoId, tipo),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: TEMPLATE_KEYS.evento(eventoId) }),
  });
};

// ─── Preview ──────────────────────────────────────────────────────────────────

export const useTemplatePreview = (templateId, eventoId, convidadoId) =>
  useQuery({
    queryKey: TEMPLATE_KEYS.preview(templateId, eventoId, convidadoId),
    queryFn: () => previewService.preview(templateId, eventoId, convidadoId),
    enabled: !!templateId && !!eventoId && !!convidadoId,
  });