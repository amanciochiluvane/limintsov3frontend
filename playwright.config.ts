// Testes ponta a ponta do editor de convites (npm run test:e2e).
// Precisam do backend local na réplica (limintso_dev, DISABLE_JOBS=true) e do Vite;
// se não estiverem a correr, são arrancados aqui.
import { defineConfig } from '@playwright/test';
import { BACKEND, BACKEND_DIR, FRONTEND, garantirReplica } from './e2e/support/ambiente';

garantirReplica();

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  // os testes partilham o convite do evento de teste: um de cada vez
  workers: 1,
  fullyParallel: false,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-relatorio' }]],
  outputDir: 'e2e-resultados',
  use: {
    baseURL: FRONTEND,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node server.js',
      cwd: BACKEND_DIR,
      // responde 401 sem sessão: chega para saber que está de pé
      url: `${BACKEND}/api/convites/templates`,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npx vite --port 5173 --strictPort',
      url: FRONTEND,
      reuseExistingServer: true,
      timeout: 60_000,
      env: { VITE_APP_BACKEND_URL: BACKEND, VITE_APP_FRONTEND_URL: FRONTEND },
    },
  ],
});
