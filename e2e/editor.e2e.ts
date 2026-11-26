// Edição no computador: inserir, estilo, secções, decorações, arrastar, desfazer, aparelhos.
import { api, tokenAdmin } from './support/ambiente';
import { esperarEditor, esperarGuardado, expect, test } from './support/fixtures';
import type { Page } from '@playwright/test';

async function abrirAdicionar(page: Page, separador: 'Elementos' | 'Secções' | 'Decorações') {
  if (!(await page.locator('.ed-panel .ed-tabs').count())) await page.locator('.ed-rail button:has-text("Adicionar")').click();
  await page.locator(`.ed-tabs button:has-text("${separador}")`).click();
}

test('inserir e estilizar um título, com gravação automática', async ({ conviteCliente, comoCliente }) => {
  const page = await comoCliente({ caminho: '/convite/editor' });
  await esperarEditor(page);
  const textos = page.locator('.ed-canvas .inv-text');
  const antes = await textos.count();

  await abrirAdicionar(page, 'Elementos');
  await page.locator('.ed-tile', { hasText: 'Título' }).click();
  await expect(textos).toHaveCount(antes + 1);
  await expect(page.locator('.ed-sel-box')).toHaveCount(1);

  await page.getByRole('button', { name: 'Estilo', exact: true }).click();
  const tamanho = page.locator('.ed-row', { hasText: 'Tamanho' }).locator('input').first();
  await tamanho.fill('56');
  await tamanho.press('Enter');
  const tamanhos = await textos.evaluateAll((els) => els.map((e) => getComputedStyle(e).fontSize));
  expect(tamanhos).toContain('56px');

  await esperarGuardado(page);
  expect(conviteCliente.conviteId).toBeGreaterThan(0);
});

test('secção pronta, decoração arrastada para a tela e desfazer', async ({ conviteCliente, comoCliente }) => {
  void conviteCliente;
  const page = await comoCliente({ caminho: '/convite/editor' });
  await esperarEditor(page);

  await abrirAdicionar(page, 'Secções');
  const contagens = page.locator('.ed-canvas .inv-countdown');
  const nContagens = await contagens.count();
  await page.locator('.ed-preset', { hasText: 'Contagem decrescente' }).click();
  await expect(contagens).toHaveCount(nContagens + 1);

  await abrirAdicionar(page, 'Decorações');
  const livres = page.locator('.ed-canvas [data-free]');
  const nLivres = await livres.count();
  const deco = (await page.locator('.ed-panel .ed-deco').first().boundingBox())!;
  const tela = (await page.locator('.ed-artboard').boundingBox())!;
  await page.mouse.move(deco.x + deco.width / 2, deco.y + deco.height / 2);
  await page.mouse.down();
  await page.mouse.move(tela.x + tela.width * 0.8, tela.y + 200, { steps: 12 });
  await page.mouse.up();
  await expect(livres).toHaveCount(nLivres + 1);

  // mover por arrasto e desfazer o movimento
  const caixa = (await page.locator('.ed-sel-box').first().boundingBox())!;
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await page.mouse.move(caixa.x + caixa.width / 2 - 120, caixa.y + caixa.height / 2 + 60, { steps: 10 });
  await page.mouse.up();
  const movida = (await page.locator('.ed-sel-box').first().boundingBox())!;
  expect(Math.abs(movida.x - (caixa.x - 120))).toBeLessThan(30);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => Math.abs((await page.locator('.ed-sel-box').first().boundingBox())!.x - caixa.x)).toBeLessThan(30);
});

test('a tela é sempre de telemóvel, sem escolher aparelho', async ({ comoCliente }) => {
  const page = await comoCliente({ caminho: '/convite/editor' });
  await esperarEditor(page);
  await expect.poll(() => page.locator('.ed-artboard').evaluate((el) => (el as HTMLElement).offsetWidth)).toBe(390);
  await expect(page.getByRole('radiogroup', { name: 'Aparelho' })).toHaveCount(0);
});

