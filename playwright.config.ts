import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: {
    baseURL: 'http://127.0.0.1:3366',
    viewport: { width: 1140, height: 760 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        '--use-gl=angle',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    },
  },
  webServer: {
    command: 'npm run start -- -H 127.0.0.1 -p 3366',
    url: 'http://127.0.0.1:3366',
    reuseExistingServer: false,
    env: { STUDIO_DB_PATH: ':memory:', STUDIO_ORIGIN: 'http://127.0.0.1:3366' },
  },
})
