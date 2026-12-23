import { execFileSync } from 'node:child_process'

export default function setup() {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: 'postgresql://devvault:devvault@localhost:5441/devvault_test' },
    stdio: 'pipe',
  })
}
