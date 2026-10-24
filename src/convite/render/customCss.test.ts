import { describe, expect, it } from 'vitest';
import { cleanClassName, scopeCss, scopeSelector } from './customCss';

describe('scopeSelector', () => {
  it('prende os seletores ao convite', () => {
    expect(scopeSelector('.lim-card, h2 > span', '.inv-root')).toBe('.inv-root .lim-card,.inv-root h2 > span');
  });
  it('html, body, :root e selector passam a ser o convite', () => {
    expect(scopeSelector('html, body', '.inv-root')).toBe('.inv-root,.inv-root');
    expect(scopeSelector(':root', '.inv-root')).toBe('.inv-root');
    expect(scopeSelector('selector .x', '.lx-1')).toBe('.lx-1 .x');
    expect(scopeSelector('body.elementor-page::before', '.inv-root')).toBe('.inv-root::before');
    expect(scopeSelector('html body .x', '.inv-root')).toBe('.inv-root .x');
  });
  it('não confunde classes começadas por "body"', () => {
    expect(scopeSelector('.body-text', '.inv-root')).toBe('.inv-root .body-text');
    expect(scopeSelector('bodyx', '.inv-root')).toBe('.inv-root bodyx');
  });
});

describe('scopeCss', () => {
  it('mantém @media e @keyframes', () => {
    const css = '@media (max-width: 600px) { .a { color: red } } @keyframes pulse { 50% { opacity: .5 } }';
    expect(scopeCss(css)).toBe('@media (max-width: 600px){.inv-root .a{color: red}}@keyframes pulse{ 50% { opacity: .5 } }');
  });
  it('retira @import, comentários e valores perigosos', () => {
    const css = "@import url('https://x/y.css'); /* nota */ .a { background: url(http://x/i.png); color: blue; width: expression(alert(1)) } .b { background: url('https://x/i.png') }";
    expect(scopeCss(css)).toBe(".inv-root .a{color: blue}.inv-root .b{background: url('https://x/i.png')}");
  });
  it('não deixa fechar a tag style', () => {
    expect(scopeCss('.a{color:red}</style><script>alert(1)</script>')).not.toMatch(/<|script>/);
  });
  it('blocos por fechar não estragam o resto da página', () => {
    expect(scopeCss('.a{color:red} .b{color:blue')).toBe('.inv-root .a{color:red}');
  });
  it('separadores dentro de parênteses e aspas não partem a declaração', () => {
    expect(scopeCss('.a{background: linear-gradient(90deg, #fff 0%, #000 100%); content: "a;b"}'))
      .toBe('.inv-root .a{background: linear-gradient(90deg, #fff 0%, #000 100%);content: "a;b"}');
  });
});

describe('cleanClassName', () => {
  it('só aceita nomes de classe válidos', () => {
    expect(cleanClassName(' lim-card  "x" great-btn 1abc ')).toBe('lim-card great-btn');
  });
});
