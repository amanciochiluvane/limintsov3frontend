import { describe, expect, it } from 'vitest';
import { createBlankDocument } from '../documento/factory';
import type { InviteDoc, Node } from '../documento/schema';
import { anonymizeDocument, buildNameDictionary, coupleNames, findDates, type AnonymizeOptions } from './anonymize';

let seq = 0;
function docWith(nodes: Partial<Node>[]): InviteDoc {
  const doc = createBlankDocument('Convite Telma & Ernesto');
  for (const n of nodes) {
    const id = `n${++seq}`;
    doc.nodes[id] = { id, parent: null, style: { desktop: {} }, position: 'flow', ...n } as Node;
  }
  return doc;
}
const text = (html: string) => ({ type: 'text', props: { html, tag: 'p' } }) as Partial<Node>;
const htmlOf = (doc: InviteDoc) => Object.values(doc.nodes).filter((n) => n.type === 'text').map((n) => (n as { props: { html: string } }).props.html);

const PHOTO = 'https://cdn.sanity.io/foto.png';
const BG = 'https://cdn.sanity.io/fundo.png';
function run(doc: InviteDoc, extra: Partial<AnonymizeOptions> = {}) {
  const dict = buildNameDictionary([{ title: 'Telma & Ernesto', doc }], ['Tomás Langa', 'Rosa Mabunda']);
  return anonymizeDocument(doc, { dict, title: 'Casamento — Modelo 1', images: {}, assetMap: {}, placeholders: { photo: PHOTO, background: BG }, ...extra });
}

describe('coupleNames', () => {
  it('reconhece títulos com os nomes do casal', () => {
    expect(coupleNames('Telma & ernesto')).toEqual(['Telma', 'ernesto']);
    expect(coupleNames('Ana e Carlos')).toEqual(['Ana', 'Carlos']);
    expect(coupleNames('Cerimónia e Copo')).toBeNull();
    expect(coupleNames('Copo d’Água e Presente', new Set(['copo']))).toBeNull();
    expect(coupleNames('Save the Date')).toBeNull();
  });
});

describe('findDates', () => {
  it('encontra datas por extenso e numéricas', () => {
    expect(findDates('Sábado, 13 de Junho de 2026')).toEqual([{ d: 13, m: 6, y: 2026 }]);
    expect(findDates('13. 06. 2026')).toEqual([{ d: 13, m: 6, y: 2026 }]);
    expect(findDates('June 13th, 2026')).toEqual([{ d: 13, m: 6, y: 2026 }]);
    expect(findDates('Saturday June, 13th 2026')).toEqual([{ d: 13, m: 6, y: 2026 }]);
    expect(findDates('13 • 06 • 2026')).toEqual([{ d: 13, m: 6, y: 2026 }]);
    expect(findDates('às 13H00')).toEqual([]);
  });
});

