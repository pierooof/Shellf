import type { RequestHandler } from 'express'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../../../shared/schemas/auth.ts'
import { config } from '../../config.ts'
import type { SendMail } from '../../lib/mailer.ts'
import { clearSessionCookie, readSession, setSessionCookie } from '../../middlewares/auth.ts'
import { parse } from '../../middlewares/validate.ts'
import { toUser } from '../profile/profile.service.ts'
import * as service from './auth.service.ts'

export const register: RequestHandler = async (req, res) => {
  const { user, session } = await service.register(parse(registerSchema, req.body))
  await setSessionCookie(res, session)
  res.status(201).json(toUser(user))
}

export const login: RequestHandler = async (req, res) => {
  const { user, session } = await service.login(parse(loginSchema, req.body))
  await setSessionCookie(res, session)
  res.json(toUser(user))
}

export const demoStatus: RequestHandler = (_req, res) => {
  res.json({ enabled: config.DEMO_ENABLED })
}

export const enterDemo: RequestHandler = async (_req, res) => {
  const { user, session } = await service.enterDemo()
  await setSessionCookie(res, session)
  res.json(toUser(user))
}

export const logout: RequestHandler = async (req, res) => {
  const session = await readSession(req)
  if (session) await service.logout(session.id, session.userId)
  clearSessionCookie(res)
  res.sendStatus(204)
}

export const forgotPassword =
  (sendMail: SendMail): RequestHandler =>
  (req, res) => {
    const { email } = parse(forgotPasswordSchema, req.body)
    // Sin esperar al envío: ni la respuesta ni su duración revelan si la cuenta existe.
    service.forgotPassword(email, sendMail).catch((error) => console.error('Fallo al enviar la recuperación', error))
    res.status(202).json({ message: 'Si existe una cuenta con ese email, recibirás un enlace.' })
  }

export const resetPassword: RequestHandler = async (req, res) => {
  const { token, password } = parse(resetPasswordSchema, req.body)
  await service.resetPassword(token, password)
  res.sendStatus(204)
}
