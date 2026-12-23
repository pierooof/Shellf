import { Prisma } from '../../../generated/prisma/client.ts'
import type { ListResources, ResourceType } from '../../../shared/schemas/resource.ts'
import { prisma } from '../../database/client.ts'

const category = { select: { id: true, name: true } }
const tags = { select: { name: true }, orderBy: { name: 'asc' as const } }
const detail = {
  category,
  tags,
  items: { select: { collection: { select: { id: true, name: true } } } },
} satisfies Prisma.ResourceInclude

export type Fields = {
  title?: string
  description?: string
  isFavorite?: boolean
  type?: ResourceType
  content?: string
  language?: string
  url?: string
  urlKey?: string
  categoryId?: string | null
  updatedAt?: Date
}

export const findResource = (userId: string, id: string) =>
  prisma.resource.findFirst({ where: { id, userId }, include: detail })

export const findByUrlKey = (userId: string, urlKey: string) =>
  prisma.resource.findUnique({ where: { userId_urlKey: { userId, urlKey } }, select: { id: true } })

export const deleteResource = (userId: string, id: string) => prisma.resource.deleteMany({ where: { id, userId } })

async function tagRefs(tx: Prisma.TransactionClient, userId: string, names: string[]) {
  await tx.tag.createMany({ data: names.map((name) => ({ userId, name })), skipDuplicates: true })
  return names.map((name) => ({ userId_name: { userId, name } }))
}

export const createResource = (
  userId: string,
  data: Fields & { type: ResourceType; title: string },
  tagNames: string[],
) =>
  prisma.$transaction(async (tx) =>
    tx.resource.create({
      data: { ...data, userId, tags: { connect: await tagRefs(tx, userId, tagNames) } },
      include: detail,
    }),
  )

/** Falla con P2025 si el recurso no existe o es de otro usuario. */
export const updateResource = (userId: string, id: string, data: Fields, tagNames?: string[]) =>
  prisma.$transaction(async (tx) =>
    tx.resource.update({
      where: { id, userId },
      data: { ...data, ...(tagNames && { tags: { set: await tagRefs(tx, userId, tagNames) } }) },
      include: detail,
    }),
  )

export const countTags = (userId: string) =>
  prisma.$queryRaw<{ name: string; count: number }[]>`
    SELECT t."name", count(*)::int AS "count"
    FROM "Tag" t JOIN "_ResourceToTag" rt ON rt."B" = t."id"
    WHERE t."userId" = ${userId}::uuid
    GROUP BY t."name"
    ORDER BY "count" DESC, t."name"`

const { sql, join, empty } = Prisma

const contains = (column: Prisma.Sql, term: string) => sql`strpos(lower(${column}), lower(${term})) > 0`
const tagMatch = (condition: Prisma.Sql) => sql`EXISTS (
  SELECT 1 FROM "_ResourceToTag" rt JOIN "Tag" t ON t."id" = rt."B" WHERE rt."A" = r."id" AND ${condition})`

type PreviewRow = { id: string; preview: string | null }

/** Completa las filas con sus relaciones y conserva su orden. */
async function hydrate(userId: string, rows: PreviewRow[]) {
  const found = await prisma.resource.findMany({
    where: { userId, id: { in: rows.map((r) => r.id) } },
    omit: { content: true },
    include: { category, tags },
  })
  const byId = new Map(found.map((r) => [r.id, r]))
  return rows.flatMap(({ id, preview }) => {
    const resource = byId.get(id)
    return resource ? [{ ...resource, preview }] : []
  })
}

const preview = sql`left(r."content", 400) AS "preview"`

export async function listCollectionResources(userId: string, collectionId: string) {
  const rows = await prisma.$queryRaw<PreviewRow[]>`
    SELECT r."id", ${preview} FROM "CollectionItem" i JOIN "Resource" r ON r."id" = i."resourceId"
    WHERE i."collectionId" = ${collectionId}::uuid AND r."userId" = ${userId}::uuid
    ORDER BY i."position"`
  return hydrate(userId, rows)
}

/**
 * shortcut: recorre todos los recursos del usuario comparando subcadenas; añadir un índice
 * GIN de pg_trgm si alguien supera unos 10.000 recursos.
 */
export async function searchResources(userId: string, filters: ListResources, terms: string[]) {
  const fields = terms.map((term) => ({
    term,
    title: contains(sql`r."title"`, term),
    tag: tagMatch(contains(sql`t."name"`, term)),
    about: sql`(${contains(sql`r."description"`, term)} OR ${contains(sql`coalesce(r."url", '')`, term)})`,
    content: contains(sql`coalesce(r."content", '')`, term),
  }))

  const conditions = [sql`r."userId" = ${userId}::uuid`]
  if (filters.type.length) conditions.push(sql`r."type"::text IN (${join(filters.type)})`)
  if (filters.language) conditions.push(sql`r."language" = ${filters.language}`)
  if (filters.categoryId) conditions.push(sql`r."categoryId" = ${filters.categoryId}::uuid`)
  if (filters.favorite) conditions.push(sql`r."isFavorite"`)
  for (const name of filters.tag) conditions.push(tagMatch(sql`t."name" = ${name}`))
  for (const f of fields) conditions.push(sql`(${f.title} OR ${f.about} OR ${f.content} OR ${f.tag})`)
  const where = join(conditions, ' AND ')

  const score = fields.map(
    (f) => sql`(CASE WHEN ${f.title} THEN 4 ELSE 0 END
      + CASE WHEN starts_with(lower(r."title"), lower(${f.term})) THEN 2 ELSE 0 END
      + CASE WHEN ${f.tag} THEN 3 ELSE 0 END
      + CASE WHEN ${f.about} THEN 2 ELSE 0 END
      + CASE WHEN ${f.content} THEN 1 ELSE 0 END)`,
  )
  const order = {
    relevance: score.length ? sql`${join(score, ' + ')} DESC,` : empty,
    updated: empty,
    newest: sql`r."createdAt" DESC,`,
    oldest: sql`r."createdAt" ASC,`,
  }[filters.sort ?? (terms.length ? 'relevance' : 'updated')]

  const [rows, [count]] = await Promise.all([
    prisma.$queryRaw<PreviewRow[]>`
      SELECT r."id", ${preview} FROM "Resource" r WHERE ${where}
      ORDER BY ${order} r."updatedAt" DESC, r."id"
      LIMIT ${filters.limit} OFFSET ${(filters.page - 1) * filters.limit}`,
    prisma.$queryRaw<[{ total: number }]>`SELECT count(*)::int AS "total" FROM "Resource" r WHERE ${where}`,
  ])

  return { items: await hydrate(userId, rows), total: count.total }
}
