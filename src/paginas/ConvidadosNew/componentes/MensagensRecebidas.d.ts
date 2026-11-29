// Tipos de MensagensRecebidas.jsx (o painel admin, em TypeScript, usa a mesma caixa de mensagens).
import type { JSX } from 'react';
import type { FonteMensagens } from '../../../services/mensagensFonte';

export default function MensagensRecebidas(props: {
  eventoId: number | string;
  language: 'pt' | 'en';
  fonte?: FonteMensagens;
  /** lista e conversa uma de cada vez (painel estreito) */
  compacto?: boolean;
}): JSX.Element;
