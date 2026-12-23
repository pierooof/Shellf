import { z } from 'zod'

const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Escribe un email válido'))
const name = z.string().trim().min(1, 'Escribe tu nombre').max(80, 'Máximo 80 caracteres')
const newPassword = z.string().min(10, 'Mínimo 10 caracteres').max(128, 'Máximo 128 caracteres')
// Al entrar no se aplican las reglas de creación, solo un tope de tamaño.
const password = z.string().min(1, 'Escribe tu contraseña').max(128, 'Máximo 128 caracteres')

export const registerSchema = z.object({ email, name, password: newPassword })
export const loginSchema = z.object({ email, password })
export const forgotPasswordSchema = z.object({ email })
export const resetPasswordSchema = z.object({ token: z.string().min(1).max(100), password: newPassword })
export const updateProfileSchema = z.object({ name })
export const changePasswordSchema = z.object({ currentPassword: password, newPassword })
export const deleteAccountSchema = z.object({ password })

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type User = { id: string; email: string; name: string }
