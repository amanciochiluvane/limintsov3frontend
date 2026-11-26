// Esquema do documento de convite (o "nosso JSON").
//
// Estrutura plana, como no Figma: todos os nós vivem em `nodes` (id → nó) e cada nó
// conhece o pai e, se for um contentor, a ordem dos filhos. As secções de topo estão
// em `root`, de cima para baixo. A estrutura plana facilita mover nós entre contentores,
// a colaboração (cada nó é um Y.Map) e o desfazer.
//
// Responsivo: cada estilo e cada posição livre tem um valor para computador e, opcionalmente,
// sobreposições para tablet e telemóvel. O tablet herda do computador e o telemóvel do
// tablet (o mesmo modelo do Elementor), por isso só se guarda o que muda.
import { z } from 'zod';

export const SCHEMA_VERSION = 1;

export const BREAKPOINTS = ['desktop', 'tablet', 'mobile'] as const;
export type Breakpoint = (typeof BREAKPOINTS)[number];

/** Largura máxima (px) de cada breakpoint e largura usada na tela do editor. */
export const BREAKPOINT_MAX: Record<Breakpoint, number> = { desktop: Infinity, tablet: 1024, mobile: 767 };
export const BREAKPOINT_CANVAS: Record<Breakpoint, number> = { desktop: 1280, tablet: 820, mobile: 390 };

// ─── Valores base ─────────────────────────────────────────────────────────────

/** Cor: hex/rgb(a) ou referência a uma cor do tema ("$primary"). */
export const Color = z.string();

/** Comprimento CSS restrito: número (px) ou texto com unidade ("100%", "auto", "60vh"). */
export const Length = z.union([z.number(), z.string().regex(/^(auto|-?\d+(\.\d+)?(px|%|vh|vw|em|rem)|fit-content|max-content)$/)]);
export type Length = z.infer<typeof Length>;

export const Spacing = z.tuple([z.number(), z.number(), z.number(), z.number()]); // cima, direita, baixo, esquerda
export type Spacing = z.infer<typeof Spacing>;

export const GradientStop = z.object({ color: Color, at: z.number().min(0).max(100) });

export const Fill = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('color'), color: Color }),
  z.object({
    kind: z.literal('gradient'),
    type: z.enum(['linear', 'radial']),
    angle: z.number(),
    stops: z.array(GradientStop).min(2),
  }),
  z.object({
    kind: z.literal('image'),
    src: z.string(),
    /** cover, contain, auto ou à medida (ex.: "237px auto"). */
    size: z.string().default('cover'),
    position: z.string().default('center center'),
    repeat: z.boolean().default(false),
    fixed: z.boolean().optional(),
    overlay: Color.optional(),
    /** Cor por baixo da imagem (imagens com transparência). */
    backColor: Color.optional(),
    /** Degradê por cima da imagem (ex.: escurecer o fundo da foto para o texto se ler). */
    overlayGradient: z.object({ angle: z.number(), stops: z.array(GradientStop).min(2) }).optional(),
  }),
]);
export type Fill = z.infer<typeof Fill>;

export const Border = z.object({
  width: z.number().min(0),
  style: z.enum(['solid', 'dashed', 'dotted', 'double']),
  color: Color,
  /** Larguras por lado (cima, direita, baixo, esquerda), quando não são todas iguais. */
  sides: Spacing.optional(),
});
export const Shadow = z.object({ x: z.number(), y: z.number(), blur: z.number().min(0), spread: z.number(), color: Color });

// ─── Estilo (responsivo) ──────────────────────────────────────────────────────

