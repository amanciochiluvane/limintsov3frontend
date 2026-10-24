// Dados de exemplo para mostrar templates do catálogo (editor de templates, pré-visualização
// e miniaturas): um evento fictício para as variáveis aparecerem com valores realistas.
import type { InviteContext } from './variables';

const inDays = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

export const SAMPLE_CONTEXT: InviteContext = {
  evento: {
    tipo: 'Casamento',
    data: inDays(90),
    hora: '15:00',
    local: 'Quinta das Flores, Maputo',
    organizacao: 'Família Silva',
    galeria: [],
    protagonistas: ['Maria', 'João'],
  },
  convidado: { nome: 'Ana e Carlos', validade: 2 },
};
