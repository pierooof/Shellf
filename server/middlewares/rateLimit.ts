import { ipKeyGenerator, rateLimit, type Options } from 'express-rate-limit'
import { AppError } from '../lib/errors.ts'

// shortcut: contadores en memoria, válidos para una sola instancia; pasar a Redis si hay más.
const limiter = (options: Partial<Options>) =>
  rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: () => {
      throw new AppError(429, 'RATE_LIMITED', 'Demasiados intentos. Espera unos minutos.')
    },
    ...options,
  })

export const apiLimiter = (limit: number) => limiter({ windowMs: 60_000, limit })

/** Límite por IP y por email. Cada ruta crea el suyo: fallar el login no debe impedir recuperar la contraseña. */
export const authLimiter = (limit: number) => [
  limiter({ windowMs: 15 * 60_000, limit }),
  limiter({
    windowMs: 15 * 60_000,
    limit,
    keyGenerator: (req) => {
      const email: unknown = req.body?.email
      return typeof email === 'string' ? `email:${email.trim().toLowerCase()}` : ipKeyGenerator(req.ip ?? '')
    },
  }),
]
