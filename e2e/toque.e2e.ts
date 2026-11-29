// Editor em ecrãs de toque: telemóvel (inserir, arrastar com o dedo, toque duplo, desfazer)
// e tablet na horizontal (nada sai do ecrã).
import { devices, type CDPSession, type Locator, type Page } from '@playwright/test';
import { esperarEditor, expect, test } from './support/fixtures';

/** Toques reais (touchstart/move/end) pelo protocolo do Chromium. */
function dedo(cdp: CDPSession) {
  const toque = (type: string, x = 0, y = 0) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] } as never);
  return {
    async tocar(x: number, y: number) { await toque('touchStart', x, y); await new Promise((r) => setTimeout(r, 50)); await toque('touchEnd'); },
    async arrastar(de: { x: number; y: number }, para: { x: number; y: number }, passos = 10) {
      await toque('touchStart', de.x, de.y);
      for (let i = 1; i <= passos; i++) {
        await toque('touchMove', de.x + ((para.x - de.x) * i) / passos, de.y + ((para.y - de.y) * i) / passos);
        await new Promise((r) => setTimeout(r, 16));
      }
      await toque('touchEnd');
    },
  };
}

async function centro(loc: Locator) {
  const b = (await loc.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function desfazerAte(page: Page, alvo: () => Promise<boolean>) {
  for (let i = 0; i < 4 && !(await alvo()); i++) {
    await page.locator('.ed-float-history button[aria-label="Desfazer"]').tap();
    await page.waitForTimeout(500);
  }
}

test.describe('telemóvel', () => {
  const { defaultBrowserType: _, ...pixel } = devices['Pixel 7'];

  test('inserir, arrastar, editar texto e desfazer com o dedo', async ({ conviteCliente, comoCliente }) => {
    void conviteCliente;
    const page = await comoCliente({ ...pixel, caminho: '/convite/editor' });
    await esperarEditor(page);
    const t = dedo(await page.context().newCDPSession(page));

    await expect(page.locator('.ed-float-history')).toBeVisible();
    await expect(page.locator('.ed-status')).toBeVisible();

    // um toque num elemento do painel insere-o e fecha o painel
    await page.locator('.ed-mobile-bar button:has-text("Adicionar")').tap();
    const textos = page.locator('.ed-canvas .inv-text');
    const antes = await textos.count();
    const titulo = page.locator('.ed-panel .ed-tile').filter({ hasText: /^Título$/ }).first();
    const c = await centro(titulo);
    await t.tocar(c.x, c.y);
    await expect(textos).toHaveCount(antes + 1);
    await expect(page.locator('.ed-panel')).toBeHidden();

    // arrastar uma decoração com o dedo e desfazer pelo botão flutuante
    const deco = page.locator('.ed-canvas .inv-decoration').first();
    if (await deco.count()) {
      await deco.scrollIntoViewIfNeeded();
      const d0 = (await deco.boundingBox())!;
      const dc = await centro(deco);
      await t.tocar(dc.x, dc.y);
      await page.waitForTimeout(300);
      await t.arrastar(dc, { x: dc.x + 60, y: dc.y + 80 });
      await expect.poll(async () => {
        const d1 = (await deco.boundingBox())!;
        return Math.abs(d1.x - d0.x - 60) < 15 && Math.abs(d1.y - d0.y - 80) < 15;
      }).toBe(true);
      await page.locator('.ed-float-history button[aria-label="Desfazer"]').tap();
      await expect.poll(async () => Math.abs((await deco.boundingBox())!.x - d0.x)).toBeLessThan(3);
    }

    // toque duplo num texto abre a edição na tela
    const txt = textos.first();
    await txt.scrollIntoViewIfNeeded();
    const tc = await centro(txt);
    await t.tocar(tc.x, tc.y);
    await page.waitForTimeout(120);
    await t.tocar(tc.x, tc.y);
    await expect(page.locator('[contenteditable="true"]')).toHaveCount(1);
    await page.keyboard.press('Escape');

    await page.locator('.ed-canvas').tap({ position: { x: 5, y: 5 } });
    await desfazerAte(page, async () => (await textos.count()) === antes);
    await expect(textos).toHaveCount(antes);
  });
});

test.describe('tablet na horizontal', () => {
  const { defaultBrowserType: _, ...ipad } = devices['iPad Mini landscape'];

  test('a barra superior e os painéis cabem no ecrã', async ({ conviteCliente, comoAdmin }) => {
    const page = await comoAdmin({ ...ipad, caminho: `/admin/convites/${conviteCliente.eventoId}` });
    await esperarEditor(page);
    const largura = page.viewportSize()!.width;
    const fora = await page.evaluate((w) =>
      [...document.querySelectorAll('.ed-top button, .ed-top input')]
        .filter((e) => (e as HTMLElement).offsetParent && e.getBoundingClientRect().right > w + 1)
        .map((e) => e.getAttribute('aria-label') || e.textContent), largura);
    expect(fora, 'botões da barra superior fora do ecrã').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura);
    expect((await page.locator('.ed-canvas').boundingBox())!.width).toBeGreaterThan(400);
  });
});
