import type { User } from '../../../shared/schemas/auth.ts'
import { invalidField } from '../../lib/errors.ts'
import { hashPassword, verifyPassword } from '../../lib/password.ts'
import * as repo from './profile.repository.ts'

export const toUser = ({ id, email, name }: User): User => ({ id, email, name })

export const getProfile = async (userId: string) => toUser(await repo.findUser(userId))
export const updateProfile = async (userId: string, name: string) => toUser(await repo.updateName(userId, name))

export async function changePassword(userId: string, sessionId: string, current: string, next: string) {
  const user = await repo.findUser(userId)
  if (!(await verifyPassword(current, user.passwordHash))) {
    throw invalidField('currentPassword', 'La contraseña actual no es correcta')
  }
  await repo.updatePassword(userId, await hashPassword(next), sessionId)
}

export async function deleteAccount(userId: string, password: string) {
  const user = await repo.findUser(userId)
  if (!(await verifyPassword(password, user.passwordHash))) {
    throw invalidField('password', 'La contraseña no es correcta')
  }
  await repo.deleteUser(userId)
}
