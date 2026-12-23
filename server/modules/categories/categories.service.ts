import { isMissingRecord, isUniqueViolation } from '../../database/errors.ts'
import { AppError, notFound } from '../../lib/errors.ts'
import * as repo from './categories.repository.ts'

const toCategory = ({ id, name, _count }: Awaited<ReturnType<typeof repo.createCategory>>) => ({
  id,
  name,
  count: _count.resources,
})

async function save(write: ReturnType<typeof repo.createCategory>) {
  try {
    return toCategory(await write)
  } catch (error) {
    if (isMissingRecord(error)) throw notFound('Categoría no encontrada')
    if (!isUniqueViolation(error)) throw error
    const message = 'Ya tienes una categoría con este nombre'
    throw new AppError(409, 'DUPLICATE_NAME', message, { fields: { name: message } })
  }
}

export const listCategories = async (userId: string) => (await repo.listCategories(userId)).map(toCategory)
export const createCategory = (userId: string, name: string) => save(repo.createCategory(userId, name))
export const renameCategory = (userId: string, id: string, name: string) => save(repo.renameCategory(userId, id, name))

export async function deleteCategory(userId: string, id: string) {
  const { count } = await repo.deleteCategory(userId, id)
  if (!count) throw notFound('Categoría no encontrada')
}
