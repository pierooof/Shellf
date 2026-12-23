import { z } from 'zod'
import type { Resource, ResourceSummary, ResourceType } from './resource.ts'

export const MAX_COLLECTION_ITEMS = 100

const name = z.string().trim().min(1, 'Escribe un nombre').max(100, 'Máximo 100 caracteres')
const description = z.string().trim().max(1000, 'Máximo 1.000 caracteres')

export const createCollectionSchema = z.object({ name, description: description.default('') })
export const updateCollectionSchema = z
  .object({ name, description, visibility: z.enum(['PRIVATE', 'PUBLIC']) })
  .partial()
export const addItemSchema = z.object({ resourceId: z.uuid() })
export const orderItemsSchema = z.object({ resourceIds: z.array(z.uuid()).max(MAX_COLLECTION_ITEMS) })

export type CreateCollection = z.output<typeof createCollectionSchema>
export type UpdateCollection = z.output<typeof updateCollectionSchema>

export type CollectionSummary = {
  id: string
  name: string
  description: string
  visibility: 'PRIVATE' | 'PUBLIC'
  shareId: string | null
  /** Tipo de cada elemento, en orden. */
  types: ResourceType[]
  updatedAt: string
}
export type Collection = CollectionSummary & { items: ResourceSummary[] }
export type PublicItem = Pick<Resource, 'type' | 'title' | 'description' | 'content' | 'language' | 'url' | 'tags'>
export type PublicCollection = { name: string; description: string; updatedAt: string; items: PublicItem[] }
