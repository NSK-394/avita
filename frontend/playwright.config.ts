import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.spec\.ts/,
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'msedge',
    headless: true,
  },
  webServer: {
    command: 'npm run preview -- --port 5173 --host localhost',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 20_000,
  },
});
