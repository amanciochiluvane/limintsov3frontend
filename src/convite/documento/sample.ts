// Dados de exemplo para mostrar templates do catálogo (editor de templates, pré-visualização
// e miniaturas): um evento fictício para as variáveis e os blocos do painel (programa,
// presentes) aparecerem com valores realistas, adequados ao tipo de evento do template.
import type { Declaracao, InviteContext, ProgramaItem } from './variables';

const inDays = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const DIA = inDays(90);

const momento = (hora: string, nome: string, local: string | null = null, coordenadas: [number, number] | null = null): ProgramaItem =>
  ({ momento: nome, data: DIA, hora, local, coordenadas });

// Maputo (para o botão "Ver no mapa" dos exemplos)
const MAPUTO: [number, number] = [-25.9655, 32.5832];

const PROGRAMAS: Record<string, ProgramaItem[]> = {
  Casamento: [
    momento('14:00', 'Cerimónia religiosa', 'Igreja de Santo António da Polana', MAPUTO),
    momento('16:30', 'Sessão de fotografias', 'Jardins da quinta'),
    momento('18:00', 'Copo d’água', 'Quinta das Flores', MAPUTO),
    momento('20:00', 'Jantar & primeira dança', 'Salão principal'),
    momento('22:00', 'Festa', 'Até o sol nascer'),
  ],
  Noivado: [
    momento('18:00', 'Recepção', 'Cocktail de boas-vindas'),
    momento('19:00', 'Pedido oficial', 'Com as famílias'),
    momento('20:00', 'Jantar', 'Mesa partilhada'),
    momento('21:30', 'Brinde & música'),
  ],
  Aniversário: [
    momento('19:00', 'Chegada dos convidados', 'Welcome drink'),
    momento('20:00', 'Jantar'),
    momento('21:30', 'Parabéns & bolo'),
    momento('22:00', 'Pista de dança'),
  ],
  Batizado: [
    momento('10:00', 'Celebração do batismo', 'Paróquia de São José', MAPUTO),
    momento('12:30', 'Almoço de família', 'Restaurante Jardim'),
    momento('15:00', 'Bolo & lembranças'),
  ],
  Graduação: [
    momento('09:00', 'Cerimónia de graduação', 'Aula magna da universidade', MAPUTO),
    momento('13:00', 'Almoço de celebração'),
    momento('19:00', 'Festa', 'Música, brindes e fotos'),
  ],
  Corporativo: [
    momento('08:30', 'Acreditação & pequeno-almoço'),
    momento('09:30', 'Sessão de abertura', 'Conselho de Administração'),
    momento('11:00', 'Painel: o futuro dos serviços digitais'),
    momento('13:00', 'Almoço de networking'),
    momento('15:00', 'Apresentação de resultados'),
    momento('19:30', 'Jantar de gala', 'Salão nobre', MAPUTO),
  ],
};

const PROTAGONISTAS: Record<string, string[]> = { Casamento: ['Maria', 'João'], Noivado: ['Maria', 'João'] };

const DECLARACOES: Record<string, Declaracao[]> = {
  Casamento: [
    { nome: 'Maria', papel: 'Noiva', texto: 'Encontrei em ti a calma dos dias bons e a coragem para os outros. Quero passar o resto da vida a rir das tuas piadas e a construir contigo a nossa casa.' },
    { nome: 'João', papel: 'Noivo', texto: 'Desde a primeira conversa soube que contigo tudo fazia sentido. Obrigado por me escolheres todos os dias. Mal posso esperar para dizer “sim” diante de quem mais amamos.' },
  ],
  Noivado: [
    { nome: 'Maria', papel: 'Noiva', texto: 'Disse “sim” sem pensar duas vezes, porque já tinha a certeza há muito tempo. Que bom celebrar esta promessa convosco.' },
    { nome: 'João', papel: 'Noivo', texto: 'Foram precisos alguns jantares e muita coragem para fazer a pergunta. Obrigado por estarem connosco neste começo.' },
  ],
  Aniversário: [
    { nome: 'Maria', papel: 'Aniversariante', texto: 'Cada ano trouxe pessoas incríveis à minha vida — e muitas delas estão a ler este convite. Quero celebrar esta nova década convosco, com o coração cheio de gratidão.' },
  ],
  Batizado: [
    { nome: 'Os pais', papel: 'Pais', texto: 'Desde que chegaste, a nossa casa ficou mais cheia de luz. Hoje apresentamos-te a Deus e à nossa comunidade, com a certeza de que vais crescer rodeado de amor.' },
  ],
  Graduação: [
    { nome: 'Maria', papel: 'Graduada', texto: 'Este diploma tem o nome de muitas pessoas: da família que acreditou, dos amigos das noites longas e dos professores que me desafiaram. Obrigada — esta vitória também é vossa.' },
  ],
  Corporativo: [],
};

/** Evento fictício para um template da categoria dada (por omissão, um casamento). */
export function sampleContext(categoria?: string | null): InviteContext {
  const cat = categoria && PROGRAMAS[categoria] ? categoria : 'Casamento';
  const nomes = PROTAGONISTAS[cat] ?? ['Maria'];
  return {
    evento: {
      tipo: cat,
      data: DIA,
      hora: PROGRAMAS[cat][0].hora,
      local: 'Quinta das Flores, Maputo',
      organizacao: cat === 'Corporativo' ? 'Grupo Horizonte' : 'Família Silva',
      galeria: [],
      protagonistas: nomes,
      programa: PROGRAMAS[cat],
      contas: [{ banco: 'BCI', titular: nomes.join(' & '), nib: '0008 0000 1234 5678 9012 3', conta: '1234567890' }],
      carteiras: [
        { numero: '84 123 4567', titular: nomes[0], operadora: 'M-Pesa' },
        { numero: '86 123 4567', titular: nomes[nomes.length - 1], operadora: 'e-Mola' },
      ],
      declaracoes: DECLARACOES[cat],
      presentes: [
        { artigo: 'Conjunto de panelas', loja: 'Casa & Ideias', contacto: '84 000 1111', localizacao: 'Av. Julius Nyerere, Maputo' },
        { artigo: 'Máquina de café', loja: 'Lar Bonito', contacto: null, localizacao: 'Online' },
      ],
    },
    convidado: { nome: 'Ana e Carlos', validade: 2 },
  };
}

export const SAMPLE_CONTEXT: InviteContext = sampleContext('Casamento');
