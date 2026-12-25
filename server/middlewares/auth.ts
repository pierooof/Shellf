import type { CookieOptions, Request, RequestHandler, Response } from 'express'
import { DEMO_USER_ID } from '../../shared/demo.ts'
import { config } from '../config.ts'
import { AppError } from '../lib/errors.ts'
import { signSession, verifySession } from '../lib/token.ts'
import * as sessions from '../modules/auth/auth.repository.ts'

declare global {
  namespace Express {
    interface Request {
      userId: string
      sessionId: string
    }
  }
}

const COOKIE = config.isHttps ? '__Host-shellf_session' : 'shellf_session'
const options: CookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.isHttps, path: '/' }

export async function setSessionCookie(res: Response, session: { id: string; userId: string; expiresAt: Date }) {
  res.cookie(COOKIE, await signSession(session), { ...options, expires: session.expiresAt })
}
export const clearSessionCookie = (res: Response) => res.clearCookie(COOKIE, options)

/** Devuelve la sesión solo si el token es válido y su fila sigue existiendo. */
export async function readSession(req: Request) {
  const pair = req.headers.cookie?.split(';').find((c) => c.trim().startsWith(`${COOKIE}=`))
  const claims = pair && (await verifySession(pair.trim().slice(COOKIE.length + 1)))
  // Apagar la demo cierra también las sesiones que ya estaban abiertas.
  if (!claims || (claims.userId === DEMO_USER_ID && !config.DEMO_ENABLED)) return null
  return sessions.findActiveSession(claims.sessionId, claims.userId)
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const session = await readSession(req)
  if (!session) throw new AppError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar.')
  req.userId = session.userId
  req.sessionId = session.id
  next()
}