export const Style = z
  .object({
    // caixa
    width: Length,
    maxWidth: Length,
    height: Length,
    minHeight: Length,
    padding: Spacing,
    margin: Spacing,
    // layout dos filhos (secções e contentores)
    direction: z.enum(['row', 'column', 'row-reverse', 'column-reverse']),
    justify: z.enum(['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly']),
    align: z.enum(['start', 'center', 'end', 'stretch', 'baseline']),
    alignSelf: z.enum(['auto', 'start', 'center', 'end', 'stretch']),
    gap: z.number().min(0),
    wrap: z.boolean(),
    /** Grelha: número de colunas iguais (sem valor = fila ou coluna flexível). */
    columns: z.number().int().min(1).max(12),
    grow: z.number().min(0),
    /** Camada: quem fica por cima quando os elementos se sobrepõem (margens negativas). */
    zIndex: z.number().int(),
    /** Ordem entre os irmãos neste aparelho (ex.: a foto primeiro no telemóvel); 0 = a das camadas. */
    order: z.number().int(),
    // aparência
    background: Fill,
    color: Color,
    opacity: z.number().min(0).max(1),
    radius: z.union([z.number(), Spacing]),
    border: Border,
    shadow: Shadow,
    blur: z.number().min(0),
    blendMode: z.enum(['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'soft-light']),
    overflow: z.enum(['visible', 'hidden']),
    // tipografia
    fontFamily: z.string(), // nome da fonte ou "$heading" / "$body" / "$script"
    fontSize: z.number().min(1),
    fontWeight: z.number().min(100).max(900),
    fontStyle: z.enum(['normal', 'italic']),
    lineHeight: z.number().min(0.1), // o Elementor permite linhas sobrepostas (0.1–0.5)
    letterSpacing: z.number(),
    wordSpacing: z.number(), // px a mais entre palavras
    textAlign: z.enum(['left', 'center', 'right', 'justify']),
    textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']),
    textDecoration: z.enum(['none', 'underline', 'line-through']),
    textShadow: Shadow,
    /** Espaço depois de cada parágrafo, em em (o "espaçamento de parágrafos" do Elementor). */
    paragraphSpacing: z.number().min(0).max(10),
    // imagem
    objectFit: z.enum(['cover', 'contain', 'fill']),
    objectPosition: z.string(),
    aspectRatio: z.string().regex(/^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$|^auto$/),
    // visibilidade neste breakpoint (o Elementor chama-lhe "ocultar no telemóvel")
    hidden: z.boolean(),
  })
  .partial();
export type Style = z.infer<typeof Style>;

export const ResponsiveStyle = z.object({
  desktop: Style,
  tablet: Style.optional(),
  mobile: Style.optional(),
});
export type ResponsiveStyle = z.infer<typeof ResponsiveStyle>;

// ─── Posição livre (decorações, flores, anéis...) ─────────────────────────────

/**
 * Um nó "livre" fica fora do fluxo, posicionado dentro da secção.
 * x é medido a partir da âncora horizontal: assim uma flor no canto direito
 * continua no canto direito quando a secção encolhe.
 */
export const Frame = z.object({
  anchorX: z.enum(['left', 'center', 'right']),
  /** 'bottom': y é medido a partir do fundo da secção (flores nos cantos de baixo). */
  anchorY: z.enum(['top', 'bottom']).optional(),
  x: z.number(),
  y: z.number(),
  w: z.number().min(1),
  h: z.number().min(1),
  /** Ocupa a largura toda da secção (x e w ficam só como referência). */
  stretch: z.boolean().optional(),
  /** Altura pelo conteúdo (contentores); h fica só como referência. */
  autoHeight: z.boolean().optional(),
  rotation: z.number(),
  flipX: z.boolean().optional(),
  flipY: z.boolean().optional(),
  z: z.number().int(), // ordem acima (positivo) ou abaixo (negativo) do conteúdo
});
export type Frame = z.infer<typeof Frame>;

export const ResponsiveFrame = z.object({
  desktop: Frame,
  tablet: Frame.optional(),
  mobile: Frame.optional(),
});
export type ResponsiveFrame = z.infer<typeof ResponsiveFrame>;

// ─── Ações (botões, imagens com ligação) ──────────────────────────────────────

export const Action = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('url'), href: z.string(), newTab: z.boolean().default(true) }),
  z.object({ kind: z.literal('rsvp') }), // abre/rola até à confirmação de presença
  z.object({ kind: z.literal('map') }), // abre o local do evento no mapa
  z.object({ kind: z.literal('calendar') }), // adiciona o evento ao calendário
  z.object({ kind: z.literal('whatsapp'), phone: z.string(), text: z.string().optional() }),
  z.object({ kind: z.literal('scroll'), target: z.string() }), // id de um nó
  z.object({ kind: z.literal('open') }), // fecha o ecrã de abertura (e começa a música)
]);
export type Action = z.infer<typeof Action>;

