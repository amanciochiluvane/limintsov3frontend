// @vitest-environment jsdom
// Prioridade 2: estilos guardados e medidas com Alt.
import { describe, expect, it } from 'vitest';
import { createBlankDocument, createNode } from '../../documento/factory';
import type { NodeOf } from '../../documento/schema';
import { distances } from '../canvas/Overlay';
import { createEditorStore } from './store';
import { readDoc, writeDoc } from './ydoc';
import * as Y from 'yjs';
import * as ops from './ops';

const setup = () => {
  const store = createEditorStore(createBlankDocument('Teste'), {});
  const s = () => store.getState();
  const section = () => s().doc.nodes[s().doc.root[0]] as NodeOf<'section'>;
  const texto = (html: string) => { const n = createNode('text', { props: { html, tag: 'p' } } as never); ops.insertNode(s().ydoc, n, section().id); return n.id; };
  return { s, texto };
};

describe('estilos guardados', () => {
  it('guarda, aplica, atualiza todos e apaga sem mexer na aparência', () => {
    const { s, texto } = setup();
    const [a, b, c] = [texto('A'), texto('B'), texto('C')];
    ops.setStyle(s().ydoc, [a], 'desktop', { color: '#112233', fontSize: 40, width: 300 });
    ops.setStyle(s().ydoc, [b], 'desktop', { width: 120 });
    const id = ops.saveStyleFrom(s().ydoc, s().doc, a, 'Título')!;
    expect(s().doc.styles).toHaveLength(1);
    expect(s().doc.styles![0].style.desktop.width).toBeUndefined(); // o tamanho não faz parte do estilo
    expect(s().doc.nodes[a].styleRef).toBe(id);

    ops.applySavedStyle(s().ydoc, s().doc, [b, c], id);
    expect(s().doc.nodes[b].style.desktop).toMatchObject({ color: '#112233', fontSize: 40, width: 120 });
    expect(s().doc.nodes[c].styleRef).toBe(id);
    expect(ops.differsFromSavedStyle(s().doc.nodes[b], s().doc.styles![0])).toBe(false);

    // muda um e leva a mudança a todos
    ops.setStyle(s().ydoc, [b], 'desktop', { color: '#ff0000' });
    expect(ops.differsFromSavedStyle(s().doc.nodes[b], s().doc.styles![0])).toBe(true);
    ops.updateSavedStyle(s().ydoc, s().doc, id, b);
    expect(s().doc.nodes[a].style.desktop.color).toBe('#ff0000');
    expect(s().doc.nodes[c].style.desktop.color).toBe('#ff0000');
    expect(s().doc.nodes[a].style.desktop.width).toBe(300); // o tamanho de cada um fica

    ops.renameSavedStyle(s().ydoc, id, '  Título grande ');
    expect(s().doc.styles![0].name).toBe('Título grande');

    ops.deleteSavedStyle(s().ydoc, s().doc, id);
    expect(s().doc.styles).toBeUndefined();
    expect(s().doc.nodes[a].styleRef).toBeUndefined();
    expect(s().doc.nodes[a].style.desktop.color).toBe('#ff0000');
  });

  it('os estilos vão e voltam no Y.Doc (gravar e abrir)', () => {
    const { s, texto } = setup();
    const a = texto('A');
    ops.setStyle(s().ydoc, [a], 'desktop', { color: '#123456' });
    ops.saveStyleFrom(s().ydoc, s().doc, a, 'Corpo');
    const doc = readDoc(s().ydoc)!;
    const outro = new Y.Doc();
    writeDoc(outro, doc);
    expect(readDoc(outro)!.styles).toEqual(doc.styles);
    expect(readDoc(outro)!.nodes[a].styleRef).toBe(doc.styles![0].id);
  });
});

describe('medidas com Alt', () => {
  it('dentro: as quatro margens', () => {
    const l = distances({ x: 20, y: 30, w: 100, h: 50 }, { x: 0, y: 0, w: 390, h: 200 });
    expect(l.map((d) => Math.round(d.to - d.from))).toEqual([20, 270, 30, 120]);
  });
  it('meio fora: as bordas do mesmo lado', () => {
    const l = distances({ x: 100, y: 150, w: 100, h: 100 }, { x: 0, y: 0, w: 390, h: 200 });
    expect(l.map((d) => [d.axis, Math.round(d.to - d.from)])).toEqual([['h', 100], ['h', 190], ['v', 150], ['v', 50]]);
  });
  it('separados: o espaço entre eles', () => {
    const l = distances({ x: 0, y: 0, w: 100, h: 50 }, { x: 140, y: 10, w: 50, h: 20 });
    expect(l).toEqual([{ axis: 'h', at: 20, from: 100, to: 140 }]);
    const v = distances({ x: 0, y: 0, w: 100, h: 50 }, { x: 0, y: 80, w: 100, h: 20 });
    expect(v).toEqual([{ axis: 'v', at: 50, from: 50, to: 80 }]);
  });
});
