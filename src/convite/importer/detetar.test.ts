import { describe, expect, it } from 'vitest';
import { analisarPagina, montarRascunho, type PaginaElementor } from './porLink';

let n = 0;
const w = (widgetType: string, settings: Record<string, unknown>) => ({ id: `w${(n++).toString(16).padStart(6, '0')}`, elType: 'widget', widgetType, settings, elements: [] });
const titulo = (t: string) => w('heading', { title: t });
const botao = (t: string, url = '') => w('button', { text: t, ...(url ? { link: { url } } : {}) });
const caixa = (id: string, ...elements: unknown[]) => ({ id, elType: 'container', settings: {}, elements });

const pagina = (): PaginaElementor => ({
  siteUrl: 'https://in.limintso.com', post: { id: 1, title: 'Telma &amp; Ernesto Wedding', slug: 't', modified: '' }, definicoes: null, kit: null, anexos: {}, fontes: {}, origem: 'copia',
  elementor: JSON.stringify([
    caixa('aaaaaa1', titulo('Telma &amp; Ernesto'), titulo('Oséias 2:19')),
    caixa('aaaaaa2', titulo('Convite'), caixa('bbbbbb0',
      caixa('bbbbbb1', titulo('Cerimónia Religiosa'), titulo('11H00'), titulo('Igreja da Polana'), botao('Mapa', 'https://maps.app.goo.gl/x')),
      caixa('bbbbbb2', titulo('Copo d’Água'), titulo('16H30'), titulo('Quinta das Flores'), botao('Mapa', 'https://maps.app.goo.gl/y')))),
    caixa('aaaaaa3', titulo('Presente'), botao('Em Monetário')),
  ]),
});

describe('deteção para a importação por link', () => {
  it('encontra o programa e não confunde versículos com horas', () => {
    const p = analisarPagina(pagina()).sugestoes.programa!;
    expect(p.momentos).toEqual(['Cerimónia Religiosa · 11H00', 'Copo d’Água · 16H30']);
    expect(p.config.em).toContain('bbbbbb0');
    expect(p.config.ordem).toEqual(['momento', 'hora', 'local', 'mapa']);
  });

  it('sugere os presentes e os nomes, sem títulos nem botões', () => {
    const s = analisarPagina(pagina()).sugestoes;
    expect(s.presentes?.config.botoes).toHaveLength(1);
    expect(s.nomes.fortes).toEqual(['Telma', 'Ernesto']);
    expect([...s.nomes.fortes, ...s.nomes.fracos]).not.toContain('Mapa');
  });

  it('liga ao painel e retira o que o pacote não inclui', () => {
    const a = analisarPagina(pagina());
    const base = { nome: 'T', nomes: ['Telma', 'Ernesto'], manter: new Set<string>(), copias: { mapa: {}, svgs: {}, falhas: [] }, blocos: { programa: a.sugestoes.programa!.config, presentes: a.sugestoes.presentes!.config } };
    const tipos = (sem: boolean) => Object.values(montarRascunho(a, { ...base, semPresentes: sem }).doc.nodes).map((x) => x.type);
    expect(tipos(false)).toEqual(expect.arrayContaining(['program', 'gifts']));
    expect(tipos(true)).not.toContain('gifts');
    const texto = JSON.stringify(montarRascunho(a, base).doc);
    expect(texto).not.toMatch(/Telma|Ernesto|Igreja da Polana/);
  });
});
