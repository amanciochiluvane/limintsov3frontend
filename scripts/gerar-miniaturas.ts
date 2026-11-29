// Gera as miniaturas dos templates do catálogo: desenha cada template num telemóvel (390×844),
// com os dados de exemplo, fotografa o primeiro ecrã e envia a imagem para o backend.
//
// Precisa do servidor de desenvolvimento do frontend (npx vite) e do backend a correr.
// Uso: LIMINTSO_ADMIN_USER=... LIMINTSO_ADMIN_PASSWORD=... npx tsx scripts/gerar-miniaturas.ts
//        [--api=http://localhost:4000] [--front=http://localhost:5173] [--todos] [--ids=1,2,3]
// Por omissão só trata os templates sem miniatura; --todos refaz todas.
import { chromium, type Page } from 'playwright';
import { sampleContext } from '../src/convite/documento/sample';

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const API = arg('api') ?? 'http://localhost:4000';
const FRONT = arg('front') ?? 'http://localhost:5173';
const ALL = process.argv.includes('--todos');
const ONLY = arg('ids')?.split(',').map(Number);
const PARALLEL = 4;
const VIEWPORT = { width: 390, height: 844 };

interface Template { id: number; nome: string; thumbnail_url: string | null }

async function login(): Promise<string> {
  const username = process.env.LIMINTSO_ADMIN_USER;
  const password = process.env.LIMINTSO_ADMIN_PASSWORD;
  if (!username || !password) throw new Error('Defina LIMINTSO_ADMIN_USER e LIMINTSO_ADMIN_PASSWORD');
  const r = await fetch(`${API}/api/admin/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }),
  });
  if (!r.ok) throw new Error(`Login de admin falhou (${r.status})`);
  return ((await r.json()) as { token: string }).token;
}

const withTimeout = <T>(promise: Promise<T>, ms: number, what: string): Promise<T> =>
  Promise.race([promise, new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${what}: mais de ${ms / 1000}s`)), ms))]);

async function openHarness(page: Page) {
  await page.goto(`${FRONT}/dev/preview.html`);
  await page.waitForFunction(() => document.body.dataset.ready === '1');
}

async function render(page: Page, doc: unknown, categoria: string | null): Promise<Buffer> {
  // a miniatura mostra o convite, não a abertura (envelope)
  await page.evaluate(([d, c]) => (window as unknown as { __renderInvite: (d: unknown, c: unknown, m: string, o: unknown) => void }).__renderInvite(d, c, 'preview', { noOpening: true }), [doc, sampleContext(categoria)] as const);
  // espera pelas fontes e pelas imagens do primeiro ecrã (no máximo 10 s: um ficheiro que nunca
  // responde não pode bloquear o resto), e um pouco pelas animações de entrada
  await page.evaluate(async () => {
    const limit = new Promise((r) => setTimeout(r, 10000));
    const imgs = [...document.images].filter((i) => i.getBoundingClientRect().top < window.innerHeight);
    // imagens de fundo (CSS) do primeiro ecrã: capas com fotografia
    const fundos = [...document.querySelectorAll<HTMLElement>('.inv-root *')]
      .filter((el) => el.getBoundingClientRect().top < window.innerHeight)
      .flatMap((el) => [...getComputedStyle(el).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]));
    await Promise.race([limit, Promise.all([
      document.fonts.ready,
      ...imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))),
      ...[...new Set(fundos)].map((src) => new Promise((r) => { const i = new Image(); i.onload = r; i.onerror = r; i.src = src; })),
    ])]);
  });
  await page.waitForTimeout(2500);
  return page.screenshot({ type: 'jpeg', quality: 80 });
}

async function main() {
  const token = await login();
  const auth = { Authorization: `Bearer ${token}`, Cookie: `admin_token=${token}` };
  const api = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const r = await fetch(`${API}/api/convites${path}`, { ...init, headers: { ...auth, ...init.headers } });
    if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
    return r.json() as Promise<T>;
  };

  const all = await api<Template[]>('/admin/templates');
  const todo = all.filter((t) => (ONLY ? ONLY.includes(t.id) : ALL || !t.thumbnail_url));
  console.log(`templates: ${all.length} | a gerar: ${todo.length}`);

  const browser = await chromium.launch();
  const failures: string[] = [];
  let done = 0;
  const worker = async () => {
    const page = await (await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1.5 })).newPage();
    await openHarness(page);
    for (let t = todo.shift(); t; t = todo.shift()) {
      try {
        const { documento, categoria } = await api<{ documento: unknown; categoria: string | null }>(`/admin/templates/${t.id}`);
        const jpeg = await withTimeout(render(page, documento, categoria), 45000, 'desenho');
        const form = new FormData();
        form.append('ficheiro', new Blob([new Uint8Array(jpeg)], { type: 'image/jpeg' }), `${t.id}.jpg`);
        await api(`/admin/templates/${t.id}/miniatura`, { method: 'POST', body: form });
        if (++done % 25 === 0) console.log(`  ${done} feitas`);
      } catch (e) {
        failures.push(`${t.id} ${t.nome}: ${(e as Error).message}`);
        await openHarness(page).catch(() => {}); // recomeça com a página limpa
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  await browser.close();
  console.log(`miniaturas geradas: ${done} | falhas: ${failures.length}`);
  for (const f of failures.slice(0, 20)) console.log('  falha:', f);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
