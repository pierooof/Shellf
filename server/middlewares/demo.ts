import type { RequestHandler } from 'express'
import { DEMO_USER_ID } from '../../shared/demo.ts'
import { AppError } from '../lib/errors.ts'
import { readSession } from './auth.ts'
import { SAFE } from './origin.ts'

const ALLOWED = new Set(['/auth/logout', '/auth/demo'])

/** Va antes que todas las rutas: una escritura nueva queda bloqueada en la demo sin tener que acordarse. */
export const demoReadOnly: RequestHandler = async (req, _res, next) => {
  if (!SAFE.has(req.method) && !ALLOWED.has(req.path) && (await readSession(req))?.userId === DEMO_USER_ID) {
    throw new AppError(403, 'DEMO_READ_ONLY', 'La demo es de solo lectura.')
  }
  next()
}
