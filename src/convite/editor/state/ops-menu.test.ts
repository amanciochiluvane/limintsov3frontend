// @vitest-environment jsdom
// Ações do menu do botão direito: desagrupar, ordem, colar estilo, copiar/colar e nomes das camadas.
import { describe, expect, it } from 'vitest';
import { createBlankDocument, createNode } from '../../documento/factory';
import { validateStructure, type NodeOf } from '../../documento/schema';
import { changeOrder, copySelection, copyStyle, pasteNodes, pasteStyleAction, selectAll, ungroupSelection } from '../shell/actions';
import { layerName } from './names';
import { createEditorStore } from './store';
import * as ops from './ops';

const setup = () => {
  const store = createEditorStore(createBlankDocument('Teste'), {});
  const s = () => store.getState();
  const section = () => s().doc.nodes[s().doc.root[0]] as NodeOf<'section'>;
  // começa com a secção vazia e sem nome
  ops.deleteNodes(s().ydoc, s().doc, [...section().children]);
  ops.setNodeField(s().ydoc, [section().id], 'name', undefined);
  const texto = (html: string) => { const n = createNode('text', { props: { html, tag: 'p' } } as never); ops.insertNode(s().ydoc, n, section().id); return n.id; };
  return { store, s, section, texto };
};

describe('menu do editor', () => {
  it('agrupa e desagrupa deixando os elementos no mesmo sítio', () => {
    const { s, section, texto } = setup();
    const [a, b, c] = [texto('A'), texto('B'), texto('C')];
    s().select([a, b]);
    const grupo = ops.groupIntoContainer(s().ydoc, s().doc, [a, b])!;
    expect(section().children).toEqual([grupo, c]);
    s().select([grupo]);
    ungroupSelection(s());
    expect(section().children).toEqual([a, b, c]);
    expect(s().doc.nodes[grupo]).toBeUndefined();
    expect(s().selection).toEqual([a, b]);
    expect(validateStructure(s().doc)).toEqual([]);
  });

  it('muda a ordem no fluxo, também com vários selecionados', () => {
    const { s, section, texto } = setup();
    const [a, b, c, d] = [texto('A'), texto('B'), texto('C'), texto('D')];
    s().select([c]);
    changeOrder(s(), 'up');
    expect(section().children).toEqual([a, c, b, d]);
    changeOrder(s(), 'front');
    expect(section().children).toEqual([c, a, b, d]);
    s().select([c, a]);
    changeOrder(s(), 'back');
    expect(section().children).toEqual([b, d, c, a]);
    s().select([c, a]);
    changeOrder(s(), 'down'); // já estão no fim: não mexe
    expect(section().children).toEqual([b, d, c, a]);
    changeOrder(s(), 'up'); // sobem juntos
    expect(section().children).toEqual([b, c, a, d]);
  });

  it('cola o estilo sem levar o tamanho nem a visibilidade', () => {
    const { s, texto } = setup();
    const [a, b] = [texto('A'), texto('B')];
    ops.setStyle(s().ydoc, [a], 'desktop', { color: '#ff0000', fontSize: 30, width: 200 });
    ops.setStyle(s().ydoc, [a], 'mobile', { fontSize: 20 });
    ops.setStyle(s().ydoc, [b], 'desktop', { letterSpacing: 4, width: 50, hidden: true });
    s().select([a]);
    copyStyle(s());
    s().select([b]);
    s().undoManager.stopCapturing(); // como uma pessoa: colar é um passo à parte
    pasteStyleAction(s());
    const st = s().doc.nodes[b].style;
    expect(st.desktop).toMatchObject({ color: '#ff0000', fontSize: 30, width: 50, hidden: true });
    expect(st.desktop.letterSpacing).toBeUndefined(); // fica igual ao copiado
    expect(st.mobile).toEqual({ fontSize: 20 });
    s().undo();
    expect(s().doc.nodes[b].style.desktop).toMatchObject({ letterSpacing: 4, width: 50, hidden: true });
    expect(s().doc.nodes[b].style.desktop.color).not.toBe('#ff0000');
  });

  it('copia e cola a seguir ao selecionado, com ids novos', () => {
    const { s, section, texto } = setup();
    const [a, b] = [texto('A'), texto('B')];
    s().select([a]);
    copySelection(s());
    pasteNodes(s());
    const nova = s().selection[0];
    expect(nova).not.toBe(a);
    expect(section().children).toEqual([a, nova, b]);
    selectAll(s());
    expect(s().selection).toEqual([a, nova, b]);
  });

  it('dá nomes legíveis às camadas', () => {
    const { s, section, texto } = setup();
    texto('<b>Maria</b> &amp; João');
    const ctx = s().context;
    expect(layerName(s().doc, section().id, ctx).name).toBe('Capa');
    expect(layerName(s().doc, section().id, ctx).hint).toBe('Maria & João');
    const prog = createNode('program');
    ops.insertNode(s().ydoc, prog, section().id);
    expect(layerName(s().doc, section().id, ctx).name).toBe('Programa');
    ops.setNodeField(s().ydoc, [section().id], 'name', 'Início');
    expect(layerName(s().doc, section().id, ctx)).toEqual({ name: 'Início', custom: true });
  });
});