test('o convite publicado: QR no computador, versão de telemóvel no tablet', async ({ page, errosPagina }) => {
  page.on('pageerror', (e) => errosPagina.push(e.message));
  const [primeiro] = await api(await tokenAdmin(), 'GET', '/convites/admin/templates');
  const { documento } = await api(await tokenAdmin(), 'GET', `/convites/admin/templates/${primeiro.id}`);
  // sem a opção desktopLock no documento: o bloqueio já não depende dela
  const doc = { ...documento, page: { ...documento.page, desktopLock: undefined } };
  const abrir = async () => {
    await page.goto('/dev/preview.html');
    await page.waitForFunction(() => document.body.dataset.ready === '1');
    await page.evaluate((d) => (window as any).__renderInvite(d, {}, 'live', { noOpening: true }), doc);
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  await abrir();
  await expect(page.locator('.inv-desktop-lock')).toBeVisible();

  // ecrã estreito (como um tablet): sem bloqueio, numa coluna de telemóvel
  await page.setViewportSize({ width: 820, height: 1180 });
  await abrir();
  await expect(page.locator('.inv-desktop-lock')).toHaveCount(0);
  await expect.poll(() => page.locator('.inv-root').evaluate((el) => (el as HTMLElement).offsetWidth)).toBe(480);
  expect(errosPagina).toEqual([]);
});

test('decorações: categorias, procura sem acentos e cor do tema', async ({ conviteCliente, comoCliente }) => {
  void conviteCliente;
  const page = await comoCliente({ caminho: '/convite/editor' });
  await esperarEditor(page);
  await abrirAdicionar(page, 'Decorações');
  const decos = page.locator('.ed-panel .ed-deco');
  const total = await decos.count();
  expect(total).toBeGreaterThanOrEqual(75);

  await page.locator('.ed-deco-cats .ed-chip:has-text("Flores")').click();
  const flores = await decos.count();
  expect(flores).toBeGreaterThan(5);
  expect(flores).toBeLessThan(total);
  await page.locator('.ed-deco-cats .ed-chip:has-text("Todas")').click();

  const procura = page.locator('.ed-panel .ed-search input');
  await procura.fill('dress code');
  const titulos = await decos.evaluateAll((els) => els.map((e) => e.getAttribute('title')));
  expect(titulos).toEqual(expect.arrayContaining(['Vestido', 'Fato']));
  await procura.fill('alianca');
  expect(await decos.count()).toBeGreaterThanOrEqual(2);

  await procura.fill('Alianças');
  const inseridas = page.locator('.ed-canvas .inv-decoration');
  const antes = await inseridas.count();
  await page.locator('.ed-panel .ed-deco[title="Alianças"]').click();
  await expect(inseridas).toHaveCount(antes + 1);
  const usaTema = await inseridas.evaluateAll((els) => els.some((e) => e.innerHTML.includes('var(--inv-c-accent)')));
  expect(usaTema).toBe(true);
});

test('secções dos modelos: inserir uma e desfazer', async ({ conviteCliente, comoCliente }) => {
  void conviteCliente;
  const page = await comoCliente({ caminho: '/convite/editor' });
  await esperarEditor(page);
  await abrirAdicionar(page, 'Secções');
  await page.locator('.ed-seg-block button:has-text("Modelos")').click();
  const presets = page.locator('.ed-sections .ed-preset');
  await expect(presets.first()).toBeVisible({ timeout: 30_000 });

  const seccoes = page.locator('.ed-canvas .inv-section');
  const antes = await seccoes.count();
  await presets.nth(1).click();
  await expect(seccoes).toHaveCount(antes + 1);
  // a secção pode trazer tipos de letra próprios (um segundo passo no histórico)
  for (let i = 0; i < 3 && (await seccoes.count()) > antes; i++) {
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(500);
  }
  await expect(seccoes).toHaveCount(antes);
});
