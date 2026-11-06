// Catálogo de templates (admin), escolha de modelo (cliente) e entradas no painel.
import { BACKEND, api, tokenAdmin } from './support/ambiente';
import { test as base, esperarEditor, expect } from './support/fixtures';

/** Guarda o estado ativo/em revisão de todos os templates e repõe-no no fim. */
const test = base.extend<{ estadoTemplates: void; estadoEditor: number }>({
  estadoTemplates: async ({}, use) => {
    const token = await tokenAdmin();
    const antes: { id: number; ativo: boolean }[] = await api(token, 'GET', '/convites/admin/templates');
    await use();
    const depois: { id: number; ativo: boolean }[] = await api(token, 'GET', '/convites/admin/templates');
    const eraAtivo = new Map(antes.map((t) => [t.id, t.ativo]));
    for (const ativo of [true, false]) {
      const ids = depois.filter((t) => t.ativo !== ativo && eraAtivo.get(t.id) === ativo).map((t) => t.id);
      if (ids.length) await api(token, 'PATCH', '/convites/admin/templates', { ids, ativo });
    }
  },
  // o evento de teste tem o editor ativo (o teste confirma-o): volta a ficar ativo no fim
  estadoEditor: async ({ conviteCliente }, use) => {
    await use(conviteCliente.eventoId);
    await api(await tokenAdmin(), 'PUT', `/convites/evento/${conviteCliente.eventoId}/editor`, { ativo: true });
  },
});

test('admin: procura, ativa, pré-visualiza e desativa em lote', async ({ estadoTemplates, comoAdmin, comoCliente }) => {
  void estadoTemplates;
  const page = await comoAdmin({ caminho: '/admin/catalogo-convites' });
  const cartoes = page.locator('.cat-card');
  await expect(cartoes.first()).toBeVisible({ timeout: 30_000 });
  expect(await cartoes.count()).toBeGreaterThan(0);

  await page.click('.ed-seg button:has-text("Ativos")');
  const ativos = await cartoes.count();
  await page.click('.ed-seg button:has-text("Todos")');

  // procura e interruptor do cartão
  await page.fill('.cat-search input', 'Maresia');
  await expect(cartoes.first()).toBeVisible();
  const cartao = cartoes.first();
  const estavaAtivo = (await cartao.locator('.cat-status').textContent()) === 'Ativo';
  await cartao.locator('.ed-toggle').click();
  await expect(page.locator('.cat-toast')).toBeVisible();
  await expect(cartao.locator('.cat-status')).toHaveText(estavaAtivo ? 'Em revisão' : 'Ativo');

  // pré-visualização num telemóvel
  await cartao.locator('.cat-thumb').click();
  await expect(page.frameLocator('.cat-preview iframe').locator('.inv-root').first()).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press('Escape');

  // seleção em lote: desativa dois
  await page.fill('.cat-search input', '');
  await page.click('.ed-seg button:has-text("Ativos")');
  for (const i of [0, 1]) {
    await cartoes.nth(i).hover();
    await page.locator('.cat-card .cat-check input').nth(i).check();
  }
  await expect(page.locator('.cat-bulk strong')).toHaveText(/^2/);
  await page.click('.cat-bulk button:has-text("Desativar")');
  await page.waitForTimeout(800);
  await page.click('.ed-seg button:has-text("Ativos")');
  const ativosDepois = ativos - 2 + (estavaAtivo ? -1 : 1);
  await expect(cartoes).toHaveCount(ativosDepois);

  // o cliente vê só os ativos e abre a página de um modelo
  const cliente = await comoCliente();
  const daApi = await cliente.request.get(`${BACKEND}/api/convites/templates`).then((r) => r.json());
  expect(daApi).toHaveLength(ativosDepois);
  await cliente.goto(`/modelos/${daApi[0].id}/ver`);
  await expect(cliente.locator('.inv-root').first()).toBeVisible({ timeout: 30_000 });
});

test('a escolher o modelo, o cliente só vê os do pacote do seu evento', async ({ conviteCliente }) => {
  const daApi: { nome: string; tags: string[] }[] = await api(conviteCliente.token, 'GET', `/convites/templates?evento=${conviteCliente.eventoId}`);
  expect(daApi.length).toBeGreaterThan(0);
  const pacotes = new Set(daApi.map((t) => t.tags.find((x) => x.startsWith('pacote:'))));
  expect(pacotes.size, 'todos do mesmo pacote').toBe(1);
  const todos: unknown[] = await api(await tokenAdmin(), 'GET', `/convites/templates?evento=${conviteCliente.eventoId}`);
  expect(todos.length, 'a equipa vê o catálogo inteiro').toBeGreaterThanOrEqual(daApi.length);
});

test('admin: catálogo sem deslocamento horizontal no telemóvel', async ({ comoAdmin }) => {
  const page = await comoAdmin({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, caminho: '/admin/catalogo-convites' });
  await expect(page.locator('.cat-card').first()).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for (const [nome, opcoes] of [
  ['computador', { viewport: { width: 1280, height: 860 } }],
  ['telemóvel', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
] as const) {
  test(`cliente sem convite: escolha de modelo no ${nome}`, async ({ comoCliente }) => {
    const page = await comoCliente(opcoes);
    // finge que o evento ainda não tem convite para a escolha de modelo aparecer
    await page.route('**/api/convites/evento/*', async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const r = await route.fetch();
      await route.fulfill({ response: r, json: { ...(await r.json()), convite: null } });
    });
    await page.goto('/convite/editor');
    const cartoes = page.locator('.cat-card');
    await expect(cartoes.first()).toBeVisible({ timeout: 30_000 });
    expect(await cartoes.count()).toBeGreaterThanOrEqual(3);
    await cartoes.first().locator('button:has-text("Ver")').click();
    await expect(page.frameLocator('.cat-preview iframe').locator('.inv-root').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.cat-preview button:has-text("Usar este modelo")')).toBeVisible();
    if (opcoes.viewport.width < 500) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

test('o admin liga e desliga o editor e o painel do cliente acompanha', async ({ estadoEditor, comoAdmin, comoCliente }) => {
  // o cartão do admin está nos detalhes do evento (o do evento de teste: pode haver outros na lista)
  const admin = await comoAdmin({ caminho: '/admin' });
  await admin.locator('.sidebar531-item531:has-text("Eventos")').click();
  const linha = admin.locator('tr').filter({ has: admin.locator('td', { hasText: new RegExp(`^${estadoEditor}$`) }) });
  await linha.locator('button:has(svg[data-testid="ExpandMoreIcon"])').click();
  const cartao = admin.locator('.pce-card').first();
  await expect(cartao.locator('h3')).toHaveText('Convite no editor', { timeout: 30_000 });
  const interruptor = cartao.locator('.pce-switch');
  await expect(interruptor).toHaveAttribute('aria-checked', 'true');

  await interruptor.click();
  await expect(interruptor).toHaveAttribute('aria-checked', 'false');
  const cliente = await comoCliente({ caminho: '/dashboard' });
  await cliente.waitForTimeout(4000);
  await expect(cliente.locator('.pce-card')).toHaveCount(0);

  await interruptor.click();
  await expect(interruptor).toHaveAttribute('aria-checked', 'true');
  await cliente.reload();
  const cartaoCliente = cliente.locator('.dashboard-right-NewDashboard .pce-card');
  await expect(cartaoCliente.locator('h3')).toHaveText('Convite digital', { timeout: 30_000 });
  await cartaoCliente.locator('.pce-btn.primary').click();
  await cliente.waitForURL('**/convite/editor');
  await esperarEditor(cliente);
});
