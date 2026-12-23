import { defineConfig } from 'vitest/config'
import { WORKERS } from './tests/databases.ts'

export default defineConfig({
  test: {
    include: ['tests/{unit,integration}/**/*.test.ts'],
    globalSetup: './tests/globalSetup.ts',
    setupFiles: './tests/setup.ts',
    maxWorkers: WORKERS,
    testTimeout: 15_000,
    env: {
      NODE_ENV: 'test',
      APP_URL: 'http://localhost:5173',
      JWT_SECRET: 'secreto-de-test-con-mas-de-32-caracteres',
      SMTP_URL: 'smtp://localhost:1025',
      MAIL_FROM: 'test@devvault.local',
    },
  },
})
