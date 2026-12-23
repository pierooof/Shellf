import { beforeEach, describe, expect, test } from 'vitest'
import { prisma } from '../../server/database/client.ts'
import { bookmark, resetDb, signUp, snippet } from './helpers.ts'

type Agent = Awaited<ReturnType<typeof signUp>>
let ana: Agent

beforeEach(async () => {
  await resetDb()
  ana = await signUp()
})

const create = async (body: object, agent = ana) =>
  (await agent.post('/api/resources').send(body).expect(201)).body as { id: string; tags: string[] }

describe('snippets', () => {
  test('recorre crear, leer, editar y borrar', async () => {
    const { id } = await create(snippet({ description: 'Retrasa llamadas', tags: ['js', 'util'] }))
    const read = await ana.get(`/api/resources/${id}`).expect(200)
    expect(read.body).toMatchObject({
      ...snippet(),
      description: 'Retrasa llamadas',
      tags: ['js', 'util'],
      isFavorite: false,
      url: null,
    })
    expect(read.body).not.toHaveProperty('userId')

    const edited = await ana.patch(`/api/resources/${id}`).send({ title: 'Throttle', type: 'CONFIG' }).expect(200)
    expect(edited.body).toMatchObject({ title: 'Throttle', type: 'CONFIG', content: snippet().content })

    await ana.delete(`/api/resources/${id}`).expect(204)
    await ana.get(`/api/resources/${id}`).expect(404)
  })

  test('conserva espacios y HTML del contenido sin tocarlos', async () => {
    const content = '  <script>alert("x")</script>\n\n'
    const { id } = await create(snippet({ content }))
    expect((await ana.get(`/api/resources/${id}`)).body.content).toBe(content)
  })

  test.each([
    ['título vacío', { title: '  ' }, 'title'],
    ['contenido vacío', { content: '' }, 'content'],
    ['lenguaje desconocido', { language: 'klingon' }, 'language'],
    ['demasiadas etiquetas', { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }, 'tags'],
    ['contenido enorme', { content: 'x'.repeat(200_001) }, 'content'],
  ])('rechaza %s', async (_name, over, field) => {
    const res = await ana.post('/api/resources').send(snippet(over)).expect(400)
    expect(res.body.error.fields).toHaveProperty(field)
  })

  test('ignora campos que no son del usuario', async () => {
    const { id } = await create(snippet({ userId: crypto.randomUUID(), createdAt: '2000-01-01' }))
    expect(new Date((await ana.get(`/api/resources/${id}`)).body.createdAt).getFullYear()).toBeGreaterThan(2000)
  })

  test('un snippet no admite campos de bookmark, ni al revés', async () => {
    const a = await create(snippet())
    const b = await create(bookmark())
    await ana.patch(`/api/resources/${a.id}`).send({ url: 'https://example.com' }).expect(400)
    await ana.patch(`/api/resources/${b.id}`).send({ content: 'x' }).expect(400)
    await ana.patch(`/api/resources/${b.id}`).send({ type: 'CODE' }).expect(400)
  })

  test('marcar favorito no altera la fecha de modificación', async () => {
    const { id } = await create(snippet())
    const before = (await ana.get(`/api/resources/${id}`)).body.updatedAt
    const res = await ana.patch(`/api/resources/${id}`).send({ isFavorite: true }).expect(200)
    expect(res.body).toMatchObject({ isFavorite: true, updatedAt: before })
    const list = await ana.get('/api/resources?favorite=true')
    expect(list.body.items).toHaveLength(1)
  })
})

describe('etiquetas', () => {
  test('se reutilizan, se cuentan y desaparecen de la lista sin usos', async () => {
    const a = await create(snippet({ tags: ['react', 'hooks'] }))
    await create(bookmark({ tags: ['React'] }))
    expect((await ana.get('/api/tags')).body).toEqual([
      { name: 'react', count: 2 },
      { name: 'hooks', count: 1 },
    ])
    await ana.patch(`/api/resources/${a.id}`).send({ tags: [] }).expect(200)
    expect((await ana.get('/api/tags')).body).toEqual([{ name: 'react', count: 1 }])
    expect(await prisma.tag.count({ where: { name: 'react' } })).toBe(1)
  })
})

describe('bookmarks', () => {
  test('guarda la URL tal cual con su categoría', async () => {
    const category = (await ana.post('/api/categories').send({ name: 'Docs' }).expect(201)).body
    const { id } = await create(bookmark({ url: 'https://Example.com/A?b=1#x', categoryId: category.id }))
    expect((await ana.get(`/api/resources/${id}`)).body).toMatchObject({
      url: 'https://Example.com/A?b=1#x',
      category: { id: category.id, name: 'Docs' },
      content: null,
    })
  })

  test('detecta duplicados al crear y al editar, e indica el existente', async () => {
    const first = await create(bookmark({ url: 'https://example.com/docs/' }))
    const res = await ana
      .post('/api/resources')
      .send(bookmark({ url: 'http://example.com/docs?utm_source=x' }))
      .expect(409)
    expect(res.body.error).toMatchObject({ code: 'DUPLICATE_URL', existingId: first.id })

    const second = await create(bookmark({ url: 'https://example.com/otro' }))
    await ana.patch(`/api/resources/${second.id}`).send({ url: 'https://example.com/docs' }).expect(409)
    await ana.patch(`/api/resources/${first.id}`).send({ url: 'https://example.com/docs#nuevo' }).expect(200)
  })

  test('dos altas simultáneas del mismo enlace solo guardan una', async () => {
    const send = () => ana.post('/api/resources').send(bookmark())
    const statuses = (await Promise.all([send(), send(), send()])).map((r) => r.status).sort()
    expect(statuses).toEqual([201, 409, 409])
  })

  test('otro usuario puede guardar el mismo enlace', async () => {
    await create(bookmark())
    await create(bookmark(), await signUp('luis@example.com'))
  })
})

describe('categorías', () => {
  test('crear, renombrar, rechazar repetidas y borrar sin perder bookmarks', async () => {
    const docs = (await ana.post('/api/categories').send({ name: 'Docs' }).expect(201)).body
    const blogs = (await ana.post('/api/categories').send({ name: 'Blogs' }).expect(201)).body
    await ana.post('/api/categories').send({ name: 'Docs' }).expect(409)
    await ana.patch(`/api/categories/${blogs.id}`).send({ name: 'Docs' }).expect(409)
    await ana.patch(`/api/categories/${docs.id}`).send({ name: 'Referencia' }).expect(200)

    const { id } = await create(bookmark({ categoryId: docs.id }))
    expect((await ana.get('/api/categories')).body).toEqual([
      { id: blogs.id, name: 'Blogs', count: 0 },
      { id: docs.id, name: 'Referencia', count: 1 },
    ])
    await ana.delete(`/api/categories/${docs.id}`).expect(204)
    expect((await ana.get(`/api/resources/${id}`)).body.category).toBeNull()
  })
})
