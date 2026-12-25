import type { RequestHandler } from 'express'
import { config } from '../config.ts'
import { AppError } from '../lib/errors.ts'

export const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

/** Defensa CSRF, además de SameSite: toda escritura debe venir de la propia app. */
export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  if (!SAFE.has(req.method) && req.get('origin') !== config.appOrigin) {
    throw new AppError(403, 'BAD_ORIGIN', 'Origen no permitido.')
  }
  next()
}
