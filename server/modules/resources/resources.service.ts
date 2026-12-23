import type { CreateResource, ListResources, UpdateResource } from '../../../shared/schemas/resource.ts'
import { isMissingRecord, isUniqueViolation } from '../../database/errors.ts'
import { AppError, invalidField, notFound } from '../../lib/errors.ts'
import { normalizeUrl } from '../../lib/normalizeUrl.ts'
import { findCategory } from '../categories/categories.repository.ts'
import * as repo from './resources.repository.ts'

type Stored = NonNullable<Awaited<ReturnType<typeof repo.findResource>>>
type Base = Omit<Stored, 'content' | 'items'>

const toBase = (r: Base) => ({
  id: r.id,
  type: r.type,
  title: r.title,
  description: r.description,
  isFavorite: r.isFavorite,
  language: r.language,
  url: r.url,
  category: r.category,
  tags: r.tags.map((t) => t.name),
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
})
export const toSummary = ({ preview, ...r }: Base & { preview: string | null }) => ({ ...toBase(r), preview })
const toDetail = (r: Stored) => ({
  ...toBase(r),
  content: r.content,
  collections: r.items.map((i) => i.collection),
})

export async function listResources(userId: string, filters: ListResources) {
  const terms = [...new Set(filters.q.split(/\s+/).filter(Boolean))].slice(0, 8)
  const { items, total } = await repo.searchResources(userId, filters, terms)
  return {
    items: items.map(toSummary),
    total,
    page: filters.page,
    limit: filters.limit,
  }
}

export async function getResource(userId: string, id: string) {
  const resource = await repo.findResource(userId, id)
  if (!resource) throw notFound()
  return toDetail(resource)
}

async function assertOwnCategory(userId: string, categoryId?: string | null) {
  if (categoryId && !(await findCategory(userId, categoryId))) {
    throw invalidField('categoryId', 'La categoría no existe')
  }
}

/** Ejecuta una escritura y traduce el choque con UNIQUE(userId, urlKey) al enlace ya guardado. */
async function detectDuplicate<T>(userId: string, urlKey: string | undefined, write: () => Promise<T>) {
  try {
    return await write()
  } catch (error) {
    if (!urlKey || !isUniqueViolation(error)) throw error
    const existing = await repo.findByUrlKey(userId, urlKey)
    throw new AppError(409, 'DUPLICATE_URL', 'Ya tienes guardado este enlace.', { existingId: existing?.id })
  }
}

export async function createResource(userId: string, { tags, ...input }: CreateResource) {
  if (input.type !== 'BOOKMARK') return toDetail(await repo.createResource(userId, input, tags))
  await assertOwnCategory(userId, input.categoryId)
  const urlKey = normalizeUrl(input.url)
  return detectDuplicate(userId, urlKey, async () =>
    toDetail(await repo.createResource(userId, { ...input, urlKey }, tags)),
  )
}

export async function updateResource(userId: string, id: string, { tags, ...input }: UpdateResource) {
  const current = await repo.findResource(userId, id)
  if (!current) throw notFound()

  const foreign = current.type === 'BOOKMARK' ? (['type', 'content', 'language'] as const) : (['url', 'categoryId'] as const)
  const wrong = foreign.find((key) => input[key] !== undefined)
  if (wrong) throw invalidField(wrong, 'Este campo no corresponde al tipo de recurso')

  await assertOwnCategory(userId, input.categoryId)
  const urlKey = input.url && normalizeUrl(input.url)
  // Marcar un favorito no es editar: el recurso conserva su fecha y su sitio en las listas.
  const onlyFavorite = !tags && Object.keys(input).every((key) => key === 'isFavorite')
  const data = { ...input, urlKey, ...(onlyFavorite && { updatedAt: current.updatedAt }) }
  try {
    return await detectDuplicate(userId, urlKey, async () => toDetail(await repo.updateResource(userId, id, data, tags)))
  } catch (error) {
    throw isMissingRecord(error) ? notFound() : error
  }
}

export async function deleteResource(userId: string, id: string) {
  const { count } = await repo.deleteResource(userId, id)
  if (!count) throw notFound()
}

export const listTags = repo.countTags
