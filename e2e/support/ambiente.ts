// Ambiente dos testes ponta a ponta: URLs, segredos do backend local e a guarda da réplica.
// Os testes mexem em dados reais (convite do evento de teste, estado dos templates), por isso
// só correm contra a réplica local; cada teste repõe o que alterou.
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));

export const BACKEND = process.env.E2E_BACKEND_URL ?? 'http://localhost:4000';
export const FRONTEND = process.env.E2E_FRONTEND_URL ?? 'http://localhost:5173';
export const BACKEND_DIR = process.env.E2E_BACKEND_DIR ?? path.resolve(aqui, '../../../backend');
/** Utilizador dono do evento de teste (na réplica, o 1 tem o editor ativo e um convite). */
export const USER_ID = Number(process.env.E2E_USER_ID ?? 1);
const BASES_PERMITIDAS = (process.env.E2E_DB_PERMITIDAS ?? 'limintso_dev').split(',');

function lerEnv(ficheiro: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const linha of readFileSync(ficheiro, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return env;
}

let cache: Record<string, string> | null = null;
export function envBackend(): Record<string, string> {
  if (cache) return cache;
  const ficheiro = path.join(BACKEND_DIR, '.env');
  if (!existsSync(ficheiro)) throw new Error(`Sem ${ficheiro}: indique a pasta do backend em E2E_BACKEND_DIR`);
  cache = lerEnv(ficheiro);
  return cache;
}

/** Recusa correr se o backend local não estiver ligado à réplica com as tarefas desligadas. */
export function garantirReplica() {
  const env = envBackend();
  if (!BASES_PERMITIDAS.includes(env.DB_NAME)) {
    throw new Error(`Testes e2e recusados: o backend usa a base "${env.DB_NAME}" (permitidas: ${BASES_PERMITIDAS.join(', ')})`);
  }
  if (env.DISABLE_JOBS !== 'true') throw new Error('Testes e2e recusados: o backend tem de correr com DISABLE_JOBS=true');
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString('base64url');

/** JWT HS256 igual ao que o backend emite no login do cliente. */
export function tokenCliente(userId = USER_ID): string {
  const agora = Math.floor(Date.now() / 1000);
  const corpo = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' +
    b64url(JSON.stringify({ userId, email: 'e2e@limintso.test', isEventManager: false, iat: agora, exp: agora + 3600 }));
  return `${corpo}.${createHmac('sha256', envBackend().JWT_SECRET).update(corpo).digest('base64url')}`;
}

let adminCache: string | null = null;
export async function tokenAdmin(): Promise<string> {
  if (adminCache) return adminCache;
  const env = envBackend();
  const r = await fetch(`${BACKEND}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD }),
  });
  if (!r.ok) throw new Error(`Login de admin falhou (${r.status})`);
  adminCache = (await r.json()).token as string;
  return adminCache;
}

/** Pedido JSON ao backend com o token dado (cliente por Bearer; admin pelo cookie `admin_token`). */
export async function api<T = any>(token: string, metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const auth: Record<string, string> = token === adminCache ? { Cookie: `admin_token=${token}` } : { Authorization: `Bearer ${token}` };
  const r = await fetch(`${BACKEND}/api${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...auth },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!r.ok) throw new Error(`${metodo} ${caminho}: ${r.status} ${await r.text()}`);
  return r.json() as Promise<T>;
}
