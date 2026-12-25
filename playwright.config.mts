import { randomBytes } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

/**
 * Tests de bout en bout, dans de vrais moteurs de navigateur, sur le dossier fictif (mode
 * démonstration) : le portail de la Ville n'est jamais contacté.
 *
 * `next dev` et non `next start` : en production, le cookie de session est `Secure`, et WebKit
 * le refuse en http, même sur localhost.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    locale: 'fr-CA',
    timezoneId: 'America/Toronto',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'ordinateur-chrome',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    { name: 'android-chrome', use: devices['Pixel 7'] },
    {
      name: 'ordinateur-safari',
      use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } },
    },
    { name: 'iphone-safari', use: devices['iPhone 14'] },
    { name: 'iphone-paysage-safari', use: devices['iPhone 14 landscape'] },
  ],
  webServer: {
    command: `npx next dev --turbopack -p ${String(PORT)}`,
    url: `http://localhost:${String(PORT)}/compte/connexion`,
    timeout: 120_000,
    env: {
      LEVIS_DEMO: '1',
      LEVIS_SESSION_SECRET: randomBytes(32).toString('hex'),
      // Prioritaires sur .env.local : ni base du catalogue, ni service externe.
      DATABASE_URL: '',
      DATABASE_INJECTION_URL: '',
      GOOGLE_BOOKS_API_KEY: '',
    },
  },
});