export const Animation = z.object({
  entrance: z.enum(['none', 'fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom', 'flip', 'slide-up']),
  duration: z.number().min(0).max(5000),
  delay: z.number().min(0).max(10000),
  loop: z.enum(['none', 'float', 'pulse', 'sway', 'spin']).optional(), // movimento contínuo (ex.: pétalas)
});
export type Animation = z.infer<typeof Animation>;

/** Recorte numa margem da secção/contentor (curva, ondas...). */
export const Divider = z.object({
  shape: z.enum(['curve', 'curve-asymmetrical', 'waves', 'tilt', 'triangle', 'zigzag']),
  color: Color,
  height: z.number().min(0).max(600),
  heightTablet: z.number().min(0).max(600).optional(), // alturas próprias por aparelho (0 = sem recorte)
  heightMobile: z.number().min(0).max(600).optional(),
  width: z.number().min(100).max(300).default(100), // % (maior que 100 alarga a forma)
  flip: z.boolean().optional(),
  negative: z.boolean().optional(),
  front: z.boolean().optional(), // por cima do conteúdo
});
export type Divider = z.infer<typeof Divider>;

const dividers = z.object({ top: Divider.optional(), bottom: Divider.optional() }).optional();

// ─── Nós ──────────────────────────────────────────────────────────────────────

const base = {
  id: z.string(),
  parent: z.string().nullable(),
  name: z.string().optional(), // nome nas camadas
  /** Estilo guardado de onde veio a aparência (ver InviteDoc.styles). */
  styleRef: z.string().optional(),
  locked: z.boolean().optional(),
  /** Classes para o CSS adicional da página (ex.: vindas do Elementor). */
  className: z.string().optional(),
  style: ResponsiveStyle,
  /** 'flow' = no fluxo do contentor; 'free' = posicionado livremente na secção (usa frame). */
  position: z.enum(['flow', 'free']),
  frame: ResponsiveFrame.optional(),
  animation: Animation.optional(),
};

const containerBase = { ...base, children: z.array(z.string()) };

export const SectionNode = z.object({
  ...containerBase,
  type: z.literal('section'),
  props: z.object({
    contentWidth: z.enum(['boxed', 'full']), // boxed = conteúdo limitado a page.contentWidth
    anchor: z.string().optional(), // âncora para ligações (#programa)
    /** Ecrã de abertura: fica por cima do convite até o convidado carregar em "Abrir". */
    cover: z.boolean().optional(),
    /** Fixa no ecrã (ex.: barra de navegação em baixo). No editor aparece no seu lugar. */
    pinned: z.enum(['top', 'bottom']).optional(),
    /** Fixa só aparece depois de o convidado descer do primeiro ecrã. */
    pinnedReveal: z.boolean().optional(),
    dividers,
  }),
});

/**
 * Acordeão: o contentor mostra cada filho como um item com título, que abre e fecha no convite.
 * No editor os itens aparecem todos abertos, para se poder editar o conteúdo.
 */
export const Accordion = z.object({
  /** Título de cada item (pela ordem dos filhos). */
  titles: z.array(z.string()),
  /** Itens abertos quando o convite abre. */
  open: z.enum(['none', 'first', 'all']).default('none'),
  icon: z.enum(['chevron', 'plus']).default('chevron'),
  /** Ícone antes do título (SVG), em vez da seta à direita. */
  leadIcon: z.string().optional(),
  /** O ícone fica depois do título. */
  leadIconEnd: z.boolean().optional(),
  centered: z.boolean().optional(),
  /** Fundo dos títulos: cor ou degradê. */
  headerFill: Fill.optional(),
  headerColor: Color.optional(),
  borderColor: Color.optional(),
  radius: z.number().min(0).max(60).optional(),
});
export type Accordion = z.infer<typeof Accordion>;

export const ContainerNode = z.object({
  ...containerBase,
  type: z.literal('container'),
  props: z.object({ action: Action.optional(), dividers, accordion: Accordion.optional() }),
});