describe('anonymizeDocument', () => {
  const doc = docWith([
    text('13. 06. 2026'),
    text('<strong>Telma &amp; ernesto</strong>'),
    text('<p>Sábado,<br />13 de Junho de 2026</p>'),
    text('Junho 2026'),
    text('<p>Sábado 13 de Junho de 2025</p>'),
    text('<p>Sábado<br />26 de Julho, 2025<br />18H00</p>'),
    text('<p><strong>Titular da conta:</strong> Ernesto Manuel Tembe Sitoe</p>'),
    text('<p>NIB: 000812345678901234567</p>'),
    text('<p>841234567 · telma.e@exemplo.com</p>'),
    text('<p>Filho de Tomás Langa e Rosa Mabunda</p>'),
    text('<p>Paróquia Santo António da Polana</p>'),
    text('<p>1 Coríntios 13:4-7 e João 3:16</p>'),
    text('<p><strong>Filho de</strong> Ernesto Sitoe (em memória) e Celeste Nhantumbo Muianga</p>'),
    text('<p>Music Background: Alex Warren - Ordinary</p>'),
    text('<p>As famílias Nhaca e Bila têm a honra de convidar</p>'),
    text('<p>Titular da conta: Ernesto bata</p>'),
    text('<p>Tomás flora Langa &amp; Rosa Mabunda</p>'),
    text('<p>Por favor confirmar até 20 de Maio. <a href="https://wa.me/258841234567">WhatsApp</a></p>'),
    { type: 'button', props: { label: 'Confirmar', action: { kind: 'whatsapp', phone: '258841234567' } } } as Partial<Node>,
    { type: 'image', props: { src: 'https://in.limintso.com/wp-content/uploads/casal.jpg', alt: 'Telma', mask: 'none' } } as Partial<Node>,
    { type: 'image', props: { src: 'https://in.limintso.com/wp-content/uploads/flores.png', alt: '', mask: 'none' } } as Partial<Node>,
    { type: 'gallery', props: { source: 'custom', images: [{ src: 'https://x/1.jpg', alt: '' }], layout: 'grid', columns: 2 } } as Partial<Node>,
    { type: 'video', props: { url: 'https://youtu.be/abc', autoplay: false, muted: true, loop: false, controls: true } } as Partial<Node>,
    { type: 'container', children: [], props: { accordion: { titles: ['Declaração da Telma', 'Declaração do Ernesto'], open: 'none', icon: 'chevron' } } } as Partial<Node>,
  ]);
  const { doc: out, report } = run(doc, {
    images: {
      'https://in.limintso.com/wp-content/uploads/casal.jpg': 'pessoal',
      'https://in.limintso.com/wp-content/uploads/flores.png': 'neutra',
    },
    assetMap: { 'https://in.limintso.com/wp-content/uploads/flores.png': 'https://cdn.sanity.io/flores.png' },
  });
  const html = htmlOf(out);

  it('troca os nomes do casal e a data do evento por variáveis', () => {
    expect(report.protagonistas).toEqual(['telma', 'ernesto']);
    expect(html).toContain('{{evento.diaNum}}. {{evento.mesNum}}. {{evento.ano}}');
    expect(html).toContain('<strong>{{protagonistas}}</strong>');
    expect(html).toContain('<p>{{evento.diaSemana}},<br />{{evento.data}}</p>');
    expect(html).toContain('{{evento.mes}} {{evento.ano}}');
    // o mesmo dia e mês com o ano errado (erro de digitação no convite) também é a data do evento
    expect(html).toContain('<p>{{evento.diaSemana}} {{evento.data}}</p>');
    // texto que é só uma data mostra a data do evento, mesmo sendo outra (convite copiado de outro cliente)
    expect(html).toContain('<p>{{evento.diaSemana}}<br />{{evento.data}}<br />18H00</p>');
    expect(html).toContain('<p><strong>Titular da conta:</strong> {{protagonista2}}</p>');
  });

  it('apaga contactos, contas e ligações pessoais', () => {
    expect(html).toContain('<p>NIB: 000000000000000000000</p>');
    expect(html).toContain('<p>000000000 · email@exemplo.com</p>');
    expect(html.join()).not.toContain('wa.me');
    const btn = Object.values(out.nodes).find((n) => n.type === 'button')!;
    expect(btn.props).toMatchObject({ action: { kind: 'whatsapp', phone: '' } });
  });

  it('troca outros nomes, mas não locais, citações bíblicas nem prazos', () => {
    expect(html).toContain('<p>Filho de Nome Apelido e Nome Apelido</p>');
    expect(html).toContain('<p>Paróquia Santo António da Polana</p>');
    expect(html).toContain('<p>1 Coríntios 13:4-7 e João 3:16</p>');
    // o pai com o nome do noivo não é o protagonista; nomes desconhecidos dos pais também saem
    expect(html).toContain('<p><strong>Filho de</strong> Nome Apelido (em memória) e Nome Apelido</p>');
    expect(html).toContain('<p>Music Background: Alex Warren - Ordinary</p>');
    expect(html).toContain('<p>As famílias Nome e Nome têm a honra de convidar</p>');
    // nomes escritos em minúsculas
    expect(html).toContain('<p>Titular da conta: {{protagonista2}}</p>');
    expect(html).toContain('<p>Nome Apelido &amp; Nome Apelido</p>');
    expect(html.join()).toContain('até 20 de Maio');
  });

  it('troca fotografias pessoais, copia as neutras e esvazia galerias e vídeos', () => {
    const srcs = Object.values(out.nodes).filter((n) => n.type === 'image').map((n) => (n.props as { src: string }).src);
    expect(srcs).toEqual([PHOTO, 'https://cdn.sanity.io/flores.png']);
    const gallery = Object.values(out.nodes).find((n) => n.type === 'gallery')!;
    expect(gallery.props).toMatchObject({ source: 'evento', images: [] });
    expect(Object.values(out.nodes).find((n) => n.type === 'video')!.props).toMatchObject({ url: '' });
    expect(out.meta.title).toBe('Casamento — Modelo 1');
    const acc = Object.values(out.nodes).find((n) => n.type === 'container' && n.props.accordion)!;
    expect((acc.props as { accordion: { titles: string[] } }).accordion.titles).toEqual(['Declaração da {{protagonista1}}', 'Declaração do {{protagonista2}}']);
  });

  it('não altera o documento original', () => {
    expect(htmlOf(doc)).toContain('<strong>Telma &amp; ernesto</strong>');
  });
});
