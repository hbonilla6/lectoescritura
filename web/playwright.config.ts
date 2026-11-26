import { defineConfig, devices } from '@playwright/test'

// BASE_URL permite probar otra dirección (p. ej. la versión publicada en :5300).
// Requiere el backend en :5223 con datos de demostración (scripts/sembrar_demo.py) y `npm run dev` en :5173.
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:5173', locale: 'es-SV', trace: 'retain-on-failure' },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    { name: 'escritorio', use: { viewport: { width: 1280, height: 800 } } },
  ],
})
