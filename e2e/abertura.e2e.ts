// Abertura em envelope, desenhada na página de desenvolvimento (dev/preview.html) como no convite publicado.
import { api, tokenAdmin } from './support/ambiente';
import { expect, test } from './support/fixtures';

const ENVELOPE = {
  kind: 'envelope', color: '#efe6d6', liner: '$primary', seal: '$accent',
  sealText: '{{protagonistas.iniciais}}', label: 'Para {{convidado.nome}}', textColor: '$text',
  background: { kind: 'color', color: '$background' },
};

// o convite publicado é só para telemóvel
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test('o convidado vê o envelope com o seu nome e abre-o com um toque', async ({ page, errosPagina }) => {
  page.on('pageerror', (e) => errosPagina.push(e.message));
  const [primeiro] = await api(await tokenAdmin(), 'GET', '/convites/admin/templates');
  const { documento } = await api(await tokenAdmin(), 'GET', `/convites/admin/templates/${primeiro.id}`);
  const doc = { ...documento, page: { ...documento.page, opening: ENVELOPE } };
  const render = (ctx: unknown) => page.evaluate(([d, c]) => (window as any).__renderInvite(d, c, 'live'), [doc, ctx] as const);

  await page.goto('/dev/preview.html');
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  let musica = 0;
  await page.exposeFunction('__musica', () => { musica++; });
  await page.evaluate(() => window.addEventListener('inv:open', () => (window as any).__musica()));

  await render({ convidado: { nome: 'Ana e Carlos' }, evento: { protagonistas: ['Maria', 'João'] } });
  const envelope = page.locator('.inv-opening');
  await expect(envelope.locator('.inv-env-label')).toHaveText('Para Ana e Carlos');
  await expect(envelope.locator('.inv-env-seal')).toHaveText('M & J');
  await envelope.click();
  await expect(envelope).toHaveClass(/inv-opening-opening/);
  await expect(envelope).toHaveCount(0, { timeout: 5_000 });
  expect(musica, 'a música começa no toque').toBe(1);

  // link sem convidado: sem legenda; abre também pelo teclado
  await render({ evento: { protagonistas: ['Maria', 'João'] } });
  await expect(envelope).toBeVisible();
  await expect(envelope.locator('.inv-env-label')).toHaveCount(0);
  await envelope.focus();
  await page.keyboard.press('Enter');
  await expect(envelope).toHaveCount(0, { timeout: 5_000 });
});
