// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createBlankDocument, createNode } from '../../documento/factory';
import { migrateDocument } from '../../documento/migrations';
import { validateStructure, type NodeOf } from '../../documento/schema';
import { createEditorStore } from './store';
import * as ops from './ops';

const setup = () => {
  const store = createEditorStore(createBlankDocument('Teste'), {});
  const s = () => store.getState();
  const section = () => s().doc.nodes[s().doc.root[0]] as NodeOf<'section'>;
  return { store, s, section };
};

describe('operações do editor', () => {
  it('insere, move e apaga mantendo a estrutura válida', () => {
    const { s, section } = setup();
    const img = createNode('image');
    ops.insertNode(s().ydoc, img, section().id, 0);
    expect(section().children[0]).toBe(img.id);
    expect(s().doc.nodes[img.id].parent).toBe(section().id);

    ops.moveNode(s().ydoc, img.id, section().id, section().children.length);
    expect(section().children.at(-1)).toBe(img.id);

    ops.deleteNodes(s().ydoc, s().doc, [img.id]);
    expect(s().doc.nodes[img.id]).toBeUndefined();
    expect(validateStructure(s().doc)).toEqual([]);
  });

  it('mantém as fontes próprias do documento e junta novas sem repetir', () => {
    const font = { family: 'Letra Fina', src: 'https://exemplo/letra.woff2', weight: '400', style: 'normal' as const };
    const store = createEditorStore({ ...createBlankDocument('Teste'), customFonts: [font] }, {});
    const s = () => store.getState();
    expect(s().doc.customFonts).toEqual([font]);
    // outras alterações à página não as perdem
    ops.setPage(s().ydoc, { ...s().doc.page, contentWidth: 900 });
    expect(s().doc.customFonts).toEqual([font]);
    const other = { ...font, family: 'Outra', src: 'https://exemplo/outra.woff2' };
    ops.addCustomFonts(s().ydoc, [font, other]);
    expect(s().doc.customFonts).toEqual([font, other]);
    s().undo();
    expect(s().doc.customFonts).toEqual([font]);
  });

  it('atualiza só os nós alterados (referências estáveis para o React.memo)', () => {
    const { s, section } = setup();
    const [a, b] = section().children;
    const before = s().doc.nodes[b];
    ops.setStyle(s().ydoc, [a], 'desktop', { fontSize: 30 });
    expect(s().doc.nodes[a].style.desktop.fontSize).toBe(30);
    expect(s().doc.nodes[b]).toBe(before);
  });

  it('o estilo de telemóvel sobrepõe-se e pode ser removido', () => {
    const { s, section } = setup();
    const [a] = section().children;
    ops.setStyle(s().ydoc, [a], 'mobile', { fontSize: 20 });
    expect(s().doc.nodes[a].style.mobile?.fontSize).toBe(20);
    ops.setStyle(s().ydoc, [a], 'mobile', { fontSize: undefined });
    expect(s().doc.nodes[a].style.mobile?.fontSize).toBeUndefined();
  });

  it('desfaz e refaz', () => {
    const { s, section } = setup();
    const [a] = section().children;
    const original = s().doc.nodes[a].style.desktop.fontSize;
    ops.setStyle(s().ydoc, [a], 'desktop', { fontSize: 99 });
    s().undoManager.stopCapturing();
    s().undo();
    expect(s().doc.nodes[a].style.desktop.fontSize).toBe(original);
    s().redo();
    expect(s().doc.nodes[a].style.desktop.fontSize).toBe(99);
  });

  it('operações agrupadas com transactLocal desfazem-se juntas (e não se perdem)', () => {
    const { s, section } = setup();
    const [a, b] = section().children;
    s().undoManager.stopCapturing();
    ops.transactLocal(s().ydoc, () => {
      ops.setStyle(s().ydoc, [a], 'desktop', { fontSize: 11 });
      ops.setStyle(s().ydoc, [b], 'desktop', { fontSize: 12 });
    });
    expect(s().canUndo).toBe(true);
    s().undo();
    expect(s().doc.nodes[a].style.desktop.fontSize).not.toBe(11);
    expect(s().doc.nodes[b].style.desktop.fontSize).not.toBe(12);
  });

  it('duplica com ids novos e passa um elemento a livre e de volta', () => {
    const { s, section } = setup();
    const [a] = section().children;
    const [copy] = ops.duplicateNodes(s().ydoc, s().doc, [a]);
    expect(copy).not.toBe(a);
    expect(section().children.indexOf(copy)).toBe(section().children.indexOf(a) + 1);

    ops.setPositionMode(s().ydoc, s().doc, copy, 'free', { x: 900, y: 50, w: 200, h: 40, sectionWidth: 1280 });
    const free = s().doc.nodes[copy];
    expect(free.position).toBe('free');
    expect(free.frame?.desktop.anchorX).toBe('right'); // estava na metade direita
    ops.setPositionMode(s().ydoc, s().doc, copy, 'flow');
    expect(s().doc.nodes[copy].frame).toBeUndefined();
    expect(validateStructure(s().doc)).toEqual([]);
  });

  it('agrupa irmãos num contentor', () => {
    const { s, section } = setup();
    const ids = [...section().children];
    const container = ops.groupIntoContainer(s().ydoc, s().doc, ids)!;
    expect(section().children).toEqual([container]);
    expect((s().doc.nodes[container] as NodeOf<'container'>).children).toEqual(ids);
    expect(validateStructure(s().doc)).toEqual([]);
  });

  it('o documento produzido passa a validação completa', () => {
    const { s } = setup();
    expect(() => migrateDocument(JSON.parse(JSON.stringify(s().doc)))).not.toThrow();
  });
});
