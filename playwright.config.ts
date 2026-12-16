import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests/browser',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:5173' },
  webServer: [
    {
      command:
        'npx vite preview apps/web --outDir dist-public --host 127.0.0.1 --port 4176 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:4176',
    },
    {
      command: 'npm run dev:markets -- --port 5178 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:5178',
    },
    {
      command: 'npm run dev:binance -- --port 5177 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:5177',
    },
    {
      reuseExistingServer: !process.env.CI,
      command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:5173',
    },
    {
      command: 'npx vite preview apps/web --host 127.0.0.1 --port 4174 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:4174',
    },
    {
      command:
        'npx vite preview apps/web --outDir dist-demo --host 127.0.0.1 --port 4175 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:4175',
    },
  ],
})
