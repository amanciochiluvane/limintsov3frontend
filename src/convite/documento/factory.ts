// Criação de nós e documentos com valores por omissão sensatos.
import { nanoid } from 'nanoid';
import type { Frame, InviteDoc, Node, NodeOf, NodeType, Opening, Theme } from './schema';
import { SCHEMA_VERSION } from './schema';

export const newId = () => nanoid(10);

export const DEFAULT_THEME: Theme = {
  colors: {
    primary: '#9c7c4e',
    secondary: '#2f3b2f',
    accent: '#c9a96e',
    text: '#3a3a3a',
    muted: '#8a8580',
    background: '#fbf8f3',
  },
  fonts: { heading: 'Cormorant Garamond', body: 'Montserrat', script: 'Great Vibes' },
};

type Init<T extends NodeType> = Partial<Omit<NodeOf<T>, 'type' | 'props'>> & { props?: Partial<NodeOf<T>['props']> };

const DEFAULT_PROPS: { [T in NodeType]: NodeOf<T>['props'] } = {
  section: { contentWidth: 'boxed' },
  container: {},
  calendar: {},
  text: { html: 'Escreva aqui o seu texto', tag: 'p' },
  image: { src: '', alt: '', mask: 'none' },
  decoration: {},
  shape: { shape: 'rect' },
  button: { label: 'Confirmar presença', action: { kind: 'rsvp' } },
  divider: { variant: 'line' },
  spacer: {},
  countdown: {
    target: 'evento',
    show: { days: true, hours: true, minutes: true, seconds: true },
    labels: { days: 'Dias', hours: 'Horas', minutes: 'Minutos', seconds: 'Segundos' },
    variant: 'boxes',
    finishedText: 'Chegou o grande dia!',
  },
  map: { source: 'evento', zoom: 15 },
  rsvp: { variant: 'card', title: 'Confirme a sua presença' },
  video: { url: '', autoplay: false, muted: true, loop: false, controls: true },
  gallery: { source: 'evento', images: [], layout: 'grid', columns: 3 },
  icon: { svg: '' },
  lottie: { src: '', loop: true, speed: 1 },
  guestbook: { title: 'Deixe a sua felicitação', buttonLabel: 'Enviar felicitação', showMessages: true },
  program: { variant: 'timeline', showLocal: true, showMap: true, hideSectionWhenEmpty: true },
  gifts: { show: { contas: true, carteiras: true, presentes: true }, hideSectionWhenEmpty: true },
  statements: { variant: 'quote', showNames: true, hideSectionWhenEmpty: true },
};

