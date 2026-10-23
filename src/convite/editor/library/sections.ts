// Layouts de secções prontos (como os "blocos" do Elementor), feitos com as cores e
// fontes do tema: mudar o tema muda todos os blocos inseridos.
import type { Node, NodeOf } from '../../documento/schema';
import { createNode } from '../../documento/factory';

export interface Subtree { rootId: string; nodes: Record<string, Node> }

type AnyInit = Parameters<typeof createNode>[1];

/** Pequena DSL para montar árvores: h('container', init, [filhos]) */
function h(type: Node['type'], init: AnyInit = {}, children: Subtree[] = []): Subtree {
  const node = createNode(type as never, init as never) as Node;
  const nodes: Record<string, Node> = { [node.id]: node };
  if (node.type === 'section' || node.type === 'container') {
    (node as NodeOf<'container'>).children = children.map((c) => c.rootId);
    for (const c of children) {
      Object.assign(nodes, c.nodes);
      nodes[c.rootId] = { ...c.nodes[c.rootId], parent: node.id } as Node;
    }
  }
  return { rootId: node.id, nodes };
}

const text = (html: string, desktop: Record<string, unknown>, extra: AnyInit = {}) =>
  h('text', { ...extra, props: { html, tag: (extra as { tag?: 'p' }).tag ?? 'p' }, style: { desktop: { textAlign: 'center', ...desktop } } } as AnyInit);

const eyebrow = (html: string) =>
  text(html, { fontFamily: '$body', fontSize: 12, letterSpacing: 4, textTransform: 'uppercase', color: '$muted' });

const section = (name: string, desktop: Record<string, unknown>, children: Subtree[], mobile?: Record<string, unknown>) =>
  h('section', {
    name,
    style: { desktop: { padding: [96, 24, 96, 24], direction: 'column', align: 'center', gap: 20, ...desktop }, ...(mobile ? { mobile } : {}) },
  } as AnyInit, children);

export interface SectionPreset { key: string; name: string; build: () => Subtree }

