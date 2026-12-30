import { join } from 'node:path';
import { env } from 'node:process';
import { defineConfig, devices } from '@playwright/test';

const PORT = Number.parseInt(env.PLAYWRIGHT_STORYBOOK_PORT ?? '6006', 10);
const localBaseURL = `http://127.0.0.1:${PORT}`;
const hasCustomBaseURL = Boolean(env.PLAYWRIGHT_BASE_URL);
const baseURL = env.PLAYWRIGHT_BASE_URL ?? localBaseURL;
const localWorkers = env.PLAYWRIGHT_CROSS_BROWSER ? 2 : undefined;
const storybookStaticDir = '../storybook/storybook-static';
const serveConfig = join(import.meta.dirname, 'serve.json');
const serveCommand = `pnpm exec serve -c "${serveConfig}" -l tcp://127.0.0.1:${PORT} ${storybookStaticDir}`;

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  fullyParallel: true,
  forbidOnly: Boolean(env.CI),
  retries: env.CI ? 2 : 0,
  workers: env.CI ? 1 : localWorkers,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    ...(env.PLAYWRIGHT_CROSS_BROWSER === '1'
      ? [
          {
            name: 'firefox',
            use: devices['Desktop Firefox'],
            grep: /@regression/,
          },
          {
            name: 'webkit',
            use: devices['Desktop Safari'],
            grep: /@regression/,
          },
        ]
      : []),
  ],
  webServer: hasCustomBaseURL
    ? undefined
    : {
        command: serveCommand,
        url: localBaseURL,
        reuseExistingServer: !env.CI,
        timeout: 120_000,
      },
});