const DEFAULT_STYLE: { [T in NodeType]?: NodeOf<T>['style']['desktop'] } = {
  section: { padding: [80, 24, 80, 24], direction: 'column', align: 'center', gap: 24, minHeight: 200 },
  container: { direction: 'column', align: 'center', gap: 16, padding: [16, 16, 16, 16], width: '100%' },
  text: { fontFamily: '$body', fontSize: 18, lineHeight: 1.6, color: '$text', textAlign: 'center' },
  image: { width: 320, objectFit: 'cover', aspectRatio: '4 / 5', radius: 0 },
  shape: { width: 160, height: 160, background: { kind: 'color', color: '$accent' } },
  button: {
    padding: [14, 32, 14, 32],
    background: { kind: 'color', color: '$primary' },
    color: '#ffffff',
    radius: 999,
    fontFamily: '$body',
    fontSize: 15,
    fontWeight: 600,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  divider: { width: 160, color: '$accent', padding: [8, 0, 8, 0] },
  spacer: { height: 48, width: '100%' },
  countdown: { color: '$primary', fontFamily: '$heading', fontSize: 40, gap: 16 },
  map: { width: '100%', height: 320, radius: 12 },
  rsvp: { width: '100%', maxWidth: 520 },
  video: { width: '100%', aspectRatio: '16 / 9' },
  gallery: { width: '100%', gap: 8 },
  icon: { width: 40, height: 40, color: '$primary' },
  lottie: { width: 120, height: 120 },
  guestbook: { width: '100%', maxWidth: 560 },
  program: { width: '100%', maxWidth: 720, color: '$text' },
  gifts: { width: '100%', maxWidth: 980, color: '$text' },
  statements: { width: '100%', maxWidth: 760, color: '$text', fontFamily: '$heading' },
};

export function defaultFrame(partial: Partial<Frame> = {}): Frame {
  return { anchorX: 'left', x: 24, y: 24, w: 160, h: 160, rotation: 0, z: 1, ...partial };
}

/** Cria um nó do tipo pedido. Não o insere no documento (ver ops.ts). */
export function createNode<T extends NodeType>(type: T, init: Init<T> = {}): NodeOf<T> {
  const { props, style, ...rest } = init as Init<T> & { style?: NodeOf<T>['style'] };
  const node = {
    id: newId(),
    type,
    parent: null,
    position: 'flow',
    ...rest,
    style: style ?? { desktop: { ...(DEFAULT_STYLE[type] ?? {}) } },
    props: { ...DEFAULT_PROPS[type], ...props },
  } as unknown as NodeOf<T>;
  if ((type === 'section' || type === 'container') && !(node as NodeOf<'section'>).children) {
    (node as NodeOf<'section'>).children = [];
  }
  if (node.position === 'free' && !node.frame) node.frame = { desktop: defaultFrame() };
  return node;
}

/** Documento em branco com uma secção de abertura. */
/** Envelope por omissão: papel creme, forro e lacre nas cores do tema. */
export function defaultEnvelope(): Opening {
  return {
    kind: 'envelope',
    color: '#efe6d6',
    liner: '$primary',
    seal: '$accent',
    sealText: '{{protagonistas.iniciais}}',
    label: 'Para {{convidado.nome}}',
    textColor: '$text',
    background: { kind: 'color', color: '$background' },
  };
}

export function createBlankDocument(title = 'Convite'): InviteDoc {
  const section = createNode('section', {
    name: 'Abertura',
    style: {
      desktop: { padding: [120, 24, 120, 24], direction: 'column', align: 'center', justify: 'center', gap: 20, minHeight: '100vh' },
    },
  });
  const names = createNode('text', {
    parent: section.id,
    props: { html: '{{protagonistas}}', tag: 'h1' },
    style: { desktop: { fontFamily: '$script', fontSize: 72, color: '$primary', textAlign: 'center', lineHeight: 1.1 }, mobile: { fontSize: 52 } },
  });
  const date = createNode('text', {
    parent: section.id,
    props: { html: '{{evento.data}}', tag: 'p' },
    style: { desktop: { fontFamily: '$heading', fontSize: 22, letterSpacing: 4, textTransform: 'uppercase', color: '$text', textAlign: 'center' } },
  });
  section.children = [names.id, date.id];

  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { title, locale: 'pt' },
    theme: structuredClone(DEFAULT_THEME),
    page: { background: { kind: 'color', color: '$background' }, contentWidth: 1100 },
    root: [section.id],
    nodes: { [section.id]: section, [names.id]: names, [date.id]: date },
  };
}

/** Cópia profunda de uma subárvore com ids novos (duplicar, colar, inserir layout). */
export function cloneSubtree(nodes: Record<string, Node>, rootId: string): { rootId: string; nodes: Record<string, Node> } {
  const map = new Map<string, string>();
  const collect = (id: string) => {
    map.set(id, newId());
    const n = nodes[id];
    if (n && (n.type === 'section' || n.type === 'container')) n.children.forEach(collect);
  };
  collect(rootId);
  const out: Record<string, Node> = {};
  for (const [oldId, nid] of map) {
    const n = structuredClone(nodes[oldId]) as Node;
    n.id = nid;
    n.parent = n.parent && map.has(n.parent) ? map.get(n.parent)! : n.parent;
    if (n.type === 'section' || n.type === 'container') n.children = n.children.map((c) => map.get(c)!);
    out[nid] = n;
  }
  return { rootId: map.get(rootId)!, nodes: out };
}
