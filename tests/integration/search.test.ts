import { beforeEach, describe, expect, test } from 'vitest'
import { prisma } from '../../server/database/client.ts'
import { bookmark, resetDb, signUp, snippet } from './helpers.ts'

type Agent = Awaited<ReturnType<typeof signUp>>
let ana: Agent

beforeEach(async () => {
  await resetDb()
  ana = await signUp()
})

const add = (body: object, agent = ana) => agent.post('/api/resources').send(body).expect(201)
const search = async (params: Record<string, string>) => {
  const res = await ana.get('/api/resources').query(params).expect(200)
  return { ...res.body, titles: res.body.items.map((i: { title: string }) => i.title) as string[] }
}

test('encuentra subcadenas dentro del código', async () => {
  await add(snippet({ title: 'Efecto', content: 'React.useEffect(() => {}, [])' }))
  await add(snippet({ title: 'Otro', content: 'nada' }))
  expect((await search({ q: 'useeffect' })).titles).toEqual(['Efecto'])
})

test('busca en título, descripción, URL y etiquetas, sin distinguir mayúsculas ni en letras acentuadas', async () => {
  await add(snippet({ title: 'Título ÑANDÚ' }))
  await add(snippet({ title: 'B', description: 'habla de ñandú' }))
  await add(snippet({ title: 'C', tags: ['ñandú'] }))
  await add(bookmark({ title: 'D', url: 'https://example.com/nginx-proxy' }))
  expect((await search({ q: 'ñandú' })).total).toBe(3)
  expect((await search({ q: 'NGINX' })).titles).toEqual(['D'])
})

test('exige todos los términos, aunque estén en campos distintos', async () => {
  await add(snippet({ title: 'Docker', content: 'compose up' }))
  await add(snippet({ title: 'Docker', content: 'build' }))
  expect((await search({ q: 'docker compose' })).total).toBe(1)
})

test('ordena por relevancia: título, etiqueta, descripción y contenido', async () => {
  await add(snippet({ title: 'en contenido', content: 'redis' }))
  await add(snippet({ title: 'en descripción', description: 'redis' }))
  await add(snippet({ title: 'en etiqueta', tags: ['redis'] }))
  await add(snippet({ title: 'usar redis' }))
  await add(snippet({ title: 'redis primero' }))
  await add(snippet({ title: 'más reciente', content: 'redis' }))
  expect((await search({ q: 'redis' })).titles).toEqual([
    'redis primero',
    'usar redis',
    'en etiqueta',
    'en descripción',
    'más reciente',
    'en contenido',
  ])
})

test('trata comodines y comillas como texto', async () => {
  await add(snippet({ title: 'porcentaje', content: "WHERE a LIKE '50%_x'" }))
  await add(snippet({ title: 'otro', content: '50 y x' }))
  expect((await search({ q: '50%_' })).titles).toEqual(['porcentaje'])
  expect((await search({ q: "'; DROP TABLE" })).total).toBe(0)
})

describe('filtros', () => {
  beforeEach(async () => {
    await add(snippet({ title: 'ts', language: 'typescript', tags: ['web', 'api'] }))
    await add(snippet({ title: 'py', language: 'python', tags: ['api'] }))
    await add({ type: 'COMMAND', title: 'cmd', content: 'ls -la' })
    await add(bookmark({ title: 'link', tags: ['web'] }))
  })

  test.each([
    [{ type: 'BOOKMARK' }, ['link']],
    [{ type: 'CODE,COMMAND' }, ['cmd', 'py', 'ts']],
    [{ language: 'python' }, ['py']],
    [{ tag: 'web' }, ['link', 'ts']],
    [{ tag: 'web,api' }, ['ts']],
    [{ tag: 'api', type: 'CODE', language: 'typescript', q: 'ts' }, ['ts']],
    [{ sort: 'oldest' }, ['ts', 'py', 'cmd', 'link']],
    [{ sort: 'newest' }, ['link', 'cmd', 'py', 'ts']],
  ])('%j', async (params, expected) => {
    expect((await search(params as Record<string, string>)).titles).toEqual(expected)
  })

  test('pagina e informa del total', async () => {
    const page = await search({ sort: 'oldest', limit: '3', page: '2' })
    expect(page).toMatchObject({ total: 4, page: 2, limit: 3, titles: ['link'] })
  })
})

test('la lista lleva un extracto, no el contenido entero', async () => {
  await add(snippet({ content: 'x'.repeat(5000) }))
  const [item] = (await search({})).items
  expect(item.preview.length).toBeLessThanOrEqual(400)
  expect(item).not.toHaveProperty('content')
})

test('no devuelve recursos ni etiquetas de otro usuario', async () => {
  await add(snippet({ title: 'secreto', tags: ['privada'] }), await signUp('luis@example.com'))
  expect((await search({ q: 'secreto' })).total).toBe(0)
  expect((await search({ tag: 'privada' })).total).toBe(0)
  expect((await ana.get('/api/tags')).body).toEqual([])
})

test('busca entre 5.000 recursos en menos de 200 ms', async () => {
  const { id: userId } = (await ana.get('/api/me')).body
  await prisma.resource.createMany({
    data: Array.from({ length: 5000 }, (_, i) => ({
      userId,
      type: 'CODE' as const,
      title: `Snippet ${i}`,
      language: 'typescript',
      content: `export const fn${i} = () => {}\n`.repeat(60),
    })),
  })
  await search({ q: 'calentamiento' })
  const start = performance.now()
  const { total } = await search({ q: 'fn4999' })
  const elapsed = performance.now() - start
  expect(total).toBe(1)
  expect(elapsed).toBeLessThan(200)
})
