import { z } from 'zod'
import { LANGUAGES } from '../languages.ts'

export const SNIPPET_TYPES = ['CODE', 'COMMAND', 'NOTE', 'CONFIG'] as const
export const RESOURCE_TYPES = [...SNIPPET_TYPES, 'BOOKMARK'] as const
export const SORTS = ['relevance', 'updated', 'newest', 'oldest'] as const
export type SnippetType = (typeof SNIPPET_TYPES)[number]
export type ResourceType = (typeof RESOURCE_TYPES)[number]
export type Sort = (typeof SORTS)[number]

export const DEFAULT_LANGUAGE: Record<SnippetType, string> = {
  CODE: 'text',
  COMMAND: 'shell',
  NOTE: 'markdown',
  CONFIG: 'text',
}

const title = z.string().trim().min(1, 'Escribe un título').max(200, 'Máximo 200 caracteres')
const description = z.string().trim().max(2000, 'Máximo 2.000 caracteres')
const content = z.string().max(100_000, 'Máximo 100.000 caracteres').refine((v) => v.trim() !== '', 'Escribe el contenido')
const language = z.string().refine((id) => Object.hasOwn(LANGUAGES, id), 'Lenguaje no disponible')
const url = z.string().trim().max(2000, 'Máximo 2.000 caracteres').pipe(
  z.url({ protocol: /^https?$/, error: 'Escribe una URL que empiece por http:// o https://' }),
)

export const tagSchema = z
  .string()
  .transform((v) => v.trim().toLowerCase().replace(/\s+/g, '-'))
  .pipe(
    z
      .string()
      .max(32, 'Cada etiqueta admite 32 caracteres')
      .regex(/^[\p{L}\p{N}.#+_-]+$/u, 'Las etiquetas admiten letras, números y . # + _ -'),
  )
const tags = z
  .array(tagSchema)
  .transform((list) => [...new Set(list)])
  .pipe(z.array(z.string()).max(10, 'Máximo 10 etiquetas'))

const common = { title, description: description.default(''), tags: tags.default([]), isFavorite: z.boolean().default(false) }

export const createResourceSchema = z.discriminatedUnion('type', [
  z
    .object({ type: z.enum(SNIPPET_TYPES), ...common, content, language: language.optional() })
    .transform((v) => ({ ...v, language: v.language ?? DEFAULT_LANGUAGE[v.type] })),
  z.object({ type: z.literal('BOOKMARK'), ...common, url, categoryId: z.uuid().nullable().default(null) }),
])

/** El servicio rechaza los campos que no correspondan al tipo del recurso. */
export const updateResourceSchema = z
  .object({
    title,
    description,
    tags,
    isFavorite: z.boolean(),
    type: z.enum(SNIPPET_TYPES),
    content,
    language,
    url,
    categoryId: z.uuid().nullable(),
  })
  .partial()

const commaList = z.string().transform((v) => v.split(',').filter(Boolean))

export const listResourcesSchema = z.object({
  q: z
    .string()
    .transform((v) => v.replaceAll('\0', ''))
    .pipe(z.string().trim().max(200))
    .default(''),
  type: commaList.pipe(z.array(z.enum(RESOURCE_TYPES))).default([]),
  tag: commaList.pipe(z.array(tagSchema).max(10)).default([]),
  language: language.optional(),
  categoryId: z.uuid().optional(),
  favorite: z.literal('true').optional(),
  sort: z.enum(SORTS).optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
})

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(60, 'Máximo 60 caracteres'),
})

export type CreateResource = z.output<typeof createResourceSchema>
export type CreateResourceInput = z.input<typeof createResourceSchema>
export type UpdateResource = z.output<typeof updateResourceSchema>
export type ListResources = z.output<typeof listResourcesSchema>

type ResourceBase = {
  id: string
  type: ResourceType
  title: string
  description: string
  isFavorite: boolean
  language: string | null
  url: string | null
  category: { id: string; name: string } | null
  tags: string[]
  createdAt: string
  updatedAt: string
}
export type ResourceSummary = ResourceBase & { preview: string | null }
export type Resource = ResourceBase & { content: string | null; collections: { id: string; name: string }[] }
export type ResourcePage = { items: ResourceSummary[]; total: number; page: number; limit: number }
export type TagCount = { name: string; count: number }
export type Category = { id: string; name: string; count: number }
