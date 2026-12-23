import { prisma } from '../../database/client.ts'

const withCount = { select: { id: true, name: true, _count: { select: { resources: true } } } } as const

export const listCategories = (userId: string) =>
  prisma.category.findMany({ where: { userId }, orderBy: { name: 'asc' }, ...withCount })
export const findCategory = (userId: string, id: string) => prisma.category.findFirst({ where: { id, userId } })
export const createCategory = (userId: string, name: string) =>
  prisma.category.create({ data: { userId, name }, ...withCount })
export const renameCategory = (userId: string, id: string, name: string) =>
  prisma.category.update({ where: { id, userId }, data: { name }, ...withCount })
export const deleteCategory = (userId: string, id: string) => prisma.category.deleteMany({ where: { id, userId } })
