import { beforeAll, describe, expect, test } from 'vitest'
import request from 'supertest'
import { app, bookmark, client, ORIGIN, resetDb, signUp, snippet } from './helpers.ts'

type Agent = Awaited<ReturnType<typeof signUp>>
let ana: Agent
let luis: Agent
const ids = { resource: '', collection: '', category: '', luisResource: '', luisCollection: '' }

beforeAll(async () => {
  await resetDb()
  ana = await signUp('ana@example.com')
  luis = await signUp('luis@example.com')
  const post = async (agent: Agent, path: string, body: object) =>
    (await agent.post(`/api${path}`).send(body).expect(201)).body.id
  ids.category = await post(ana, '/categories', { name: 'Docs' })
  ids.resource = await post(ana, '/resources', bookmark({ categoryId: ids.category }))
  ids.collection = await post(ana, '/collections', { name: 'De Ana' })
  await ana.post(`/api/collections/${ids.collection}/items`).send({ resourceId: ids.resource }).expect(204)
  ids.luisResource = await post(luis, '/resources', snippet())
  ids.luisCollection = await post(luis, '/collections', { name: 'De Luis' })
})

type Method = 'get' | 'post' | 'patch' | 'put' | 'delete'
type Case = [Method, string, object?]

/** Rutas con un id: otro usuario debe recibir 404. */
const owned: Case[] = [
  ['get', '/resources/:resource'],
  ['patch', '/resources/:resource', { title: 'robado' }],
  ['delete', '/resources/:resource'],
  ['patch', '/categories/:category', { name: 'robada' }],
  ['delete', '/categories/:category'],
  ['get', '/collections/:collection'],
  ['patch', '/collections/:collection', { visibility: 'PUBLIC' }],
  ['delete', '/collections/:collection'],
  ['post', '/collections/:collection/items', { resourceId: ':luisResource' }],
  ['delete', '/collections/:collection/items/:resource'],
  ['put', '/collections/:collection/items/order', { resourceIds: [':resource'] }],
]
const general: Case[] = [
  ['get', '/me'],
  ['patch', '/me', { name: 'x' }],
  ['put', '/me/password', { currentPassword: 'x', newPassword: 'nueva-contraseña' }],
  ['delete', '/me', { password: 'x' }],
  ['get', '/resources'],
  ['post', '/resources', snippet()],
  ['get', '/tags'],
  ['get', '/categories'],
  ['post', '/categories', { name: 'x' }],
  ['get', '/collections'],
  ['post', '/collections', { name: 'x' }],
]

const fill = (text: string) => text.replace(/:(\w+)/g, (all, key) => ids[key as keyof typeof ids] ?? all)
const send = (agent: Agent, [method, path, body]: Case) => {
  const req = agent[method](`/api${fill(path)}`).set('Origin', ORIGIN)
  return body ? req.send(JSON.parse(fill(JSON.stringify(body)))) : req
}

test.each([...general, ...owned])('sin sesión: %s %s da 401', async (...args) => {
  await send(client(), args as Case).expect(401)
})

describe('otro usuario', () => {
  test.each(owned)('%s %s da 404', async (...args) => {
    await send(luis, args as Case).expect(404)
  })

  test('no puede usar un recurso ni una categoría ajenos en los suyos', async () => {
    await luis.post(`/api/collections/${ids.luisCollection}/items`).send({ resourceId: ids.resource }).expect(404)
    const res = await luis.post('/api/resources').send(bookmark({ categoryId: ids.category })).expect(400)
    expect(res.body.error.fields).toHaveProperty('categoryId')
    const own = (await luis.post('/api/resources').send(bookmark()).expect(201)).body.id
    await luis.patch(`/api/resources/${own}`).send({ categoryId: ids.category }).expect(400)
  })

  test('nada de Ana ha cambiado', async () => {
    const { body } = await ana.get(`/api/collections/${ids.collection}`).expect(200)
    expect(body).toMatchObject({ name: 'De Ana', visibility: 'PRIVATE' })
    expect(body.items).toEqual([expect.objectContaining({ title: 'MDN', category: { id: ids.category, name: 'Docs' } })])
  })
})

test('un id con formato imposible da 404, no 500', async () => {
  await ana.get('/api/resources/1%27--').expect(404)
  await request(app).get('/api/public/collections/x').expect(404)
})

test('los caracteres nulos, que PostgreSQL no admite, no provocan un 500', async () => {
  const res = await ana.post('/api/resources').send(snippet({ title: 'a\0b', content: 'x\0y' })).expect(201)
  expect(res.body).toMatchObject({ title: 'ab', content: 'xy' })
  await ana.get('/api/resources?q=%00').expect(200)
  await request(app).get('/api/public/collections/a%00').expect(404)
})
