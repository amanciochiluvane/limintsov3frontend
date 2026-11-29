// Dados de que o mapa precisa, tipados. As chaves da cache são as mesmas dos hooks antigos
// (hooks/useEventos.js, hooks/useConvidados.js): o resto do painel vê as mesmas respostas.
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import type { Convidado } from './modelo';

const api = axios.create({ baseURL: import.meta.env.VITE_APP_BACKEND_URL, withCredentials: true });

export interface Utilizador { user?: { evento_id?: number | null } }
export interface EventoMapa {
  data_evento?: string | null;
  local_evento?: string | null;
  protagonistas?: { primeiro_nome?: string | null }[] | null;
}

export const useUtilizador = () =>
  useQuery<Utilizador>({ queryKey: ['currentUser'], queryFn: () => api.get('/api/auth/me').then((r) => r.data), staleTime: 15 * 60_000, retry: 1, refetchOnWindowFocus: false });

export const useEvento = (eventoId: number | null) =>
  useQuery<EventoMapa>({
    queryKey: ['evento', eventoId],
    // a rota devolve { success, data }; os hooks antigos guardam a resposta inteira
    queryFn: () => api.get(`/api/eventos/${eventoId}`).then((r) => r.data),
    select: (r) => ((r as { data?: EventoMapa }).data ?? r),
    enabled: !!eventoId,
    staleTime: 5 * 60_000,
  });

/** Convidados do evento, sempre frescos (outra pessoa pode estar a sentar convidados noutro aparelho). */
export const useConvidadosMapa = (eventoId: number | null) =>
  useQuery<Convidado[]>({
    queryKey: ['convidados', eventoId],
    queryFn: () => api.get(`/api/convidados/${eventoId}`).then((r) => r.data),
    enabled: !!eventoId,
    staleTime: 2 * 60_000,
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });
