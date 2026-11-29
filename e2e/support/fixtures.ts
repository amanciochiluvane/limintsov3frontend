// Fixtures partilhadas: sessões de cliente e de admin, erros da página e reposição dos dados.
import { test as base, expect, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { BACKEND, api, tokenAdmin, tokenCliente } from './ambiente';

interface Abrir {
  (opcoes?: BrowserContextOptions & { caminho?: string }): Promise<Page>;
}

interface Fixtures {
  /** Abre uma página com a sessão do cliente de teste (cookie `token`). */
  comoCliente: Abrir;
  /** Abre uma página com a sessão de admin (cookie `admin_token`). */
  comoAdmin: Abrir;
  /** Erros de JavaScript das páginas abertas; o teste falha se houver algum. */
  errosPagina: string[];
  /** Evento do cliente de teste; o convite é guardado no início e reposto no fim. */
  conviteCliente: { eventoId: number; conviteId: number; token: string };
}

async function abrirPagina(browser: Browser, cookie: { name: string; value: string }, erros: string[], opcoes: BrowserContextOptions & { caminho?: string } = {}) {
  const { caminho, ...ctxOpts } = opcoes;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...ctxOpts });
  await ctx.addCookies([{ ...cookie, url: BACKEND }]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erros.push(e.message));
  if (caminho) await page.goto(caminho);
  return page;
}

/** Espera que o editor tenha acabado de carregar. */
export async function esperarEditor(page: Page) {
  await page.waitForSelector('.ed-app', { timeout: 30_000 });
  await page.waitForSelector('.ed-canvas .inv-root', { timeout: 30_000 });
}

/** Espera que as alterações em tempo real cheguem ao servidor. */
export async function esperarGuardado(page: Page) {
  await expect(page.locator('.ed-status')).toHaveClass(/\bsaved\b/, { timeout: 20_000 });
}

export const test = base.extend<Fixtures>({
  errosPagina: async ({}, use) => {
    const erros: string[] = [];
    await use(erros);
    expect(erros, 'erros de JavaScript nas páginas').toEqual([]);
  },

  comoCliente: async ({ browser, errosPagina }, use) => {
    const contextos: Page[] = [];
    await use(async (opcoes) => {
      const p = await abrirPagina(browser, { name: 'token', value: tokenCliente() }, errosPagina, opcoes);
      contextos.push(p);
      return p;
    });
    for (const p of contextos) await p.context().close();
  },

  comoAdmin: async ({ browser, errosPagina }, use) => {
    const token = await tokenAdmin();
    const contextos: Page[] = [];
    await use(async (opcoes) => {
      const p = await abrirPagina(browser, { name: 'admin_token', value: token }, errosPagina, opcoes);
      contextos.push(p);
      return p;
    });
    for (const p of contextos) await p.context().close();
  },

  conviteCliente: async ({ browser }, use) => {
    const token = tokenCliente();
    const me = await api(token, 'GET', '/auth/me');
    const eventoId = Number(me?.user?.evento_id);
    if (!eventoId) throw new Error('O utilizador de teste não tem evento');
    const antes = (await api(token, 'GET', `/convites/evento/${eventoId}`)).convite;
    if (!antes) throw new Error(`O evento ${eventoId} ainda não tem convite no editor`);

    await use({ eventoId, conviteId: antes.id, token });

    // fecha as páginas do teste, dá tempo à última gravação em tempo real
    // e repõe o documento se ficou diferente
    for (const ctx of browser.contexts()) await ctx.close();
    await new Promise((r) => setTimeout(r, 3_000));
    const depois = (await api(token, 'GET', `/convites/evento/${eventoId}`)).convite;
    if (JSON.stringify(depois.documento) !== JSON.stringify(antes.documento)) {
      await api(token, 'PUT', `/convites/${antes.id}/documento`, { documento: antes.documento, revisao: depois.revisao });
    }
  },
});

export { expect };