/**
 * Texto rico guardado como HTML restrito (p, br, strong, em, u, s, span[style], a[href]).
 * Pode conter variáveis {{convidado.nome}}, {{evento.data}}, ... — ver variables.ts.
 */
export const TextNode = z.object({
  ...base,
  type: z.literal('text'),
  props: z.object({ html: z.string(), tag: z.enum(['p', 'h1', 'h2', 'h3', 'h4', 'div']).default('p') }),
});

export const ImageNode = z.object({
  ...base,
  type: z.literal('image'),
  props: z.object({
    src: z.string(),
    alt: z.string().default(''),
    mask: z.enum(['none', 'circle', 'rounded', 'arch', 'heart', 'oval']).default('none'),
    action: Action.optional(),
  }),
});

/** Elemento decorativo da biblioteca (flores, anéis, molduras). SVG pode ter cores editáveis. */
export const DecorationNode = z.object({
  ...base,
  type: z.literal('decoration'),
  props: z.object({
    assetId: z.number().int().optional(),
    src: z.string().optional(), // imagem raster ou SVG por URL
    svg: z.string().optional(), // SVG inline (cores editáveis)
    colors: z.record(z.string(), Color).optional(), // cor original → nova cor
  }),
});

export const ShapeNode = z.object({
  ...base,
  type: z.literal('shape'),
  props: z.object({ shape: z.enum(['rect', 'ellipse', 'line', 'arch']) }),
});

export const ButtonNode = z.object({
  ...base,
  type: z.literal('button'),
  props: z.object({ label: z.string(), action: Action, icon: z.string().optional() }), // icon: SVG antes do texto
});

export const DividerNode = z.object({
  ...base,
  type: z.literal('divider'),
  props: z.object({
    variant: z.enum(['line', 'double', 'dots', 'ornament', 'icon']),
    ornament: z.string().optional(),
    /** 'icon': linha, ícone (SVG) e linha. */
    icon: z.string().optional(),
    iconSize: z.number().min(6).max(200).optional(),
    /** Espessura da linha em px (por omissão 1). */
    thickness: z.number().min(0.5).max(20).optional(),
  }),
});

export const SpacerNode = z.object({ ...base, type: z.literal('spacer'), props: z.object({}) });

export const CountdownNode = z.object({
  ...base,
  type: z.literal('countdown'),
  props: z.object({
    target: z.string(), // "evento" (data/hora do evento) ou data ISO
    show: z.object({ days: z.boolean(), hours: z.boolean(), minutes: z.boolean(), seconds: z.boolean() }),
    labels: z.object({ days: z.string(), hours: z.string(), minutes: z.string(), seconds: z.string() }),
    variant: z.enum(['boxes', 'minimal', 'circles']),
    finishedText: z.string().default(''),
  }),
});

export const MapNode = z.object({
  ...base,
  type: z.literal('map'),
  props: z.object({ source: z.enum(['evento', 'custom']), query: z.string().optional(), zoom: z.number().min(1).max(20).default(15) }),
});

/**
 * Aparência de uma parte de um bloco (título, botão, campo, cartão...). Igual em todos os
 * aparelhos: estes blocos já se adaptam sozinhos à largura.
 */
export const PartStyle = z.object({
  fontFamily: z.string(),
  fontSize: z.number().min(1).max(200),
  fontWeight: z.number().min(100).max(900),
  fontStyle: z.enum(['normal', 'italic']),
  letterSpacing: z.number(),
  textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']),
  textAlign: z.enum(['left', 'center', 'right']),
  color: Color,
  background: Color,
  borderColor: Color,
  borderWidth: z.number().min(0).max(20),
  radius: z.number().min(0).max(200),
  paddingY: z.number().min(0).max(200),
  paddingX: z.number().min(0).max(200),
  /** Sem sombra (os cartões têm uma por omissão). */
  noShadow: z.boolean(),
}).partial();
export type PartStyle = z.infer<typeof PartStyle>;

const parts = <K extends string>(keys: readonly [K, ...K[]]) =>
  z.object(Object.fromEntries(keys.map((k) => [k, PartStyle.optional()])) as Record<K, z.ZodOptional<typeof PartStyle>>).optional();

