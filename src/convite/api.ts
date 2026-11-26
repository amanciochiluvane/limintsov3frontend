// Cliente da API do editor de convites (/api/convites).
import axios from 'axios';
import type { InviteDoc, Node, Theme } from './documento/schema';
import type { Copias, PaginaElementor } from './importer/porLink';
import type { CarteiraMovel, ContaBancaria, Declaracao, PresenteItem, ProgramaItem } from './documento/variables';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_APP_BACKEND_URL}/api/convites`,
  withCredentials: true,
});
// nas páginas do admin usa a sessão de admin, mesmo que o browser também tenha a de um cliente
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) config.headers.set('X-Sessao', 'admin');
  return config;
});

export interface EventoContexto {
  id: number;
  tipo: string | null;
  data: string | null;
  hora: string | null;
  local: string | null;
  organizacao: string | null;
  mapa: string | null;
  galeria: string[];
  musica?: string | null;
  fotoPerfil?: string | null;
  siteUrl?: string | null;
  conviteModo?: 'link_externo' | 'editor';
  /** O cliente pode usar o editor (ativado pelo admin). */
  editorAtivo?: boolean;
  protagonistas: string[];
  /** Do painel: programa, contas bancárias, carteiras móveis e lista de presentes. */
  programa?: ProgramaItem[];
  contas?: ContaBancaria[];
  carteiras?: CarteiraMovel[];
  presentes?: PresenteItem[];
  declaracoes?: Declaracao[];
}

export interface ConviteDTO {
  id: number;
  evento_id: number;
  template_id: number | null;
  slug: string;
  documento: InviteDoc;
  revisao: number;
  versao_publicada_id: number | null;
  publicado_em: string | null;
  updated_at: string;
  url_publica: string;
  /** Documento da edição em tempo real ("convite:<id>:<geração>"). */
  colaboracao?: string;
}

/** Como a pessoa aparece aos outros na edição em tempo real. */
export interface Eu { nome: string; admin?: boolean }

export interface TemplateResumo {
  id: number;
  slug: string;
  nome: string;
  categoria: string | null;
  tags: string[];
  thumbnail_url: string | null;
  origem: string;
}

export interface TemplateAdmin extends TemplateResumo {
  ativo: boolean;
  ordem: number;
  updated_at: string;
  /** Avisos da importação (o que não foi convertido): convém rever antes de ativar. */
  avisos: number;
}

export type TemplatePatch = Partial<Pick<TemplateAdmin, 'nome' | 'categoria' | 'ativo' | 'ordem'>>;

/** Secção de um template do catálogo, para inserir noutro convite. */
export interface SeccaoTemplate {
  ref: string;
  template_id: number;
  template_nome: string;
  tipo: string;
  root_id: string;
  nodes: Record<string, Node>;
  theme: Theme;
  custom_fonts: NonNullable<InviteDoc['customFonts']>;
}

export interface SeccoesPagina {
  tipos: { key: string; label: string; total: number }[];
  total: number;
  items: SeccaoTemplate[];
}

/** Secção guardada pela pessoa para usar noutros convites. */
export interface SeccaoGuardada {
  id: number;
  nome: string;
  root_id: string;
  nodes: Record<string, Node>;
  custom_fonts: NonNullable<InviteDoc['customFonts']>;
  created_at: string;
}

export const TEMPLATE_CATEGORIES = ['Casamento', 'Noivado', 'Chá', 'Aniversário', 'Batizado', 'Graduação', 'Corporativo', 'Outro'];

export interface Versao { id: number; numero: number; nome: string | null; tipo: 'automatica' | 'nomeada' | 'publicacao'; created_at: string; publicada?: boolean }

export interface AssetDTO { id: number; tipo: string; categoria: string | null; nome: string; url: string | null; svg: string | null; largura: number | null; altura: number | null; cores_editaveis: boolean; tags: string[] }

export const conviteApi = {
  doEvento: (eventoId: number | string) =>
    api.get<{ convite: ConviteDTO | null; evento: EventoContexto; eu?: Eu }>(`/evento/${eventoId}`).then((r) => r.data),
  criar: (eventoId: number | string, body: { template_id?: number; documento?: InviteDoc }) =>
    api.post<{ convite: ConviteDTO; evento: EventoContexto; eu?: Eu }>(`/evento/${eventoId}`, body).then((r) => r.data),
  guardar: (id: number, documento: InviteDoc, revisao: number) =>
    api.put<{ revisao: number; updated_at: string }>(`/${id}/documento`, { documento, revisao }).then((r) => r.data),
  ativarEditor: (eventoId: number | string, ativo: boolean) =>
    api.put<{ editor_ativo: boolean }>(`/evento/${eventoId}/editor`, { ativo }).then((r) => r.data),
  publicar: (id: number) =>
    api.post<{ url_publica: string; links_atualizados: number }>(`/${id}/publicar`, {}).then((r) => r.data),
  versoes: (id: number) => api.get<Versao[]>(`/${id}/versoes`).then((r) => r.data),
  versao: (id: number, versaoId: number) => api.get<Versao & { documento: InviteDoc }>(`/${id}/versoes/${versaoId}`).then((r) => r.data),
  criarVersao: (id: number, nome: string) => api.post<Versao>(`/${id}/versoes`, { nome }).then((r) => r.data),

  /** Com `evento`: só os modelos do pacote desse evento. */
  templates: (params: { categoria?: string; q?: string; evento?: number | string } = {}) => api.get<TemplateResumo[]>('/templates', { params }).then((r) => r.data),
  template: (id: number) => api.get<TemplateResumo & { documento: InviteDoc }>(`/templates/${id}`).then((r) => r.data),
  guardarTemplate: (body: { id?: number; nome: string; categoria?: string; tags?: string[]; documento: InviteDoc; thumbnail_url?: string }) =>
    api.post<{ id: number; slug: string; nome: string }>('/templates', body).then((r) => r.data),

  // gestão do catálogo (admin): inclui os templates em revisão
  templatesAdmin: () => api.get<TemplateAdmin[]>('/admin/templates').then((r) => r.data),
  templateAdmin: (id: number) =>
    api.get<TemplateAdmin & { documento: InviteDoc; colaboracao?: string; eu?: Eu }>(`/admin/templates/${id}`).then((r) => r.data),
  atualizarTemplate: (id: number, patch: TemplatePatch) =>
    api.patch<TemplateAdmin>(`/admin/templates/${id}`, patch).then((r) => r.data),
  miniaturaTemplate: (id: number, imagem: Blob) => {
    const form = new FormData();
    form.append('ficheiro', imagem, `miniatura-${id}.jpg`);
    return api.post<{ thumbnail_url: string }>(`/admin/templates/${id}/miniatura`, form).then((r) => r.data);
  },
  atualizarTemplates: (ids: number[], patch: Omit<TemplatePatch, 'nome'>) =>
    api.patch<{ atualizados: number }>('/admin/templates', { ids, ...patch }).then((r) => r.data),

  // importação de um convite de in.limintso.com, para rascunho de template (admin)
  importarPagina: (link: string) => api.post<PaginaElementor>('/admin/importar/pagina', { link }).then((r) => r.data),
  importarFicheiros: (urls: string[]) => api.post<Copias>('/admin/importar/ficheiros', { urls }).then((r) => r.data),
  importarTemplate: (body: { nome: string; categoria: string; tags: string[]; documento: InviteDoc; pacote_id: number; wp_id: number; avisos: string[] }) =>
    api.post<{ id: number; nome: string; problemas: string[] }>('/admin/importar/template', body).then((r) => r.data),
  descartarImportado: (id: number) => api.delete<{ id: number }>(`/admin/importar/template/${id}`).then((r) => r.data),
  pacotes: () => axios.get<{ id: number; nome: string }[]>(`${import.meta.env.VITE_APP_BACKEND_URL}/api/pacotes`, { withCredentials: true }).then((r) => r.data),

  seccoes: (params: { tipo?: string; offset?: number; limit?: number } = {}) =>
    api.get<SeccoesPagina>('/seccoes', { params }).then((r) => r.data),
  seccoesGuardadas: () => api.get<SeccaoGuardada[]>('/seccoes-guardadas').then((r) => r.data),
  guardarSeccao: (body: { nome: string; root_id: string; nodes: Record<string, Node>; custom_fonts: NonNullable<InviteDoc['customFonts']> }) =>
    api.post<SeccaoGuardada>('/seccoes-guardadas', body).then((r) => r.data),
  renomearSeccao: (id: number, nome: string) => api.patch<{ id: number; nome: string }>(`/seccoes-guardadas/${id}`, { nome }).then((r) => r.data),
  apagarSeccao: (id: number) => api.delete<{ id: number }>(`/seccoes-guardadas/${id}`).then((r) => r.data),
  assets: (params: { tipo?: string; categoria?: string; q?: string } = {}) => api.get<AssetDTO[]>('/assets', { params }).then((r) => r.data),

  upload: async (file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData();
    form.append('ficheiro', file);
    const r = await api.post<{ url: string }>('/uploads', form, {
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    });
    return r.data.url;
  },

  publico: (slug: string) => api.get<{ documento: InviteDoc; evento: EventoContexto; publicado_em: string }>(`/publico/${slug}`).then((r) => r.data),
  convidado: (token: string) =>
    api.get<{ nome: string; validade: number | null; status: 'Pendente' | 'Confirmado' | 'Rejeitado'; numero_confirmado: number | null; mesa: string | null }>(`/publico/convidado/${encodeURIComponent(token)}`).then((r) => r.data),
  responder: (token: string, confirmacao: boolean, numero_pessoas: number) =>
    api.post<{ status: 'Confirmado' | 'Rejeitado'; numero_confirmado: number | null }>('/publico/presenca', { token, confirmacao, numero_pessoas }).then((r) => r.data),
};

export function apiError(e: unknown): string {
  if (axios.isAxiosError(e)) return (e.response?.data as { error?: string } | undefined)?.error ?? (e.response ? `Erro ${e.response.status}` : 'Sem ligação ao servidor');
  return e instanceof Error ? e.message : 'Erro inesperado';
}
