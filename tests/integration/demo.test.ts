import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { config } from '../../server/config.ts'
import { prisma } from '../../server/database/client.ts'
import { DEMO_USER_ID } from '../../shared/demo.ts'
import { app, bookmark, client, mails, makeApp, PASSWORD, resetDb, signUp, snippet } from './helpers.ts'

/** El script real, como se ejecuta en producción. */
const seedDemo = () =>
  promisify(execFile)('node', ['--import', 'tsx', 'prisma/demo.ts'], {
    env: { ...process.env, NODE_ENV: 'production', APP_URL: 'https://shellf.example.com' },
  })

async function enterDemo(target = app) {
  const agent = client(target)
  await agent.post('/api/auth/demo').expect(200)
  return agent
}

/** Todo lo guardado menos las sesiones, que sí cambian al entrar. */
const snapshot = async () =>
  JSON.stringify([
    await prisma.user.findMany({ orderBy: { id: 'asc' } }),
    await prisma.resource.findMany({ include: { tags: { orderBy: { id: 'asc' } } }, orderBy: { id: 'asc' } }),
    await prisma.category.findMany({ orderBy: { id: 'asc' } }),
    await prisma.collection.findMany({
      include: { items: { orderBy: { position: 'asc' } } },
      orderBy: { id: 'asc' },
    }),
    await prisma.passwordResetToken.findMany(),
  ])

const ids = { resource: '', other: '', category: '', collection: '' }

beforeAll(async () => {
  await resetDb()
  await seedDemo()
  const collection = await prisma.collection.findFirstOrThrow({
    where: { userId: DEMO_USER_ID, visibility: 'PUBLIC' },
    include: { items: true },
  })
  ids.collection = collection.id
  ids.resource = collection.items[0]!.resourceId
  ids.other = collection.items[1]!.resourceId
  ids.category = (await prisma.category.findFirstOrThrow({ where: { userId: DEMO_USER_ID } })).id
})
beforeEach(() => void (config.DEMO_ENABLED = true))
afterEach(() => void (config.DEMO_ENABLED = false))

describe('lectura', () => {
  test('entra sin credenciales y ve los cinco tipos, favoritos, etiquetas y una colección compartida', async () => {
    const demo = await enterDemo()
    expect((await demo.get('/api/me').expect(200)).body.id).toBe(DEMO_USER_ID)
    const { items } = (await demo.get('/api/resources?limit=100').expect(200)).body
    expect(new Set(items.map((r: { type: string }) => r.type)).size).toBe(5)
    await demo.get(`/api/resources/${ids.resource}`).expect(200)
    expect((await demo.get('/api/resources?favorite=true').expect(200)).body.total).toBeGreaterThan(0)
    expect((await demo.get('/api/tags').expect(200)).body.length).toBeGreaterThan(0)
    expect((await demo.get('/api/categories').expect(200)).body.length).toBeGreaterThan(0)
    const collections = (await demo.get('/api/collections').expect(200)).body
    const shared = collections.filter((c: { visibility: string }) => c.visibility === 'PUBLIC')
    expect(shared).toHaveLength(1)
    await demo.get(`/api/collections/${shared[0].id}`).expect(200)
    await client().get(`/api/public/collections/${shared[0].shareId}`).expect(200)
  })
})

type Method = 'post' | 'patch' | 'put' | 'delete'
/** Cuerpos válidos: sin el bloqueo, cada una de estas peticiones cambiaría algo. */
const writes: [Method, string, object?][] = [
  ['patch', '/me', { name: 'x' }],
  ['put', '/me/password', { currentPassword: 'x', newPassword: 'nueva-contraseña' }],
  ['delete', '/me', { password: 'x' }],
  ['post', '/resources', snippet()],
  ['post', '/resources', bookmark()],
  ['patch', '/resources/:resource', { isFavorite: false }],
  ['delete', '/resources/:resource'],
  ['post', '/categories', { name: 'x' }],
  ['patch', '/categories/:category', { name: 'x' }],
  ['delete', '/categories/:category'],
  ['post', '/collections', { name: 'x' }],
  ['patch', '/collections/:collection', { visibility: 'PRIVATE' }],
  ['delete', '/collections/:collection'],
  ['post', '/collections/:collection/items', { resourceId: ':resource' }],
  ['delete', '/collections/:collection/items/:resource'],
  ['put', '/collections/:collection/items/order', { resourceIds: [':other', ':resource'] }],
  ['post', '/auth/register', { email: 'nueva@example.com', name: 'x', password: PASSWORD }],
  ['post', '/auth/login', { email: 'ana@example.com', password: PASSWORD }],
  ['post', '/auth/forgot-password', { email: 'ana@example.com' }],
  ['post', '/auth/reset-password', { token: 'x', password: PASSWORD }],
  // Se bloquea por defecto: también lo que todavía no existe.
  ['post', '/ruta/futura', {}],
]
const fill = (text: string) => text.replace(/:(\w+)/g, (all, key) => ids[key as keyof typeof ids] ?? all)

