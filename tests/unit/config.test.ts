import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// Se lee del archivo para que el test falle si el ejemplo cambia y config.ts no.
const example = readFileSync('.env.example', 'utf8').match(/^JWT_SECRET=(.+)$/m)![1]

const load = (appUrl: string, secret?: string) => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('APP_URL', appUrl)
  if (secret) vi.stubEnv('JWT_SECRET', secret)
  return import('../../server/config.ts')
}

beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllEnvs())

test('en producción no arranca con el JWT_SECRET de ejemplo', async () => {
  await expect(load('https://shellf.example.com', example)).rejects.toThrow('JWT_SECRET: es el valor de ejemplo')
})

test('en producción arranca con un secreto propio', async () => {
  await expect(load('https://shellf.example.com')).resolves.toBeDefined()
})

test('el secreto de ejemplo sirve para probar la imagen en localhost', async () => {
  await expect(load('http://localhost:3000', example)).resolves.toBeDefined()
})

test('la demo está apagada salvo que se encienda', async () => {
  expect((await load('https://shellf.example.com')).config.DEMO_ENABLED).toBe(false)
  vi.resetModules()
  vi.stubEnv('DEMO_ENABLED', 'true')
  expect((await load('https://shellf.example.com')).config.DEMO_ENABLED).toBe(true)
})
