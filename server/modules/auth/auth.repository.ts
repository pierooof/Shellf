import { prisma } from '../../database/client.ts'

export const findUserByEmail = (email: string) => prisma.user.findUnique({ where: { email } })
export const findUserById = (id: string) => prisma.user.findUnique({ where: { id } })
export const createUser = (data: { email: string; name: string; passwordHash: string }) => prisma.user.create({ data })

export const findActiveSession = (id: string, userId: string) =>
  prisma.session.findFirst({ where: { id, userId, expiresAt: { gt: new Date() } } })
export const deleteSession = (id: string, userId: string) => prisma.session.deleteMany({ where: { id, userId } })

/** Crea la sesión y aprovecha para borrar las caducadas del mismo usuario. */
export async function createSession(userId: string, expiresAt: Date) {
  await prisma.session.deleteMany({ where: { userId, expiresAt: { lte: new Date() } } })
  return prisma.session.create({ data: { userId, expiresAt } })
}

/** Guarda el token y descarta los anteriores del usuario: solo vale el último enlace. */
export const replaceResetToken = (userId: string, tokenHash: string, expiresAt: Date) =>
  prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId } }),
    prisma.passwordResetToken.create({ data: { tokenHash, userId, expiresAt } }),
  ])

/** Consume el token, cambia la contraseña y cierra todas las sesiones. Falla con P2025 si el token no vale. */
export const resetPassword = (tokenHash: string, passwordHash: string) =>
  prisma.$transaction(async (tx) => {
    const { userId } = await tx.passwordResetToken.delete({ where: { tokenHash, expiresAt: { gt: new Date() } } })
    await tx.user.update({ where: { id: userId }, data: { passwordHash } })
    await tx.session.deleteMany({ where: { userId } })
  })
