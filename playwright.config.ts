import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const url = `http://localhost:${PORT}`

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 12,
  reporter: 'list',
  use: { baseURL: url, locale: 'es-ES', trace: 'retain-on-failure' },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], permissions: ['clipboard-read', 'clipboard-write'] } },
    { name: 'móvil', use: { ...devices['Pixel 7'], permissions: ['clipboard-read', 'clipboard-write'] } },
  ],
  // Prueba el frontend compilado y servido por Express, con la CSP de producción.
  webServer: {
    command: 'vite build --logLevel error && prisma migrate deploy && tsx prisma/demo.ts && tsx tests/e2e/server.ts',
    url: `${url}/api/health`,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'production',
      PORT: String(PORT),
      APP_URL: url,
      DATABASE_URL: 'postgresql://shellf:shellf@localhost:5441/shellf_e2e',
      JWT_SECRET: 'secreto-de-e2e-con-mas-de-32-caracteres',
      SMTP_URL: 'smtp://localhost:1025',
      DEMO_ENABLED: 'true',
      MAIL_FROM: 'Shellf <e2e@shellf.local>',
    },
  },
})
