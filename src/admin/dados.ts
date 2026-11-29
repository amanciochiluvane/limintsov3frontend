// Dados do painel admin: pedidos tipados e cache (react-query). As chaves são as mesmas dos hooks
// antigos (hooks/useAdmin.js), que o gestor de WhatsApp ainda usa.
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { conviteApi } from '../convite/api';
import { criarFonte } from '../services/mensagensFonte';

const api = axios.create({ baseURL: import.meta.env.VITE_APP_BACKEND_URL, withCredentials: true, headers: { 'X-Sessao': 'admin' } });

export interface Protagonista {
  id: number; tipo: string | null; primeiro_nome: string | null; ultimo_nome: string | null; contacto: string | null; email: string | null;
  nome_pai: string | null; nome_mae: string | null; declaracao: string | null;
}
export interface Evento {
  id: number; user_id: number; user_email: string; tipo_evento: string | null; pacote_id: number | null; pacote_nome: string;
  data_evento: string | null; horario_evento: string | null; local_evento: string | null; localizacao_google_maps: string | null; organizacao: string | null;
  musica_fundo: string | null; dress_code: string | null; versiculos: string | null; caracteristicas_convite: string | null; cores: string[] | null;
  site_url: string | null; convite_modo: 'link_externo' | 'editor' | null; editor_ativo: boolean; whatsapp_enabled: boolean;
  galeria_fotos: string[]; foto_perfil: string | null;
  protagonistas: Protagonista[];
  contas_bancarias: { id: number; nome_banco: string | null; titular: string | null; nib: string | null }[];
  carteiras_moveis: { id: number; titular: string | null; contacto: string | null }[];
  lista_presentes: { id: number; artigo: string | null; loja: string | null; contacto: string | null; localizacao: string | null }[];
  programas_evento: { id: number; tipo_programa: string | null; data_programa: string | null; hora_programa: string | null; local_programa: string | null }[];
  gestores: { id: number; user_id: number }[];
}
export interface UtilizadorPendente { id: number; email: string; created_at: string; is_event_manager: boolean; tipo_evento: string | null; pacote_nome: string | null }
export interface Gestor { id: number; email: string; created_at: string; eventos: { evento_id: number; user_email: string }[] }
export interface Pacote { id: number; nome: string }
export type Funcionalidade = 'whatsapp';

const COLUNA: Record<Funcionalidade, 'whatsapp_enabled'> = { whatsapp: 'whatsapp_enabled' };

export const mensagemErro = (e: unknown, omissao = 'Algo correu mal. Tente novamente.') => {
  if (!axios.isAxiosError(e)) return omissao;
  const d = e.response?.data as { error?: string; message?: string } | undefined;
  return d?.error ?? d?.message ?? (e.response ? omissao : 'Sem ligação ao servidor');
};

// ─── Leitura ──────────────────────────────────────────────────────────────────

/** Mensagens dos convidados: por ver em cada evento e as mensagens livres do mês (limite da Meta). */
export interface ResumoMensagens {
  porEvento: { evento_id: number; por_ver: number; ultima_em: string }[];
  total: number;
  limite: { usadas: number; limite: number; restantes: number; bloqueado: boolean; inicio: string; renova: string };
}
export const useResumoMensagens = () => useQuery({
  queryKey: ['adminMensagens'], queryFn: () => api.get<ResumoMensagens>('/api/admin/mensagens/resumo').then((r) => r.data), refetchInterval: 60000,
});
export function useMarcarVistas() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (eventoId: number) => api.post(`/api/admin/mensagens/${eventoId}/vistas`), onSuccess: () => qc.invalidateQueries({ queryKey: ['adminMensagens'] }) });
}
/** A caixa de mensagens do cliente, com a sessão da equipa. */
export const fonteAdmin = criarFonte(api, 'admin');

export const useEventos = () => useQuery({ queryKey: ['adminEventos'], queryFn: () => api.get<Evento[]>('/api/admin/eventos').then((r) => r.data) });
export const usePendentes = () => useQuery({ queryKey: ['usersNotApproved'], queryFn: () => api.get<UtilizadorPendente[]>('/api/admin/users-not-approved').then((r) => r.data) });
export const useGestores = () => useQuery({ queryKey: ['managers'], queryFn: () => api.get<Gestor[]>('/api/admin/managers').then((r) => r.data) });
export const usePacotesAdmin = () => useQuery({ queryKey: ['adminPacotes'], queryFn: () => api.get<Pacote[]>('/api/pacotes').then((r) => r.data) });
export const useCatalogo = () => useQuery({ queryKey: ['adminCatalogo'], queryFn: conviteApi.templatesAdmin });

