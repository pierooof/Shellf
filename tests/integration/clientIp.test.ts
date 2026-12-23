import request from 'supertest'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => vi.unstubAllEnvs())

/** Estado de dos peticiones seguidas, desde IP distintas, con un límite de una por IP. */
async function twoVisitors(header?: string) {
  vi.resetModules()
  vi.stubEnv('CLIENT_IP_HEADER', header)
  const { createApp } = await import('../../server/app.ts')
  const app = createApp({ sendMail: async () => {}, apiLimit: 1 })
  const hit = async (ip: string) => (await request(app).get('/api/me').set('X-Real-IP', ip)).status
  return [await hit('203.0.113.1'), await hit('203.0.113.2'), await hit('203.0.113.1')]
}

test('con CLIENT_IP_HEADER cada visitante tiene su propio límite', async () => {
  expect(await twoVisitors('x-real-ip')).toEqual([401, 401, 429])
})

test('sin CLIENT_IP_HEADER la cabecera se ignora y no sirve para saltarse el límite', async () => {
  expect(await twoVisitors()).toEqual([401, 429, 429])
})
