import { prisma } from '../../database/client.ts'

export const findUser = (userId: string) => prisma.user.findUniqueOrThrow({ where: { id: userId } })
export const updateName = (userId: string, name: string) =>
  prisma.user.update({ where: { id: userId }, data: { name } })
/** Las claves foráneas borran en cascada sesiones, recursos, etiquetas, categorías y colecciones. */
export const deleteUser = (userId: string) => prisma.user.deleteMany({ where: { id: userId } })

/** Cambia la contraseña y cierra las demás sesiones a la vez. */
export const updatePassword = (userId: string, passwordHash: string, keepSessionId: string) =>
  prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId, id: { not: keepSessionId } } }),
  ])
