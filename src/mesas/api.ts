// Pedidos do mapa de mesas ao servidor.
import axios from 'axios';
import type { Elemento, Planta } from './modelo';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

type ElementoServidor = Elemento & { id?: number };

export const mesasApi = {
  planta: (eventoId: number) =>
    api.get<{ sala: Planta['sala']; elementos: ElementoServidor[]; modelos?: Planta['modelos'] }>(`/${eventoId}/planta`).then((r) => r.data),
  guardar: (eventoId: number, planta: Planta) =>
    api.put<{ sala: Planta['sala']; elementos: ElementoServidor[]; modelos?: Planta['modelos'] }>(`/${eventoId}/planta`, planta).then((r) => r.data),
  sentar: (eventoId: number, atribuicoes: { convidadoId: number; mesaUid: string | null }[]) =>
    api.put<{ atualizados: number }>(`/${eventoId}/sentar`, { atribuicoes }).then((r) => r.data),
};

export const erroDe = (e: unknown): string => {
  if (axios.isAxiosError(e)) return (e.response?.data as { error?: string } | undefined)?.error ?? (e.response ? `Erro ${e.response.status}` : 'Sem ligação ao servidor');
  return e instanceof Error ? e.message : 'Erro inesperado';
};
