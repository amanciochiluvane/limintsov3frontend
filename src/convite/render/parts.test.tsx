// Confirmação e felicitações: textos mudados, textos de origem e aparência de cada parte.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createNode } from '../documento/factory';
import type { NodeOf } from '../documento/schema';
import { Guestbook } from './extras';
import { partCss } from './parts';
import { Rsvp } from './widgets';

const rsvp = (props: Partial<NodeOf<'rsvp'>['props']>) => createNode('rsvp', { props: { variant: 'card', title: 'Confirme', ...props } } as never) as NodeOf<'rsvp'>;
const handler = (status: 'Pendente' | 'Confirmado' | 'Rejeitado', confirmedPeople?: number) => ({ state: { status, maxPeople: 3, confirmedPeople }, submit: async () => {} });

describe('confirmação', () => {
  it('usa os textos de origem quando não foram mudados', () => {
    const html = renderToStaticMarkup(<Rsvp node={rsvp({})} handler={handler('Pendente')} interactive={false} />);
    expect(html).toContain('Confirmar presença');
    expect(html).toContain('Recusar convite');
    expect(html).toContain('Número de pessoas');
  });

  it('mostra os textos mudados, esconde os vazios e aplica a aparência das partes', () => {
    const node = rsvp({
      texts: { confirm: 'Sim, vou!', decline: '', subtitle: '', people: 'Quantos vêm?' },
      parts: { button: { background: '$primary', radius: 4, fontSize: 18 }, title: { color: '#ff0000', textTransform: 'uppercase' } },
    });
    const html = renderToStaticMarkup(<Rsvp node={node} handler={handler('Pendente')} interactive={false} />);
    expect(html).toContain('Sim, vou!');
    expect(html).not.toContain('Recusar convite');
    expect(html).not.toContain('inv-rsvp-sub');
    expect(html).toContain('Quantos vêm?');
    expect(html).toMatch(/data-part="button"/);
    expect(html).toContain('background:var(--inv-c-primary)');
    expect(html).toContain('border-radius:4px');
    expect(html).toContain('color:#ff0000');
  });

  it('as respostas dadas, com o número de pessoas', () => {
    const node = rsvp({ texts: { confirmedMany: 'Vêm {n}, obrigado!', changeToNo: 'Mudei de ideias' } });
    const html = renderToStaticMarkup(<Rsvp node={node} handler={handler('Confirmado', 3)} interactive={false} />);
    expect(html).toContain('Vêm 3, obrigado!');
    expect(html).toContain('Mudei de ideias');
    const recusou = renderToStaticMarkup(<Rsvp node={node} handler={handler('Rejeitado')} interactive={false} />);
    expect(recusou).toContain('Lamentamos que não possa estar presente.');
  });
});

describe('felicitações', () => {
  it('textos e partes do formulário e das mensagens', () => {
    const node = createNode('guestbook', {
      props: {
        title: 'Deixe uma mensagem', buttonLabel: 'Enviar', showMessages: true,
        texts: { messagePlaceholder: 'Uma palavra para os noivos' },
        parts: { field: { borderColor: '#00ff00', borderWidth: 2 }, messageAuthor: { fontStyle: 'italic' } },
      },
    } as never) as NodeOf<'guestbook'>;
    const html = renderToStaticMarkup(<Guestbook node={node} interactive={false} />);
    expect(html).toContain('placeholder="Uma palavra para os noivos"');
    expect(html).toContain('border-color:#00ff00');
    expect(html).toContain('font-style:italic');
  });

  it('sem partes não acrescenta estilo nenhum', () => {
    expect(partCss(undefined)).toBeUndefined();
    expect(partCss({})).toBeUndefined();
  });
});