// ─── Escrita ──────────────────────────────────────────────────────────────────

/** Mutação com aviso de sucesso/erro e atualização das listas afetadas. */
function useAcao<V>(fn: (v: V) => Promise<unknown>, chaves: string[], sucesso?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (sucesso) toast.success(sucesso);
      return Promise.all(chaves.map((k) => qc.invalidateQueries({ queryKey: [k] })));
    },
    onError: (e) => { toast.error(mensagemErro(e)); },
  });
}

export const useAprovar = () => useAcao((userId: number) => api.post('/api/admin/approve-user', { userId }), ['usersNotApproved', 'adminEventos', 'managers'], 'Conta aprovada.');
export const useApagarUtilizador = () => useAcao((userId: number) => api.post('/api/admin/delete-user', { userId }), ['usersNotApproved', 'managers'], 'Conta apagada.');
export const useApagarEvento = () => useAcao((id: number) => api.delete(`/api/admin/eventos/${id}`), ['adminEventos'], 'Evento e conta apagados.');
export const useMudarPacote = () => useAcao((v: { id: number; pacote_id: number }) => api.put(`/api/admin/eventos/${v.id}/pacote`, { pacote_id: v.pacote_id }), ['adminEventos'], 'Pacote guardado.');
export const useMudarSite = () => useAcao((v: { id: number; site_url: string }) => api.put(`/api/admin/eventos/${v.id}/site-url`, { site_url: v.site_url }), ['adminEventos'], 'Endereço guardado.');

/** Liga/desliga já no ecrã e desfaz se o servidor recusar. */
export function useFuncionalidade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; feature: Funcionalidade; enabled: boolean }) => api.put(`/api/admin/eventos/${v.id}/feature`, { feature: v.feature, enabled: v.enabled }),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: ['adminEventos'] });
      const antes = qc.getQueryData<Evento[]>(['adminEventos']);
      qc.setQueryData<Evento[]>(['adminEventos'], (l) => l?.map((e) => (e.id === v.id ? { ...e, [COLUNA[v.feature]]: v.enabled } : e)));
      return { antes };
    },
    onError: (e, _v, ctx) => {
      qc.setQueryData(['adminEventos'], ctx?.antes);
      toast.error(mensagemErro(e));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['adminEventos'] }),
  });
}

export const entrarComoCliente = async (email: string) => {
  const { data } = await api.post<{ token: string; user: unknown }>('/api/admin/impersonate', { email });
  sessionStorage.setItem('token', data.token);
  sessionStorage.setItem('user', JSON.stringify(data.user));
};
export const terminarSessao = () => api.post('/api/admin/logout');
export const iniciarSessao = (v: { username: string; password: string }) => api.post('/api/admin/login', v);

// ─── Formatação ───────────────────────────────────────────────────────────────

/** Dia do calendário, sem o fuso horário o mudar. */
export function dia(iso: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) return null;
  // com hora (timestamp) conta o dia local; só com a data, o próprio dia
  const d = (iso ?? '').length > 10 ? new Date(iso!) : new Date(+m[1], +m[2] - 1, +m[3]);
  return Number.isNaN(d.getTime()) ? null : d;
}
export const fmtDia = (iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }) =>
  dia(iso)?.toLocaleDateString('pt-PT', opts) ?? '—';
export function diasAte(iso: string | null | undefined): number | null {
  const d = dia(iso);
  if (!d) return null;
  const hoje = new Date();
  return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime()) / 86_400_000);
}
export function quando(iso: string | null | undefined): string {
  const n = diasAte(iso);
  if (n === null) return 'Sem data';
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Amanhã';
  if (n === -1) return 'Ontem';
  return n > 0 ? `Faltam ${n} dias` : `Há ${-n} dias`;
}
export const nomesDe = (e: Evento) => e.protagonistas.map((p) => p.primeiro_nome?.trim()).filter(Boolean).slice(0, 2).join(' & ') || `Evento ${e.id}`;
export const iniciais = (s: string) => s.split(/[\s&@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
export const semAcentos = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Só endereços da web: o campo é texto livre. */
export const linkSeguro = (u: string | null | undefined) => (u && /^https?:\/\//i.test(u) ? u : null);
