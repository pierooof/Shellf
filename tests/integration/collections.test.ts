import { beforeEach, describe, expect, test } from 'vitest'
import request from 'supertest'
import { app, bookmark, resetDb, signUp, snippet } from './helpers.ts'

type Agent = Awaited<ReturnType<typeof signUp>>
let ana: Agent
let id: string

beforeEach(async () => {
  await resetDb()
  ana = await signUp()
  id = (await ana.post('/api/collections').send({ name: 'Arranque', description: 'Para empezar' }).expect(201)).body.id
})

const addResource = async (body: object) => {
  const resourceId = (await ana.post('/api/resources').send(body).expect(201)).body.id as string
  await ana.post(`/api/collections/${id}/items`).send({ resourceId }).expect(204)
  return resourceId
}
const titles = async () =>
  (await ana.get(`/api/collections/${id}`).expect(200)).body.items.map((i: { title: string }) => i.title)
const setVisibility = async (visibility: string) =>
  (await ana.patch(`/api/collections/${id}`).send({ visibility }).expect(200)).body.shareId as string
const getPublic = (shareId: string) => request(app).get(`/api/public/collections/${shareId}`)

test('nace privada y sin enlace; se edita, se lista y se borra sin borrar sus recursos', async () => {
  const resourceId = await addResource(snippet())
  await ana.patch(`/api/collections/${id}`).send({ name: 'Inicio' }).expect(200)
  expect((await ana.get('/api/collections')).body).toEqual([
    expect.objectContaining({ id, name: 'Inicio', visibility: 'PRIVATE', shareId: null, types: ['CODE'] }),
  ])
  await ana.delete(`/api/collections/${id}`).expect(204)
  await ana.get(`/api/collections/${id}`).expect(404)
  await ana.get(`/api/resources/${resourceId}`).expect(200)
})

test('valida el nombre', async () => {
  const res = await ana.post('/api/collections').send({ name: ' ' }).expect(400)
  expect(res.body.error.fields).toHaveProperty('name')
})

describe('elementos', () => {
  test('mezcla tipos, conserva el orden y aparece en el detalle del recurso', async () => {
    const a = await addResource(snippet({ title: 'A' }))
    const b = await addResource(bookmark({ title: 'B' }))
    const c = await addResource(snippet({ title: 'C' }))
    expect(await titles()).toEqual(['A', 'B', 'C'])

    await ana.put(`/api/collections/${id}/items/order`).send({ resourceIds: [c, a, b] }).expect(204)
    expect(await titles()).toEqual(['C', 'A', 'B'])
    expect((await ana.get(`/api/resources/${a}`)).body.collections).toEqual([{ id, name: 'Arranque' }])

    await ana.delete(`/api/collections/${id}/items/${a}`).expect(204)
    await ana.delete(`/api/collections/${id}/items/${a}`).expect(404)
    await addResource(snippet({ title: 'D' }))
    expect(await titles()).toEqual(['C', 'B', 'D'])
  })

  test('no admite el mismo recurso dos veces', async () => {
    const resourceId = await addResource(snippet())
    const res = await ana.post(`/api/collections/${id}/items`).send({ resourceId }).expect(409)
    expect(res.body.error.code).toBe('ALREADY_ADDED')
  })

  test('rechaza un orden que no coincide con los elementos actuales', async () => {
    const a = await addResource(snippet({ title: 'A' }))
    const b = await addResource(snippet({ title: 'B' }))
    for (const resourceIds of [[a], [a, a], [a, b, crypto.randomUUID()]]) {
      await ana.put(`/api/collections/${id}/items/order`).send({ resourceIds }).expect(409)
    }
    expect(await titles()).toEqual(['A', 'B'])
  })

  test('borrar un recurso lo quita de la colección', async () => {
    const a = await addResource(snippet())
    await ana.delete(`/api/resources/${a}`).expect(204)
    expect(await titles()).toEqual([])
  })
})

describe('compartición pública', () => {
  test('se ve sin sesión, con el contenido y sin datos privados', async () => {
    const resourceId = await addResource(snippet({ title: 'A', tags: ['js'] }))
    await ana.patch(`/api/resources/${resourceId}`).send({ isFavorite: true })
    const res = await getPublic(await setVisibility('PUBLIC')).expect(200)
    expect(res.body).toEqual({
      name: 'Arranque',
      description: 'Para empezar',
      updatedAt: expect.any(String),
      items: [
        {
          type: 'CODE',
          title: 'A',
          description: '',
          content: snippet().content,
          language: 'typescript',
          url: null,
          tags: ['js'],
        },
      ],
    })
  })

  test('al hacerla privada el enlace deja de funcionar y no revive al publicarla otra vez', async () => {
    const first = await setVisibility('PUBLIC')
    expect(first.length).toBeGreaterThanOrEqual(22)
    await getPublic(first).expect(200)
    expect(await setVisibility('PRIVATE')).toBeNull()
    await getPublic(first).expect(404)
    const second = await setVisibility('PUBLIC')
    expect(second).not.toBe(first)
    await getPublic(first).expect(404)
    await getPublic(second).expect(200)
  })

  test('editar una colección ya pública conserva su enlace', async () => {
    const shareId = await setVisibility('PUBLIC')
    expect(await setVisibility('PUBLIC')).toBe(shareId)
    const res = await ana.patch(`/api/collections/${id}`).send({ name: 'Otro' })
    expect(res.body.shareId).toBe(shareId)
  })

  test('no se accede con el id interno ni se puede elegir el enlace', async () => {
    await setVisibility('PUBLIC')
    await getPublic(id).expect(404)
    const res = await ana.patch(`/api/collections/${id}`).send({ shareId: 'elegido' })
    expect(res.body.shareId).not.toBe('elegido')
  })
})