const texts = <K extends string>(keys: readonly [K, ...K[]]) =>
  z.object(Object.fromEntries(keys.map((k) => [k, z.string().optional()])) as Record<K, z.ZodOptional<z.ZodString>>).optional();

export const RSVP_PARTS = ['card', 'title', 'subtitle', 'people', 'button', 'buttonSecondary', 'done'] as const;
export const RSVP_TEXTS = ['subtitle', 'noGuest', 'people', 'confirm', 'decline', 'confirmed', 'confirmedMany', 'declined', 'changeToNo', 'changeToYes', 'error'] as const;
export const GUESTBOOK_PARTS = ['open', 'title', 'label', 'field', 'button', 'toggle', 'message', 'messageText', 'messageAuthor'] as const;
export const GUESTBOOK_TEXTS = ['messagePlaceholder', 'sending', 'sent', 'error'] as const;

export const RsvpNode = z.object({
  ...base,
  type: z.literal('rsvp'),
  props: z.object({
    variant: z.enum(['card', 'inline']),
    title: z.string(),
    accentColor: Color.optional(),
    /** Textos fixos mudados (os que faltam ficam os de origem). */
    texts: texts(RSVP_TEXTS),
    parts: parts(RSVP_PARTS),
  }),
});

export const VideoNode = z.object({
  ...base,
  type: z.literal('video'),
  props: z.object({ url: z.string(), autoplay: z.boolean(), muted: z.boolean(), loop: z.boolean(), controls: z.boolean() }),
});

/** O mês do evento, com o dia marcado. */
export const CalendarNode = z.object({
  ...base,
  type: z.literal('calendar'),
  props: z.object({ accentColor: Color.optional(), accentText: Color.optional() }),
});

export const GalleryNode = z.object({
  ...base,
  type: z.literal('gallery'),
  props: z.object({
    source: z.enum(['evento', 'custom']), // fotos da galeria do evento ou escolhidas aqui
    images: z.array(z.object({ src: z.string(), alt: z.string().default('') })),
    layout: z.enum(['grid', 'masonry', 'carousel']),
    columns: z.number().int().min(1).max(6),
    /** Falso: a galeria do evento vazia não esconde a secção toda (ela tem mais conteúdo). */
    hideSectionWhenEmpty: z.boolean().optional(),
  }),
});

export const IconNode = z.object({
  ...base,
  type: z.literal('icon'),
  props: z.object({ svg: z.string(), action: Action.optional() }),
});

/** Animação Lottie (ficheiro .json do LottieFiles ou dos convites importados). */
export const LottieNode = z.object({
  ...base,
  type: z.literal('lottie'),
  props: z.object({ src: z.string(), loop: z.boolean().default(true), speed: z.number().min(0.1).max(5).default(1) }),
});

/** Felicitações: os convidados deixam mensagens e veem as dos outros (API /api/felicitacoes). */
/** Programa do evento, com os momentos que o cliente preenche no painel. */
export const ProgramNode = z.object({
  ...base,
  type: z.literal('program'),
  props: z.object({
    /** stacked: cada momento centrado, uns por baixo dos outros (nome, hora, local, botão do mapa). */
    variant: z.enum(['timeline', 'cards', 'stacked']),
    showLocal: z.boolean().default(true),
    showMap: z.boolean().default(true),
    accentColor: Color.optional(),
    /** stacked: ícone (SVG) do divisor depois de cada momento. */
    separatorIcon: z.string().optional(),
    /** stacked: texto do botão do mapa (por omissão "Mapa"). */
    mapLabel: z.string().optional(),
    /** Hora como "11H00" em vez de "11:00". */
    timeFormat: z.enum(['colon', 'h']).optional(),
    /** stacked: o que cada momento mostra, por esta ordem (cada modelo tem a sua). */
    order: z.array(z.enum(['icone', 'cabecalho', 'data', 'momento', 'hora', 'traco', 'local', 'mapa', 'separador'])).optional(),
    /** stacked: ícone de cada tipo de momento; o primeiro cujo texto aparece no nome do momento (vazio = qualquer). */
    icons: z.array(z.object({ match: z.string(), svg: z.string() })).optional(),
    /** stacked: ícone fixo do divisor "cabecalho", quando não depende do momento. */
    headerIcon: z.string().optional(),
    /** Sem momentos no painel, a secção não aparece no convite publicado. */
    hideSectionWhenEmpty: z.boolean().default(true),
  }),
});

