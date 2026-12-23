import type { Prisma } from '../../../generated/prisma/client.ts'
import { prisma } from '../../database/client.ts'

const withTypes = {
  items: { select: { resource: { select: { type: true } } }, orderBy: { position: 'asc' } },
} satisfies Prisma.CollectionInclude

export const listCollections = (userId: string) =>
  prisma.collection.findMany({ where: { userId }, include: withTypes, orderBy: { updatedAt: 'desc' } })
export const findCollection = (userId: string, id: string) =>
  prisma.collection.findFirst({ where: { id, userId }, include: withTypes })
export const createCollection = (userId: string, data: { name: string; description: string }) =>
  prisma.collection.create({ data: { ...data, userId }, include: withTypes })
export const updateCollection = (userId: string, id: string, data: Prisma.CollectionUpdateInput) =>
  prisma.collection.update({ where: { id, userId }, data, include: withTypes })
export const deleteCollection = (userId: string, id: string) => prisma.collection.deleteMany({ where: { id, userId } })

export const findPublicCollection = (shareId: string) =>
  prisma.collection.findFirst({
    where: { shareId, visibility: 'PUBLIC' },
    include: {
      items: {
        orderBy: { position: 'asc' },
        select: { resource: { include: { tags: { orderBy: { name: 'asc' } } } } },
      },
    },
  })

/**
 * Comprueba el propietario y bloquea la colección hasta el final de la transacción, para que
 * añadir y ordenar a la vez no se pisen. Falla con P2025 si no existe o es de otro usuario.
 */
const lock = (tx: Prisma.TransactionClient, userId: string, id: string) =>
  tx.collection.update({ where: { id, userId }, data: { updatedAt: new Date() }, include: withTypes })

export type AddResult = 'added' | 'full' | 'resource-not-found'

export const addItem = (userId: string, collectionId: string, resourceId: string, max: number) =>
  prisma.$transaction(async (tx): Promise<AddResult> => {
    const collection = await lock(tx, userId, collectionId)
    if (!(await tx.resource.findFirst({ where: { id: resourceId, userId }, select: { id: true } }))) {
      return 'resource-not-found'
    }
    if (collection.items.length >= max) return 'full'
    const last = await tx.collectionItem.aggregate({ where: { collectionId }, _max: { position: true } })
    await tx.collectionItem.create({ data: { collectionId, resourceId, position: (last._max.position ?? -1) + 1 } })
    return 'added'
  })

export const removeItem = (userId: string, collectionId: string, resourceId: string) =>
  prisma.collectionItem.deleteMany({ where: { collectionId, resourceId, collection: { userId } } })

/** Devuelve false, sin cambiar nada, si la lista no contiene exactamente los elementos actuales. */
export const orderItems = (userId: string, collectionId: string, resourceIds: string[]) =>
  prisma.$transaction(async (tx) => {
    await lock(tx, userId, collectionId)
    const items = await tx.collectionItem.findMany({ where: { collectionId }, select: { resourceId: true } })
    const wanted = new Set(resourceIds)
    const same =
      wanted.size === resourceIds.length &&
      items.length === resourceIds.length &&
      items.every((i) => wanted.has(i.resourceId))
    if (!same) return false
    await tx.$executeRaw`
      UPDATE "CollectionItem" i SET "position" = o."position" - 1
      FROM unnest(${resourceIds}::uuid[]) WITH ORDINALITY AS o("resourceId", "position")
      WHERE i."collectionId" = ${collectionId}::uuid AND i."resourceId" = o."resourceId"`
    return true
  })
