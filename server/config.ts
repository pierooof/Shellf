import { z } from 'zod'

/** Valor de .env.example: es público, así que no protege nada fuera del equipo de desarrollo. */
const EXAMPLE_JWT_SECRET = 'solo-para-desarrollo-cambia-este-valor-ya'

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(3000),
    APP_URL: z.url({ protocol: /^https?$/ }),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(32, 'debe tener al menos 32 caracteres'),
    RESEND_API_KEY: z.string().min(1).optional(),
    SMTP_URL: z.string().min(1).optional(),
    MAIL_FROM: z.string().min(1),
    CLIENT_IP_HEADER: z.string().min(1).optional(),
    DEMO_ENABLED: z.stringbool().default(false),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  })
  .refine(
    ({ NODE_ENV, APP_URL }) => {
      const { protocol, hostname } = new URL(APP_URL)
      return NODE_ENV !== 'production' || protocol === 'https:' || hostname === 'localhost'
    },
    { path: ['APP_URL'], message: 'debe usar https en producción' },
  )
  .refine(
    ({ NODE_ENV, APP_URL, JWT_SECRET }) =>
      NODE_ENV !== 'production' || JWT_SECRET !== EXAMPLE_JWT_SECRET || new URL(APP_URL).hostname === 'localhost',
    { path: ['JWT_SECRET'], message: 'es el valor de ejemplo; genera uno con: openssl rand -base64 48' },
  )
  .refine(({ RESEND_API_KEY, SMTP_URL }) => RESEND_API_KEY || SMTP_URL, {
    path: ['RESEND_API_KEY'],
    message: 'define RESEND_API_KEY o SMTP_URL para enviar correos',
  })

const result = schema.safeParse(process.env)
if (!result.success) {
  const lines = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`)
  throw new Error(`Variables de entorno no válidas:\n${lines.join('\n')}`)
}

export const config = {
  ...result.data,
  appOrigin: new URL(result.data.APP_URL).origin,
  isHttps: result.data.APP_URL.startsWith('https:'),
}