/** Contas bancárias, carteiras móveis e lista de presentes, do painel. */
export const GiftsNode = z.object({
  ...base,
  type: z.literal('gifts'),
  props: z.object({
    show: z.object({ contas: z.boolean(), carteiras: z.boolean(), presentes: z.boolean() }),
    accentColor: Color.optional(),
    hideSectionWhenEmpty: z.boolean().default(true),
    /** popup: um botão que abre os dados numa janela (como "Em monetário"); inline: os cartões no sítio. */
    display: z.enum(['inline', 'popup']).optional(),
    label: z.string().optional(),
    labelIcon: z.string().optional(),
    popupTitle: z.string().optional(),
    popupText: z.string().optional(),
    /** classic: cada dado numa linha ("NIB: 000..."), com o logótipo do banco. */
    layout: z.enum(['cards', 'classic']).optional(),
    /** Logótipos: o primeiro cujo texto aparece no nome do banco ou da carteira. */
    logos: z.array(z.object({ match: z.string(), src: z.string() })).optional(),
  }),
});

/** Declarações dos protagonistas (noivos, aniversariante...), escritas no painel. */
export const StatementsNode = z.object({
  ...base,
  type: z.literal('statements'),
  props: z.object({
    /** classic: aspas grandes, texto direito na fonte do bloco e nome a negrito. */
    variant: z.enum(['quote', 'cards', 'classic']),
    showNames: z.boolean().default(true),
    /** Só a declaração n.º (1, 2, ...); sem valor mostra todas. Permite pôr uma foto entre elas. */
    only: z.number().int().min(1).max(10).optional(),
    accentColor: Color.optional(),
    hideSectionWhenEmpty: z.boolean().default(true),
  }),
});

export const GuestbookNode = z.object({
  ...base,
  type: z.literal('guestbook'),
  props: z.object({
    title: z.string(),
    buttonLabel: z.string().default('Enviar felicitação'),
    showMessages: z.boolean().default(true),
    accentColor: Color.optional(),
    /** Só o formulário, só as mensagens ou os dois (por omissão). */
    mode: z.enum(['both', 'form', 'messages']).optional(),
    /** Rótulos por cima dos campos, em vez de só o texto dentro deles. */
    nameLabel: z.string().optional(),
    messageLabel: z.string().optional(),
    namePlaceholder: z.string().optional(),
    /** As mensagens ficam escondidas atrás de um botão com este texto. */
    messagesToggle: z.string().optional(),
    messagesToggleIcon: z.string().optional(),
    /** popup: um botão abre o formulário e as mensagens numa janela. */
    display: z.enum(['inline', 'popup']).optional(),
    label: z.string().optional(),
    labelIcon: z.string().optional(),
    texts: texts(GUESTBOOK_TEXTS),
    parts: parts(GUESTBOOK_PARTS),
  }),
});

export const Node = z.discriminatedUnion('type', [
  SectionNode,
  ContainerNode,
  TextNode,
  ImageNode,
  DecorationNode,
  ShapeNode,
  ButtonNode,
  DividerNode,
  SpacerNode,
  CountdownNode,
  MapNode,
  RsvpNode,
  VideoNode,
  CalendarNode,
  GalleryNode,
  IconNode,
  LottieNode,
  GuestbookNode,
  ProgramNode,
  GiftsNode,
  StatementsNode,
]);
export type Node = z.infer<typeof Node>;
export type NodeType = Node['type'];
export type NodeOf<T extends NodeType> = Extract<Node, { type: T }>;
export type ContainerLike = NodeOf<'section'> | NodeOf<'container'>;

export const CONTAINER_TYPES = ['section', 'container'] as const;
export const isContainer = (n: Node): n is ContainerLike => n.type === 'section' || n.type === 'container';

