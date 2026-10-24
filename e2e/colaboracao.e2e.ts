// Edição em tempo real: cliente e admin no mesmo convite.
import type { Page } from '@playwright/test';
import { api } from './support/ambiente';
import { esperarEditor, esperarGuardado, expect, test } from './support/fixtures';

const titulo = (p: Page) => p.locator('input[aria-label="Nome do convite"]');

test('cliente e admin editam o mesmo convite ao mesmo tempo', async ({ conviteCliente, comoCliente, comoAdmin }) => {
  const cliente = await comoCliente({ caminho: '/convite/editor' });
  const admin = await comoAdmin({ caminho: `/admin/convites/${conviteCliente.eventoId}` });
  await esperarEditor(cliente);
  await esperarEditor(admin);

  // presença: cada um vê o outro
  await expect(admin.locator('.ed-peer').first()).toBeVisible();
  await expect(cliente.locator('.ed-peer[title^="Equipa Limintso"]')).toBeVisible();

  // a seleção do cliente aparece ao admin, com o nome
  await cliente.locator('.ed-canvas .inv-text').first().click();
  await expect(admin.locator('.ed-peer-box .ed-peer-tag').first()).toBeVisible();

  // o admin muda o título e o cliente vê
  const original = await titulo(admin).inputValue();
  const mudado = `${original} (teste)`;
  await titulo(admin).fill(mudado);
  await titulo(admin).press('Enter');
  await expect(titulo(cliente)).toHaveValue(mudado);
  await esperarGuardado(admin);

  // desfazer no cliente não mexe na alteração do admin
  await cliente.keyboard.press('Escape');
  await cliente.keyboard.press('Control+z');
  await cliente.waitForTimeout(800);
  await expect(titulo(cliente)).toHaveValue(mudado);

  // o admin desfaz a sua e o cliente vê o original
  await admin.locator('.ed-canvas').click({ position: { x: 5, y: 5 } });
  await admin.keyboard.press('Control+z');
  await expect(titulo(cliente)).toHaveValue(original);
  await esperarGuardado(admin);
  await expect.poll(async () => (await api(conviteCliente.token, 'GET', `/convites/evento/${conviteCliente.eventoId}`)).convite.documento.meta.title, { timeout: 15_000 }).toBe(original);
});

test('uma gravação pela API avisa os editores abertos para recarregar', async ({ conviteCliente, comoCliente }) => {
  const cliente = await comoCliente({ caminho: '/convite/editor' });
  await esperarEditor(cliente);
  await esperarGuardado(cliente);

  const { convite } = await api(conviteCliente.token, 'GET', `/convites/evento/${conviteCliente.eventoId}`);
  await api(conviteCliente.token, 'PUT', `/convites/${convite.id}/documento`, { documento: convite.documento, revisao: convite.revisao });
  await expect(cliente.getByText('foi atualizado noutro lado')).toBeVisible();

  await cliente.reload();
  await esperarEditor(cliente);
  await esperarGuardado(cliente);
});