describe('escritura', () => {
  test.each(writes)('%s %s da 403 y no cambia nada', async (method, path, body) => {
    const demo = await enterDemo()
    const before = await snapshot()
    const res = await demo[method](`/api${fill(path)}`).send(body && JSON.parse(fill(JSON.stringify(body)))).expect(403)
    expect(res.body.error.code).toBe('DEMO_READ_ONLY')
    expect(await snapshot()).toBe(before)
    expect(mails).toEqual([])
  })

  test('la lista de arriba incluye todas las rutas de escritura del servidor', async () => {
    const { readdirSync, readFileSync } = await import('node:fs')
    const files = readdirSync('server', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'))
    const source = files.map((f) => readFileSync(`server/${f}`, 'utf8')).join('\n')
    const declared = source.match(/\.(post|put|patch|delete)\('\//g)!.length
    const tested = new Set(writes.map(([method, path]) => `${method} ${path}`)).size - 1
    // Las dos que faltan son las permitidas: /auth/logout y /auth/demo.
    expect(tested + 2).toBe(declared)
  })

  test('puede cerrar sesión', async () => {
    const demo = await enterDemo()
    await demo.post('/api/auth/logout').expect(204)
    await demo.get('/api/me').expect(401)
  })

  test('nadie puede registrar, usar ni recuperar su email', async () => {
    const { email } = await prisma.user.findUniqueOrThrow({ where: { id: DEMO_USER_ID } })
    await client().post('/api/auth/register').send({ email, name: 'x', password: PASSWORD }).expect(400)
    await client().post('/api/auth/login').send({ email, password: PASSWORD }).expect(400)
    await client().post('/api/auth/forgot-password').send({ email }).expect(400)
  })
})

test('una cuenta normal sigue pudiendo escribir y no ve los datos de la demo', async () => {
  const ana = await signUp('ana@example.com')
  await ana.get(`/api/resources/${ids.resource}`).expect(404)
  const { id } = (await ana.post('/api/resources').send(snippet()).expect(201)).body
  await ana.patch(`/api/resources/${id}`).send({ isFavorite: true }).expect(200)
  await ana.patch('/api/me').send({ name: 'Ana María' }).expect(200)
  await ana.delete(`/api/resources/${id}`).expect(204)
  await ana.delete('/api/me').send({ password: PASSWORD }).expect(204)
})

test('apagada no deja entrar y cierra las visitas abiertas', async () => {
  const demo = await enterDemo()
  expect((await client().get('/api/auth/demo').expect(200)).body).toEqual({ enabled: true })
  config.DEMO_ENABLED = false
  expect((await client().get('/api/auth/demo').expect(200)).body).toEqual({ enabled: false })
  await client().post('/api/auth/demo').expect(404)
  await demo.get('/api/me').expect(401)
  await demo.post('/api/resources').send(snippet()).expect(401)
})

test('la entrada tiene el mismo límite que el login', async () => {
  const limited = makeApp({ authLimit: 2 })
  await enterDemo(limited)
  await enterDemo(limited)
  await client(limited).post('/api/auth/demo').expect(429)
})

test('el script se puede repetir y no toca a los demás', async () => {
  await prisma.user.deleteMany({ where: { id: { not: DEMO_USER_ID } } })
  const luis = await signUp('luis@example.com')
  await luis.post('/api/resources').send(snippet()).expect(201)
  const others = () =>
    prisma.user.findMany({
      where: { id: { not: DEMO_USER_ID } },
      include: { sessions: true, resources: true },
    })
  const before = await others()
  const total = await prisma.resource.count()
  await prisma.resource.deleteMany({ where: { id: ids.other } })
  await seedDemo()
  expect(await others()).toEqual(before)
  expect(await prisma.resource.count()).toBe(total)
})

test('sin crear los datos, el botón responde que no está disponible', async () => {
  await prisma.user.deleteMany({ where: { id: DEMO_USER_ID } })
  await client().post('/api/auth/demo').expect(404)
})
