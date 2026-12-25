import type { LoginInput, RegisterInput } from '../../../shared/schemas/auth.ts'
import { DEMO_USER_ID } from '../../../shared/demo.ts'
import { config } from '../../config.ts'
import { isMissingRecord, isUniqueViolation } from '../../database/errors.ts'
import { AppError, notFound } from '../../lib/errors.ts'
import type { SendMail } from '../../lib/mailer.ts'
import { hashPassword, verifyPassword } from '../../lib/password.ts'
import { randomToken, sha256 } from '../../lib/token.ts'
import * as repo from './auth.repository.ts'

const SESSION_MS = 7 * 24 * 60 * 60_000
const RESET_MS = 30 * 60_000

const startSession = (userId: string) => repo.createSession(userId, new Date(Date.now() + SESSION_MS))

export async function register({ email, name, password }: RegisterInput) {
  const passwordHash = await hashPassword(password)
  try {
    const user = await repo.createUser({ email, name, passwordHash })
    return { user, session: await startSession(user.id) }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const message = 'Ya existe una cuenta con este email'
    throw new AppError(409, 'EMAIL_TAKEN', message, { fields: { email: message } })
  }
}

export async function login({ email, password }: LoginInput) {
  const user = await repo.findUserByEmail(email)
  const valid = await verifyPassword(password, user?.passwordHash ?? null)
  if (!user || !valid) throw new AppError(401, 'BAD_CREDENTIALS', 'Email o contraseña incorrectos.')
  return { user, session: await startSession(user.id) }
}

/** La demo no tiene contraseña que pedir: basta con que esté encendida y sus datos creados. */
export async function enterDemo() {
  const user = config.DEMO_ENABLED && (await repo.findUserById(DEMO_USER_ID))
  if (!user) throw notFound('La demo no está disponible')
  return { user, session: await startSession(user.id) }
}

export const logout = repo.deleteSession

export async function forgotPassword(email: string, sendMail: SendMail) {
  const user = await repo.findUserByEmail(email)
  if (!user) return
  const token = randomToken(32)
  await repo.replaceResetToken(user.id, sha256(token), new Date(Date.now() + RESET_MS))
  // El token va en el fragmento para que no llegue a los registros de ningún servidor.
  await sendMail({
    to: user.email,
    subject: 'Restablece tu contraseña de Shellf',
    text: `Hola, ${user.name}:\n\nAbre este enlace para elegir una contraseña nueva. Caduca en 30 minutos.\n\n${config.appOrigin}/reset-password#${token}\n\nSi no lo has pedido tú, ignora este mensaje.`,
  })
}

export async function resetPassword(token: string, password: string) {
  const passwordHash = await hashPassword(password)
  try {
    await repo.resetPassword(sha256(token), passwordHash)
  } catch (error) {
    if (!isMissingRecord(error)) throw error
    throw new AppError(400, 'INVALID_TOKEN', 'El enlace no es válido o ha caducado. Pide uno nuevo.')
  }
}
