import {
  MAX_COLLECTION_ITEMS,
  type CreateCollection,
  type UpdateCollection,
} from '../../../shared/schemas/collection.ts'
import { isMissingRecord, isUniqueViolation } from '../../database/errors.ts'
import { AppError, notFound } from '../../lib/errors.ts'
import { randomToken } from '../../lib/token.ts'
import { listCollectionResources } from '../resources/resources.repository.ts'
import { toSummary } from '../resources/resources.service.ts'
import * as repo from './collections.repository.ts'

type Stored = NonNullable<Awaited<ReturnType<typeof repo.findCollection>>>

const toCollection = (c: Stored) => ({
  id: c.id,
  name: c.name,
  description: c.description,
  visibility: c.visibility,
  shareId: c.shareId,
  types: c.items.map((i) => i.resource.type),
  updatedAt: c.updatedAt,
})
const missing = () => notFound('Colección no encontrada')

export const listCollections = async (userId: string) => (await repo.listCollections(userId)).map(toCollection)
export const createCollection = async (userId: string, input: CreateCollection) =>
  toCollection(await repo.createCollection(userId, input))

export async function getCollection(userId: string, id: string) {
  const collection = await repo.findCollection(userId, id)
  if (!collection) throw missing()
  const items = await listCollectionResources(userId, id)
  return { ...toCollection(collection), items: items.map(toSummary) }
}

export async function updateCollection(userId: string, id: string, input: UpdateCollection) {
  const current = await repo.findCollection(userId, id)
  if (!current) throw missing()
  const { visibility = current.visibility } = input
  // Cada publicación estrena enlace: uno retirado no vuelve a funcionar.
  const shareId = visibility === 'PUBLIC' ? (current.shareId ?? randomToken(16)) : null
  return toCollection(await repo.updateCollection(userId, id, { ...input, visibility, shareId }))
}

export async function deleteCollection(userId: string, id: string) {
  const { count } = await repo.deleteCollection(userId, id)
  if (!count) throw missing()
}

export async function addItem(userId: string, id: string, resourceId: string) {
  let result: repo.AddResult
  try {
    result = await repo.addItem(userId, id, resourceId, MAX_COLLECTION_ITEMS)
  } catch (error) {
    if (isMissingRecord(error)) throw missing()
    if (isUniqueViolation(error)) throw new AppError(409, 'ALREADY_ADDED', 'Este recurso ya está en la colección.')
    throw error
  }
  if (result === 'resource-not-found') throw notFound()
  if (result === 'full') {
    throw new AppError(409, 'COLLECTION_FULL', `Una colección admite ${MAX_COLLECTION_ITEMS} elementos.`)
  }
}

export async function removeItem(userId: string, id: string, resourceId: string) {
  const { count } = await repo.removeItem(userId, id, resourceId)
  if (!count) throw notFound()
}

export async function orderItems(userId: string, id: string, resourceIds: string[]) {
  try {
    if (await repo.orderItems(userId, id, resourceIds)) return
  } catch (error) {
    throw isMissingRecord(error) ? missing() : error
  }
  throw new AppError(409, 'ORDER_CONFLICT', 'La colección ha cambiado. Vuelve a cargarla.')
}

/** Lista explícita de campos: todo lo que no figura aquí permanece privado. */
export async function getPublicCollection(shareId: string) {
  const collection = await repo.findPublicCollection(shareId)
  if (!collection) throw missing()
  return {
    name: collection.name,
    description: collection.description,
    updatedAt: collection.updatedAt,
    items: collection.items.map(({ resource: r }) => ({
      type: r.type,
      title: r.title,
      description: r.description,
      content: r.content,
      language: r.language,
      url: r.url,
      tags: r.tags.map((t) => t.name),
    })),
  }
}
