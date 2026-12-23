import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/{unit,integration}/**/*.test.ts'],
    globalSetup: './tests/globalSetup.ts',
    // Los tests de integración comparten una base de datos.
    fileParallelism: false,
    testTimeout: 15_000,
    env: {
      NODE_ENV: 'test',
      APP_URL: 'http://localhost:5173',
      DATABASE_URL: 'postgresql://devvault:devvault@localhost:5441/devvault_test',
      JWT_SECRET: 'secreto-de-test-con-mas-de-32-caracteres',
      SMTP_URL: 'smtp://localhost:1025',
      MAIL_FROM: 'test@devvault.local',
    },
  },
})
