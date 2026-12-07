/* Playwright configuration: serves the app as static files and starts a local PeerJS broker for live-room tests. Run with `npm test` (see AGENTS.md). */
import { defineConfig, devices } from '@playwright/test';

const chrome = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {};

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:8765', ...chrome },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, ...chrome } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...chrome }, testMatch: /board|landing/ },
  ],
  webServer: [
    { command: 'python3 -m http.server 8765', url: 'http://localhost:8765', reuseExistingServer: true },
    { command: 'node tests/broker.mjs', url: 'http://127.0.0.1:9000', reuseExistingServer: true },
  ],
});
