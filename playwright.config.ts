import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  use: { baseURL: 'http://127.0.0.1:8124' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npx http-server . -a 127.0.0.1 -p 8124 -c-1 -s',
    url: 'http://127.0.0.1:8124',
  },
});
