import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const mail = { to: 'ana@example.com', subject: 'Hola', text: 'Texto' }

// config y mailer leen el entorno al importarse.
const loadMailer = () => import('../../server/lib/mailer.ts')

beforeEach(() => vi.resetModules())
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

test('con RESEND_API_KEY envía por HTTP, sin necesitar SMTP', async () => {
  vi.stubEnv('SMTP_URL', undefined)
  vi.stubEnv('RESEND_API_KEY', 're_test')
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ id: '1' }))
  vi.stubGlobal('fetch', fetch)

  await (await loadMailer()).sendMail(mail)

  const [url, init] = fetch.mock.calls[0]!
  expect(url).toBe('https://api.resend.com/emails')
  expect(init.method).toBe('POST')
  const headers = new Headers(init.headers)
  expect(headers.get('authorization')).toBe('Bearer re_test')
  expect(headers.get('content-type')).toBe('application/json')
  expect(headers.get('user-agent')).toBeTruthy()
  expect(JSON.parse(init.body as string)).toEqual({ from: 'test@shellf.local', ...mail })
})

test('un rechazo de Resend se convierte en error con su detalle', async () => {
  vi.stubEnv('RESEND_API_KEY', 're_test')
  vi.stubGlobal('fetch', async () => new Response('domain is not verified', { status: 403 }))

  await expect((await loadMailer()).sendMail(mail)).rejects.toThrow('403: domain is not verified')
})

test('sin SMTP_URL ni RESEND_API_KEY la app no arranca', async () => {
  vi.stubEnv('SMTP_URL', undefined)
  vi.stubEnv('RESEND_API_KEY', undefined)

  await expect(loadMailer()).rejects.toThrow('define RESEND_API_KEY o SMTP_URL')
})
