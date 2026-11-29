// Tipos de mensagensFonte.js (o painel admin, em TypeScript, usa a mesma caixa de mensagens).
import type { AxiosInstance } from 'axios';

export interface MensagemRecebida {
  id: number; evento_id: number | null; convidado_id: number | null; from_number: string; type: string;
  content: string | null; media_url: string | null; timestamp: string; nome_convidado: string | null;
}
export interface MensagemLivre {
  id: number; convidado_id: number | null; para_numero: string; conteudo: string;
  estado: 'a_enviar' | 'sent' | 'delivered' | 'read' | 'failed'; enviado_por: 'cliente' | 'equipa'; created_at: string;
}
export interface Conversas {
  enviadas: MensagemLivre[];
  /** número → até quando a janela de 24 h está aberta (null: fechada) */
  janelas: Record<string, string | null>;
  limite: { bloqueado: boolean; renova: string; usadas?: number; limite?: number; restantes?: number };
}
export interface FonteMensagens {
  chave: string;
  recebidas(eventoId: number | string): Promise<MensagemRecebida[]>;
  apagar(eventoId: number | string, ids: number[]): Promise<unknown>;
  livres(eventoId: number | string): Promise<Conversas>;
  enviar(eventoId: number | string, numero: string, texto: string): Promise<MensagemLivre>;
}
export function criarFonte(api: AxiosInstance, chave: string): FonteMensagens;
export const fonteCliente: FonteMensagens;
