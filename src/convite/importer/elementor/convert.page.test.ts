// Conversão de páginas do Elementor pequenas, feitas à mão, para as regras de fidelidade.
import { describe, expect, it } from 'vitest';
import type { Node } from '../../documento/schema';
import type { WordPressData } from '../wordpress';
import { convertElementorPage, type ElementorElement } from './convert';

const WP: WordPressData = {
  siteUrl: 'https://exemplo.test', posts: new Map(), attachments: new Map(), attachmentSizes: new Map(),
  attachmentByPath: new Map(), customFonts: new Map(), options: {}, kit: null,
};

let seq = 0;
const widget = (widgetType: string, settings: Record<string, unknown> = {}): ElementorElement =>
  ({ id: `w${++seq}`, elType: 'widget', widgetType, settings, elements: [] });
const container = (elements: ElementorElement[], settings: Record<string, unknown> = {}): ElementorElement =>
  ({ id: `c${++seq}`, elType: 'container', settings, elements });

function convert(data: ElementorElement[], pageSettings?: string) {
  return convertElementorPage({
    id: 1, title: 'Teste', slug: 'teste', type: 'page', status: 'publish', modified: '', guid: '',
    meta: { _elementor_data: JSON.stringify(data), ...(pageSettings ? { _elementor_page_settings: pageSettings } : {}) },
  }, WP);
}
const byType = (nodes: Record<string, Node>, type: string) => Object.values(nodes).filter((n) => n.type === type);

describe('conversão do Elementor', () => {
  it('contentor absoluto sem largura: largura da secção, altura pelo conteúdo e deslocamento com "_"', () => {
    const { doc, report } = convert([container([
      widget('heading', { title: 'Olá' }),
      container([widget('countdown')], { position: 'absolute', _offset_y: { unit: 'px', size: 689 }, _offset_y_mobile: { unit: 'px', size: 1 } }),
    ])]);
    const abs = Object.values(doc.nodes).find((n) => n.position === 'free')!;
    expect(abs.frame!.desktop).toMatchObject({ stretch: true, autoHeight: true, y: 689 });
    expect(abs.frame!.mobile).toMatchObject({ y: 1 });
    expect(report.avisos).toEqual([]);
  });

  it('widgets numa linha ficam com a largura do conteúdo; numa coluna, a linha toda', () => {
    const { doc } = convert([container([
      container([widget('icon-box', { title_text: 'A' }), widget('icon-box', { title_text: 'B' })], { flex_direction: 'column', flex_direction_mobile: 'row' }),
    ])]);
    const boxes = Object.values(doc.nodes).filter((n) => n.type === 'container' && n.children.length && Object.values(doc.nodes).some((c) => c.parent === n.id && c.type !== 'container')).slice(-2);
    for (const b of boxes) {
      expect(b.style.desktop.width).toBe('100%');
      expect(b.style.mobile?.width).toBe('auto');
    }
  });

  it('ordem por aparelho (início, fim, número)', () => {
    const { doc } = convert([container([
      widget('heading', { title: 'Texto', _flex_order: 'end', _flex_order_mobile: 'start' }),
      widget('heading', { title: 'Outro', _flex_order: 'custom', _flex_order_custom: 3 }),
    ])]);
    const [a, b] = byType(doc.nodes, 'text');
    expect(a.style.desktop.order).toBe(99999);
    expect(a.style.mobile?.order).toBe(-99999);
    expect(b.style.desktop.order).toBe(3);
  });

  it('classes e CSS dos elementos passam para o CSS adicional da página', () => {
    const btn = widget('button', { text: 'Ir', _css_classes: 'great-btn', custom_css: 'selector { border-radius: 100px; }' });
    const { doc, report } = convert([container([btn])], 'a:1:{s:10:"custom_css";s:44:".great-btn { filter: brightness(1.08); }    ";}');
    const node = byType(doc.nodes, 'button')[0];
    expect(node.className).toBe(`great-btn lx-${btn.id}`);
    expect(doc.page.customCss).toContain('.great-btn { filter: brightness(1.08); }');
    expect(doc.page.customCss).toContain(`.lx-${btn.id} { border-radius: 100px; }`);
    expect(report.cssPersonalizado).toBe(2);
  });

  it('contentores escondidos por CSS e secções que só tinham o que a conversão absorve saem', () => {
    const { doc } = convert([
      container([widget('heading', { title: 'Fica' })]),
      container([widget('heading', { title: 'Nunca aparecia' })], { custom_css: 'selector { display: none; }' }),
      container([widget('html', { html: '<script>console.log(1)</script>' })], { background_background: 'classic', background_color: '#f5f0e6' }),
    ]);
    expect(doc.root).toHaveLength(1);
    expect(byType(doc.nodes, 'text').map((n) => n.type === 'text' && n.props.html)).toEqual(['Fica']);
  });

  it('convite "só telemóvel" com QR code: o conteúdo passa a aparecer no computador', () => {
    const { doc } = convert([
      container([widget('html', { html: '<div class="limintso-qr-block"></div><script>new QRCodeStyling()</script>' })], { hide_mobile: 'hidden-mobile', hide_tablet: 'hidden-tablet' }),
      container([widget('heading', { title: 'Convite' })], { hide_desktop: 'hidden-desktop' }),
    ]);
    expect(doc.page.desktopLock).toBe(true);
    expect(doc.root).toHaveLength(1);
    const sec = doc.nodes[doc.root[0]];
    expect(sec.style.desktop.hidden).toBeUndefined();
    expect(sec.style.mobile?.hidden).toBe(false);
  });

  it('título branco sozinho numa secção sem fundo (invisível no original) sai', () => {
    const { doc, report } = convert([
      container([widget('heading', { title: 'Fica' })]),
      container([widget('heading', { title: 'Kulaya', title_color: '#FFFFFF' })]),
    ]);
    expect(doc.root).toHaveLength(1);
    expect(report.ignorados['texto da cor do fundo (invisível)']).toBe(1);
  });
});