// ─── Documento ────────────────────────────────────────────────────────────────

export const Theme = z.object({
  colors: z.object({
    primary: Color,
    secondary: Color,
    accent: Color,
    text: Color,
    muted: Color,
    background: Color,
  }),
  fonts: z.object({ heading: z.string(), body: z.string(), script: z.string() }),
});
export type Theme = z.infer<typeof Theme>;

/**
 * Abertura animada que aparece antes do convite publicado: um envelope fechado com lacre e
 * o nome do convidado; ao tocar, o envelope abre, o cartão sobe e o convite aparece.
 * Os textos aceitam variáveis ({{convidado.nome}}, {{protagonistas.iniciais}}, ...).
 */
export const Opening = z.object({
  kind: z.literal('envelope'),
  color: Color, // papel do envelope
  liner: Color, // forro (interior da aba)
  seal: Color, // lacre
  sealText: z.string(), // gravado no lacre (ex.: iniciais)
  label: z.string(), // por baixo do envelope (ex.: "Para {{convidado.nome}}")
  textColor: Color,
  background: Fill, // fundo atrás do envelope
});
export type Opening = z.infer<typeof Opening>;

/**
 * Estilo guardado ("Título", "Botão principal"...): a aparência é copiada para cada elemento
 * que o usa (styleRef) e "Atualizar estilo" volta a copiá-la para todos. O convite publicado
 * não precisa de o resolver: cada elemento já tem o estilo nele.
 */
export const SavedStyle = z.object({
  id: z.string(),
  name: z.string(),
  /** Tipo de elemento de onde foi guardado (a lista mostra primeiro os do mesmo tipo). */
  type: z.string(),
  style: ResponsiveStyle,
});
export type SavedStyle = z.infer<typeof SavedStyle>;

export const InviteDoc = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  meta: z.object({ title: z.string(), locale: z.enum(['pt', 'en']) }),
  theme: Theme,
  page: z.object({
    background: Fill,
    contentWidth: z.number().min(320).max(1920), // largura do conteúdo "boxed" no computador
    music: z.object({
      src: z.string(),
      autoplay: z.boolean(),
      /** "evento": a música escolhida no painel do cliente (YouTube → Sanity); senão o endereço em src. */
      source: z.enum(['evento', 'ficheiro']).optional(),
    }).optional(),
    /** Já não se usa (o bloqueio no computador é sempre ativo); fica para os documentos guardados. */
    desktopLock: z.boolean().optional(),
    opening: Opening.optional(),
    /** CSS adicional (efeitos feitos à mão), preso ao convite; ver render/customCss.ts. */
    customCss: z.string().optional(),
  }),
  root: z.array(z.string()),
  nodes: z.record(z.string(), Node),
  /** Fontes que não estão no Google Fonts (ex.: carregadas no WordPress), servidas por URL. */
  customFonts: z.array(z.object({
    family: z.string(),
    src: z.string(),
    weight: z.string().default('400'),
    style: z.enum(['normal', 'italic']).default('normal'),
  })).optional(),
  /** Estilos guardados deste convite. */
  styles: z.array(SavedStyle).optional(),
});
export type InviteDoc = z.infer<typeof InviteDoc>;

/** Valida a coerência estrutural (pais/filhos), que o Zod sozinho não verifica. */
export function validateStructure(doc: InviteDoc): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string, parent: string | null) => {
    const n = doc.nodes[id];
    if (!n) return errors.push(`nó em falta: ${id}`);
    if (seen.has(id)) return errors.push(`nó repetido na árvore: ${id}`);
    seen.add(id);
    if (n.parent !== parent) errors.push(`pai incoerente em ${id}`);
    if (parent === null && n.type !== 'section') errors.push(`nó de topo não é secção: ${id}`);
    if (n.position === 'free' && !n.frame) errors.push(`nó livre sem frame: ${id}`);
    if (isContainer(n)) n.children.forEach((c) => visit(c, id));
  };
  doc.root.forEach((id) => visit(id, null));
  for (const id of Object.keys(doc.nodes)) if (!seen.has(id)) errors.push(`nó órfão: ${id}`);
  return errors;
}
