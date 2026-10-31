// Elementos do painel "Adicionar".
import type { ReactNode } from 'react';
import {
  LuBox, LuCalendarClock, LuColumns2, LuListCollapse, LuGalleryHorizontalEnd, LuHeading, LuImage, LuMapPin, LuMinus,
  LuGift, LuListOrdered, LuQuote, LuMessageSquareHeart, LuMousePointerClick, LuMoveVertical, LuPilcrow, LuShapes, LuSignature, LuSparkles, LuSquareCheck, LuUserRound, LuVideo,
} from 'react-icons/lu';
import type { NodeType } from '../../documento/schema';
import { h, type Subtree } from './sections';

export interface ElementEntry {
  key: string;
  label: string;
  icon: ReactNode;
  type: NodeType;
  build: () => Subtree;
}

const t = (html: string, tag: 'p' | 'h1' | 'h2', desktop: Record<string, unknown>, mobile?: Record<string, unknown>) =>
  h('text', { props: { html, tag }, style: { desktop: { textAlign: 'center', ...desktop }, ...(mobile ? { mobile } : {}) } } as never);

export const ELEMENT_GROUPS: { title: string; items: ElementEntry[] }[] = [
  {
    title: 'Texto',
    items: [
      { key: 'nomes', label: 'Nomes', icon: <LuSignature />, type: 'text', build: () => t('{{protagonistas}}', 'h1', { fontFamily: '$script', fontSize: 64, color: '$primary', lineHeight: 1.1 }, { fontSize: 46 }) },
      { key: 'titulo', label: 'Título', icon: <LuHeading />, type: 'text', build: () => t('Título', 'h2', { fontFamily: '$heading', fontSize: 40, color: '$primary', lineHeight: 1.2 }, { fontSize: 30 }) },
      { key: 'paragrafo', label: 'Parágrafo', icon: <LuPilcrow />, type: 'text', build: () => t('Escreva aqui uma mensagem para os seus convidados.', 'p', { fontFamily: '$body', fontSize: 17, lineHeight: 1.7, color: '$text', maxWidth: 620 }) },
      { key: 'convidado', label: 'Nome do convidado', icon: <LuUserRound />, type: 'text', build: () => t('{{convidado.nome}}', 'p', { fontFamily: '$script', fontSize: 40, color: '$primary' }) },
    ],
  },
  {
    title: 'Básicos',
    items: [
      { key: 'imagem', label: 'Imagem', icon: <LuImage />, type: 'image', build: () => h('image') },
      { key: 'botao', label: 'Botão', icon: <LuMousePointerClick />, type: 'button', build: () => h('button') },
      { key: 'divisor', label: 'Divisor', icon: <LuMinus />, type: 'divider', build: () => h('divider') },
      { key: 'espaco', label: 'Espaço', icon: <LuMoveVertical />, type: 'spacer', build: () => h('spacer') },
      { key: 'forma', label: 'Forma', icon: <LuShapes />, type: 'shape', build: () => h('shape') },
      { key: 'contentor', label: 'Contentor', icon: <LuBox />, type: 'container', build: () => h('container') },
      {
        key: 'colunas', label: '2 colunas', icon: <LuColumns2 />, type: 'container',
        build: () => h('container', { style: { desktop: { direction: 'row', gap: 24, width: '100%', align: 'stretch' }, mobile: { direction: 'column' } } } as never, [
          h('container', { style: { desktop: { direction: 'column', gap: 12, grow: 1, padding: [16, 16, 16, 16], align: 'center' } } } as never),
          h('container', { style: { desktop: { direction: 'column', gap: 12, grow: 1, padding: [16, 16, 16, 16], align: 'center' } } } as never),
        ]),
      },
    ],
  },
  {
    title: 'Convite',
    items: [
      { key: 'contagem', label: 'Contagem', icon: <LuCalendarClock />, type: 'countdown', build: () => h('countdown') },
      { key: 'rsvp', label: 'Confirmação', icon: <LuSquareCheck />, type: 'rsvp', build: () => h('rsvp') },
      { key: 'felicitacoes', label: 'Felicitações', icon: <LuMessageSquareHeart />, type: 'guestbook', build: () => h('guestbook') },
      { key: 'programa', label: 'Programa', icon: <LuListOrdered />, type: 'program', build: () => h('program') },
      { key: 'presentes', label: 'Presentes', icon: <LuGift />, type: 'gifts', build: () => h('gifts') },
      { key: 'declaracoes', label: 'Declarações', icon: <LuQuote />, type: 'statements', build: () => h('statements') },
      { key: 'lottie', label: 'Animação', icon: <LuSparkles />, type: 'lottie', build: () => h('lottie') },
      { key: 'mapa', label: 'Mapa', icon: <LuMapPin />, type: 'map', build: () => h('map') },
      { key: 'galeria', label: 'Galeria', icon: <LuGalleryHorizontalEnd />, type: 'gallery', build: () => h('gallery') },
      {
        key: 'acordeao', label: 'Acordeão', icon: <LuListCollapse />, type: 'container',
        build: () => {
          const item = (title: string, body: string) => h('container', { name: title, style: { desktop: { direction: 'column', gap: 10, padding: [12, 16, 16, 16], width: '100%' } } } as never, [
            t(body, 'p', { fontFamily: '$body', fontSize: 16, lineHeight: 1.7, color: '$text', textAlign: 'left' }),
          ]);
          return h('container', {
            name: 'Acordeão',
            props: { accordion: { titles: ['Declaração da noiva', 'Declaração do noivo'], open: 'none', icon: 'chevron', headerColor: '$primary', borderColor: '$accent' } },
            style: { desktop: { direction: 'column', gap: 10, width: '100%', maxWidth: 620, fontFamily: '$heading', fontSize: 18 } },
          } as never, [
            item('Declaração da noiva', 'Escreva aqui a declaração.'),
            item('Declaração do noivo', 'Escreva aqui a declaração.'),
          ]);
        },
      },
      { key: 'video', label: 'Vídeo', icon: <LuVideo />, type: 'video', build: () => h('video') },
    ],
  },
];
