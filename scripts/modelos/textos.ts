// Textos fictícios dos modelos, por tipo de evento. Usam as variáveis do convite
// ({{protagonistas}}, {{evento.data}}, {{convidado.nome}}...), que mudam para cada cliente.
export type Tipo = 'casamento' | 'noivado' | 'aniversario' | 'batizado' | 'graduacao' | 'corporativo';

export interface Textos {
  capaEyebrow: string;
  capaTitulo: string; // nomes / título principal
  capaSub: string;
  boasVindas: string;
  declaracaoTitulo: string;
  declaracao: string;
  assinatura: string;
  programa: [string, string, string?][]; // hora, momento, detalhe
  presentes: string;
  dressCode: [string, string];
  rsvp: string;
  rodape: string;
}

const DATA = '{{evento.diaNum}} · {{evento.mesNum}} · {{evento.ano}}';

export const TEXTOS: Record<Tipo, Textos> = {
  casamento: {
    capaEyebrow: 'Vamos casar',
    capaTitulo: '{{protagonistas}}',
    capaSub: DATA,
    boasVindas:
      'Com o coração cheio de gratidão, convidamo-lo(a) a celebrar connosco o dia em que dizemos “sim” para sempre. A sua presença é a parte mais bonita deste capítulo.',
    declaracaoTitulo: 'A nossa história',
    declaracao:
      'Conhecemo-nos numa tarde de chuva, entre um café que arrefeceu e uma conversa que não queria acabar. Desde então, cada dia tem sido uma pequena aventura: aprendemos a rir das mesmas coisas, a sonhar com os mesmos lugares e a construir, passo a passo, a casa que hoje queremos partilhar consigo.',
    assinatura: 'Com amor, {{protagonistas}}',
    programa: [
      ['14:00', 'Cerimónia religiosa', 'Igreja de Santo António da Polana'],
      ['16:30', 'Sessão de fotografias', 'Jardins da quinta'],
      ['18:00', 'Copo d’água', 'Recepção dos convidados'],
      ['20:00', 'Jantar & primeira dança', 'Salão principal'],
      ['22:00', 'Festa', 'Até o sol nascer'],
    ],
    presentes:
      'A sua presença é o nosso maior presente. Se, ainda assim, quiser contribuir para o início da nossa vida a dois, deixamos aqui os nossos dados.',
    dressCode: ['Formal elegante', 'Sugerimos tons suaves e terrosos. Por favor, reserve o branco para a noiva.'],
    rsvp: 'Pedimos que confirme a sua presença até 30 dias antes da data, para prepararmos tudo com carinho.',
    rodape: 'Mal podemos esperar para celebrar consigo.',
  },
  noivado: {
    capaEyebrow: 'Ela disse sim',
    capaTitulo: '{{protagonistas}}',
    capaSub: DATA,
    boasVindas:
      'Há promessas que merecem ser celebradas rodeadas de quem mais amamos. Convidamo-lo(a) para o nosso noivado: uma noite simples, cheia de música, abraços e brindes ao que aí vem.',
    declaracaoTitulo: 'Palavras do casal',
    declaracao:
      'Foram precisos muitos jantares, algumas viagens e uma pergunta feita ao pôr do sol para chegarmos aqui. Queremos agradecer a cada um de vós por fazer parte da nossa história — e começar este novo capítulo convosco por perto.',
    assinatura: '{{protagonistas}}',
    programa: [
      ['18:00', 'Recepção', 'Cocktail de boas-vindas'],
      ['19:00', 'Pedido oficial', 'Momento com as famílias'],
      ['20:00', 'Jantar', 'Mesa partilhada'],
      ['21:30', 'Brinde & música', ''],
    ],
    presentes:
      'O vosso carinho é o melhor presente. Para quem quiser ajudar no nosso futuro lar, deixamos as opções abaixo.',
    dressCode: ['Cocktail', 'Cores claras e elegantes — vamos brindar ao ar livre.'],
    rsvp: 'Confirme a sua presença para guardarmos o seu lugar à mesa.',
    rodape: 'Obrigado por fazer parte da nossa história.',
  },
  aniversario: {
    capaEyebrow: 'Vamos celebrar',
    capaTitulo: '{{protagonista1}}',
    capaSub: 'faz 30 anos',
    boasVindas:
      'Trinta voltas ao sol merecem uma festa à altura! Junte-se a nós para uma noite de boa comida, música e gargalhadas — o melhor presente é tê-lo(a) por perto.',
    declaracaoTitulo: 'Uma palavra minha',
    declaracao:
      'Cada ano trouxe pessoas incríveis à minha vida — e muitas delas estão a ler este convite. Quero celebrar esta nova década convosco, com o coração grato por tudo o que vivemos juntos.',
    assinatura: 'Com carinho, {{protagonista1}}',
    programa: [
      ['19:00', 'Chegada dos convidados', 'Welcome drink'],
      ['20:00', 'Jantar', ''],
      ['21:30', 'Parabéns & bolo', ''],
      ['22:00', 'Pista de dança', ''],
    ],
    presentes:
      'Não é necessário trazer nada — mas, se quiser oferecer algo, uma contribuição para a minha próxima viagem será muito bem-vinda.',
    dressCode: ['Glam', 'Preto, dourado e muito brilho.'],
    rsvp: 'Confirme a sua presença até uma semana antes da festa.',
    rodape: 'Venha celebrar comigo!',
  },
  batizado: {
    capaEyebrow: 'O batizado de',
    capaTitulo: '{{protagonista1}}',
    capaSub: DATA,
    boasVindas:
      'Com muita alegria, convidamo-lo(a) a acompanhar o batizado do nosso filho e a celebrar connosco este dia de fé, de família e de muita gratidão.',
    declaracaoTitulo: 'Palavras dos pais',
    declaracao:
      'Desde que chegaste, a nossa casa ficou mais cheia de luz. Hoje apresentamos-te a Deus e à nossa comunidade, com a certeza de que vais crescer rodeado de amor.',
    assinatura: 'Os pais',
    programa: [
      ['10:00', 'Celebração do batismo', 'Paróquia de São José'],
      ['12:30', 'Almoço de família', 'Restaurante Jardim'],
      ['15:00', 'Bolo & lembranças', ''],
    ],
    presentes:
      'A vossa presença é a maior bênção. Para quem quiser contribuir para o futuro do bebé, deixamos os dados abaixo.',
    dressCode: ['Casual elegante', 'Tons claros e confortáveis.'],
    rsvp: 'Confirme a sua presença para prepararmos o almoço.',
    rodape: 'Obrigado por fazer parte deste dia.',
  },
  graduacao: {
    capaEyebrow: 'Finalmente!',
    capaTitulo: '{{protagonista1}}',
    capaSub: 'Licenciatura em Arquitetura · Turma de {{evento.ano}}',
    boasVindas:
      'Depois de muitas noites sem dormir, maquetes e cafés, chegou o dia de atirar o chapéu ao ar! Venha celebrar comigo esta conquista.',
    declaracaoTitulo: 'Mensagem da graduada',
    declaracao:
      'Este diploma tem o nome de muitas pessoas: da família que acreditou, dos amigos que ficaram nas noites longas e dos professores que me desafiaram. Obrigada — esta vitória também é vossa.',
    assinatura: '{{protagonista1}}',
    programa: [
      ['09:00', 'Cerimónia de graduação', 'Aula magna da universidade'],
      ['13:00', 'Almoço de celebração', ''],
      ['19:00', 'Festa', 'Música, brindes e fotos'],
    ],
    presentes:
      'Se quiser deixar uma lembrança, uma contribuição para o meu mestrado será muito especial.',
    dressCode: ['Smart casual', 'Venha confortável e pronto(a) para dançar.'],
    rsvp: 'Confirme a sua presença até 10 dias antes.',
    rodape: 'Obrigada por fazer parte desta conquista.',
  },
  corporativo: {
    capaEyebrow: '{{evento.organizacao}} apresenta',
    capaTitulo: 'Fórum de Inovação 2026',
    capaSub: DATA,
    boasVindas:
      'Temos o prazer de o(a) convidar para um dia de ideias, conversas e parcerias que vão moldar o próximo ano. Contamos com a sua presença.',
    declaracaoTitulo: 'Sobre o evento',
    declaracao:
      'Um encontro entre líderes, parceiros e equipas para partilhar resultados, apresentar novos projetos e celebrar o que construímos juntos. Inclui painéis temáticos, networking e jantar de gala.',
    assinatura: 'A Comissão Organizadora',
    programa: [
      ['08:30', 'Acreditação & pequeno-almoço', ''],
      ['09:30', 'Sessão de abertura', 'Conselho de Administração'],
      ['11:00', 'Painel: o futuro dos serviços digitais', ''],
      ['13:00', 'Almoço de networking', ''],
      ['15:00', 'Apresentação de resultados', ''],
      ['19:30', 'Jantar de gala', ''],
    ],
    presentes: '',
    dressCode: ['Business formal', 'Fato e gravata ou traje executivo.'],
    rsvp: 'Lugares limitados. Confirme a sua participação até 7 dias antes do evento.',
    rodape: 'Para mais informações contacte a organização.',
  },
};
