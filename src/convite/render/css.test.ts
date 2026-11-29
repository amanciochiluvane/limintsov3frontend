import { describe, expect, it } from 'vitest';
import { createBlankDocument } from '../documento/factory';
import { documentCss, nodeClass } from './css';

describe('CSS do documento', () => {
  it('esconder no computador não esconde no tablet nem no telemóvel', () => {
    const doc = createBlankDocument();
    const id = doc.root[0];
    doc.nodes[id].style = { desktop: { hidden: true }, mobile: { hidden: false } };
    const css = documentCss(doc);
    const rule = (range: string) => new RegExp(`@container inv ${range.replace(/[()]/g, '\\$&')}\\{[^}]*${nodeClass(id)}`);
    expect(css).toMatch(rule('(min-width:1025px)'));
    // o tablet herda do computador (escondido); o telemóvel mostra
    expect(css).toMatch(rule('(min-width:768px) and (max-width:1024px)'));
    expect(css).not.toMatch(rule('(max-width:767px)'));
  });

  it('esconder só no telemóvel', () => {
    const doc = createBlankDocument();
    const id = doc.root[0];
    doc.nodes[id].style = { desktop: {}, mobile: { hidden: true } };
    const css = documentCss(doc);
    expect(css).toContain(`@container inv (max-width:767px){.inv-root .${nodeClass(id)}{display:none!important}}`);
    expect(css).not.toContain('(min-width:1025px)');
  });
});
