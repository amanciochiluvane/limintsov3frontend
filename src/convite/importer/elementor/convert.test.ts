import { describe, expect, it } from 'vitest';
import { hasDesignCss } from './convert';

describe('hasDesignCss', () => {
  it('ignora o CSS que só impede o deslocamento lateral (já é o comportamento do convite)', () => {
    expect(hasDesignCss('html, body {\n  max-width: 100%;\n  overflow-x: hidden;\n}')).toBe(false);
    expect(hasDesignCss(`/* GLOBAL */
html,
body { max-width: 100%; overflow-x: clip; }
@supports not (overflow: clip) { html, body { overflow-x: hidden; } }`)).toBe(false);
  });

  it('avisa quando há efeitos de desenho', () => {
    expect(hasDesignCss('html, body { overflow-x: hidden; }\n.pastel-fixed::before { content: ""; position: fixed; background: radial-gradient(red, blue); }')).toBe(true);
    expect(hasDesignCss('body { background: #640009 !important; }')).toBe(true);
  });
});