export const SECTION_PRESETS: SectionPreset[] = [
  {
    key: 'abertura',
    name: 'Abertura com fotografia',
    build: () => section('Abertura', {
      minHeight: '100vh', justify: 'center', padding: [120, 24, 120, 24],
      background: { kind: 'image', src: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1600&q=80', size: 'cover', position: 'center center', repeat: false, overlay: 'rgba(20,16,12,.45)' },
      color: '#ffffff',
    }, [
      text('Vamos casar', { fontFamily: '$body', fontSize: 13, letterSpacing: 6, textTransform: 'uppercase', color: '#ffffff' }),
      h('text', { props: { html: '{{protagonistas}}', tag: 'h1' }, style: { desktop: { fontFamily: '$script', fontSize: 88, color: '#ffffff', textAlign: 'center', lineHeight: 1.05 }, mobile: { fontSize: 58 } } } as AnyInit),
      h('divider', { props: { variant: 'line' }, style: { desktop: { width: 120, color: '#ffffff', padding: [8, 0, 8, 0] } } } as AnyInit),
      text('{{evento.diaSemana}}, {{evento.data}}', { fontFamily: '$heading', fontSize: 22, letterSpacing: 2, color: '#ffffff' }),
    ]),
  },
  {
    key: 'boas-vindas',
    name: 'Mensagem ao convidado',
    build: () => section('Boas-vindas', { background: { kind: 'color', color: '$background' }, gap: 16 }, [
      eyebrow('Com muito carinho'),
      h('text', { props: { html: 'Querido(a) {{convidado.nome}}', tag: 'h2' }, style: { desktop: { fontFamily: '$script', fontSize: 52, color: '$primary', textAlign: 'center' }, mobile: { fontSize: 40 } } } as AnyInit),
      text('É com imensa alegria que o(a) convidamos a celebrar connosco o dia em que unimos as nossas vidas. A sua presença tornará este momento ainda mais especial.', { fontSize: 18, lineHeight: 1.8, maxWidth: 620, color: '$text' }),
    ]),
  },
  {
    key: 'contagem',
    name: 'Contagem decrescente',
    build: () => section('Contagem', { background: { kind: 'color', color: '$secondary' }, color: '#ffffff' }, [
      text('Faltam', { fontFamily: '$script', fontSize: 44, color: '#ffffff' }),
      h('countdown', { style: { desktop: { color: '#ffffff', fontFamily: '$heading', fontSize: 48, gap: 20 }, mobile: { fontSize: 34, gap: 10 } } } as AnyInit),
    ]),
  },
  {
    key: 'local',
    name: 'Local com mapa',
    build: () => section('Local', { background: { kind: 'color', color: '#ffffff' } }, [
      eyebrow('Onde'),
      h('text', { props: { html: 'Cerimónia & Recepção', tag: 'h2' }, style: { desktop: { fontFamily: '$heading', fontSize: 40, color: '$primary', textAlign: 'center' }, mobile: { fontSize: 32 } } } as AnyInit),
      text('{{evento.local}}<br>{{evento.data}} · {{evento.hora}}', { fontSize: 18, lineHeight: 1.7 }),
      h('map', { style: { desktop: { width: '100%', maxWidth: 760, height: 340, radius: 16 } } } as AnyInit),
      h('button', { props: { label: 'Abrir no mapa', action: { kind: 'map' } } } as AnyInit),
    ]),
  },
  {
    key: 'programa',
    name: 'Programa',
    build: () => {
      const item = (hora: string, nome: string) => h('container', {
        style: { desktop: { direction: 'row', justify: 'center', align: 'center', gap: 24, width: '100%', maxWidth: 520, padding: [12, 0, 12, 0] } },
      } as AnyInit, [
        text(hora, { fontFamily: '$heading', fontSize: 26, color: '$primary', width: 96, textAlign: 'right' }),
        h('divider', { props: { variant: 'line' }, style: { desktop: { width: 1, height: 36, padding: [0, 0, 0, 0], color: '$accent', background: { kind: 'color', color: '$accent' } } } } as AnyInit),
        text(nome, { fontSize: 17, width: 260, textAlign: 'left', letterSpacing: 1 }),
      ]);
      return section('Programa', { background: { kind: 'color', color: '$background' }, gap: 8 }, [
        eyebrow('O nosso dia'),
        h('text', { props: { html: 'Programa', tag: 'h2' }, style: { desktop: { fontFamily: '$script', fontSize: 56, color: '$primary', textAlign: 'center' } } } as AnyInit),
        item('14:00', 'Cerimónia'),
        item('16:00', 'Cocktail de boas-vindas'),
        item('18:30', 'Jantar'),
        item('21:00', 'Festa'),
      ]);
    },
  },
  {
    key: 'galeria',
    name: 'Galeria de fotos',
    build: () => section('Galeria', { background: { kind: 'color', color: '#ffffff' } }, [
      eyebrow('Momentos'),
      h('text', { props: { html: 'A nossa história', tag: 'h2' }, style: { desktop: { fontFamily: '$script', fontSize: 52, color: '$primary', textAlign: 'center' } } } as AnyInit),
      h('gallery', { props: { source: 'evento', images: [], layout: 'grid', columns: 3 }, style: { desktop: { width: '100%', maxWidth: 960, gap: 8 } } } as AnyInit),
    ]),
  },
  {
    key: 'dress-code',
    name: 'Dress code',
    build: () => {
      const dot = (c: string) => h('shape', { props: { shape: 'ellipse' }, style: { desktop: { width: 44, height: 44, background: { kind: 'color', color: c }, border: { width: 1, style: 'solid', color: 'rgba(0,0,0,.08)' } } } } as AnyInit);
      return section('Dress code', { background: { kind: 'color', color: '$background' } }, [
        eyebrow('Dress code'),
        h('text', { props: { html: 'Traje formal', tag: 'h2' }, style: { desktop: { fontFamily: '$heading', fontSize: 36, color: '$primary', textAlign: 'center' } } } as AnyInit),
        text('Sugerimos tons suaves. Por favor, evite o branco.', { fontSize: 17, color: '$muted' }),
        h('container', { style: { desktop: { direction: 'row', justify: 'center', gap: 12, width: 'auto', padding: [8, 0, 0, 0] } } } as AnyInit, [
          dot('#e9dccb'), dot('#c9a96e'), dot('#9c7c4e'), dot('#7d8b75'), dot('#2f3b2f'),
        ]),
      ]);
    },
  },
  {
    key: 'confirmacao',
    name: 'Confirmação de presença',
    build: () => section('Confirmação', { background: { kind: 'color', color: '#ffffff' } }, [
      eyebrow('RSVP'),
      h('rsvp', { props: { variant: 'card', title: 'Confirme a sua presença' } } as AnyInit),
    ]),
  },
  {
    key: 'rodape',
    name: 'Rodapé',
    build: () => section('Rodapé', { background: { kind: 'color', color: '$secondary' }, padding: [64, 24, 64, 24], gap: 10, color: '#ffffff' }, [
      h('text', { props: { html: '{{protagonistas}}', tag: 'p' }, style: { desktop: { fontFamily: '$script', fontSize: 44, color: '#ffffff', textAlign: 'center' } } } as AnyInit),
      text('{{evento.data}}', { fontSize: 13, letterSpacing: 4, textTransform: 'uppercase', color: '#ffffff' }),
    ]),
  },
];

export { h };
