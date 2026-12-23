import request from 'supertest'
import { createApp } from '../../server/app.ts'
import { prisma } from '../../server/database/client.ts'

export const ORIGIN = 'http://localhost:5173'
export const PASSWORD = 'contraseña-larga-1'

export type Mail = { to: string; subject: string; text: string }
export const mails: Mail[] = []

export function makeApp(limits?: { authLimit?: number; apiLimit?: number }) {
  return createApp({
    sendMail: async (mail) => void mails.push(mail),
    authLimit: 10_000,
    apiLimit: 100_000,
    ...limits,
  })
}
export const app = makeApp()

export async function resetDb() {
  mails.length = 0
  await prisma.user.deleteMany()
}

export function client(target = app) {
  return request.agent(target).set('Origin', ORIGIN)
}

/** Registra un usuario y devuelve un cliente con su sesión. */
export async function signUp(email = 'ana@example.com', target = app) {
  const agent = client(target)
  await agent.post('/api/auth/register').send({ email, name: 'Ana', password: PASSWORD }).expect(201)
  return agent
}

export const snippet = (over: object = {}) => ({
  type: 'CODE',
  title: 'Debounce',
  content: 'export const debounce = () => {}',
  language: 'typescript',
  ...over,
})
export const bookmark = (over: object = {}) => ({
  type: 'BOOKMARK',
  title: 'MDN',
  url: 'https://developer.mozilla.org/',
  ...over,
})
