import { beforeEach, describe, expect, test } from 'vitest'
import request from 'supertest'
import { SignJWT } from 'jose'
import { prisma } from '../../server/database/client.ts'
import { app, bookmark, client, mails, makeApp, ORIGIN, PASSWORD, resetDb, signUp } from './helpers.ts'

beforeEach(resetDb)

const cookieOf = (res: request.Response) => (res.headers['set-cookie'] as unknown as string[])[0]!
const resetTokenFrom = (text: string) => new URL(text.match(/https?:\/\/\S+/)![0]).hash.slice(1)

describe('registro', () => {
  test('crea la cuenta, inicia sesión y no devuelve el hash', async () => {
    const agent = client()
    const res = await agent
      .post('/api/auth/register')
      .send({ email: ' Ana@Example.com ', name: 'Ana', password: PASSWORD })
      .expect(201)
    expect(res.body).toEqual({ id: expect.any(String), email: 'ana@example.com', name: 'Ana' })
    expect(cookieOf(res)).toMatch(/HttpOnly/)
    expect(cookieOf(res)).toMatch(/SameSite=Lax/)
    await agent.get('/api/me').expect(200)
  })

  test('rechaza un email repetido sin distinguir mayúsculas', async () => {
    await signUp('ana@example.com')
    const res = await client()
      .post('/api/auth/register')
      .send({ email: 'ANA@example.com', name: 'Otra', password: PASSWORD })
      .expect(409)
    expect(res.body.error.code).toBe('EMAIL_TAKEN')
  })

  test('indica los campos inválidos', async () => {
    const res = await client()
      .post('/api/auth/register')
      .send({ email: 'no-es-email', name: '', password: 'corta' })
      .expect(400)
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['email', 'name', 'password'])
  })
})

describe('sesión', () => {
  test('entra con credenciales correctas y da el mismo error si falla email o contraseña', async () => {
    await signUp()
    await client().post('/api/auth/login').send({ email: 'ana@example.com', password: PASSWORD }).expect(200)
    const bad = await client()
      .post('/api/auth/login')
      .send({ email: 'ana@example.com', password: 'otra-contraseña' })
      .expect(401)
    const unknown = await client()
      .post('/api/auth/login')
      .send({ email: 'nadie@example.com', password: PASSWORD })
      .expect(401)
    expect(bad.body).toEqual(unknown.body)
  })

  test('cerrar sesión invalida un token copiado antes', async () => {
    const agent = client()
    const res = await agent
      .post('/api/auth/register')
      .send({ email: 'ana@example.com', name: 'Ana', password: PASSWORD })
    const stolen = cookieOf(res).split(';')[0]!
    await request(app).get('/api/me').set('Cookie', stolen).expect(200)
    await agent.post('/api/auth/logout').expect(204)
    await request(app).get('/api/me').set('Cookie', stolen).expect(401)
  })

  test('rechaza una sesión caducada en la base de datos', async () => {
    const agent = await signUp()
    await prisma.session.updateMany({ data: { expiresAt: new Date(0) } })
    await agent.get('/api/me').expect(401)
  })

  test('rechaza un token firmado con otra clave', async () => {
    await signUp()
    const session = await prisma.session.findFirstOrThrow()
    const forged = await new SignJWT({ sid: session.id })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(session.userId)
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode('otra-clave-distinta-de-32-caracteres!!'))
    await request(app).get('/api/me').set('Cookie', `shellf_session=${forged}`).expect(401)
  })
})

describe('origen', () => {
  test.each([['otro sitio', 'https://malo.example'], ['sin cabecera', undefined]])(
    'bloquea escrituras: %s',
    async (_name, origin) => {
      const req = request(app).post('/api/auth/login')
      if (origin) req.set('Origin', origin)
      const res = await req.send({ email: 'ana@example.com', password: PASSWORD }).expect(403)
      expect(res.body.error.code).toBe('BAD_ORIGIN')
    },
  )
})

describe('perfil', () => {
  test('cambia el nombre pero no el email ni otros campos', async () => {
    const agent = await signUp()
    const res = await agent.patch('/api/me').send({ name: 'Ana María', email: 'x@y.z', id: 'x' }).expect(200)
    expect(res.body).toMatchObject({ name: 'Ana María', email: 'ana@example.com' })
  })

  test('cambiar la contraseña exige la actual y cierra las demás sesiones', async () => {
    const agent = await signUp()
    const other = client()
    await other.post('/api/auth/login').send({ email: 'ana@example.com', password: PASSWORD }).expect(200)

    const wrong = await agent
      .put('/api/me/password')
      .send({ currentPassword: 'equivocada-1', newPassword: 'nueva-contraseña-1' })
      .expect(400)
    expect(wrong.body.error.fields).toHaveProperty('currentPassword')

    await agent
      .put('/api/me/password')
      .send({ currentPassword: PASSWORD, newPassword: 'nueva-contraseña-1' })
      .expect(204)
    await agent.get('/api/me').expect(200)
    await other.get('/api/me').expect(401)
  })

  test('borrar la cuenta exige la contraseña y elimina solo los datos de su dueño', async () => {
    const ana = await signUp()
    const luis = await signUp('luis@example.com')
    for (const agent of [ana, luis]) {
      const { body: category } = await agent.post('/api/categories').send({ name: 'Docs' }).expect(201)
      const { body: link } = await agent.post('/api/resources').send(bookmark({ categoryId: category.id })).expect(201)
      const { body: shelf } = await agent.post('/api/collections').send({ name: 'Balda' }).expect(201)
      await agent.post(`/api/collections/${shelf.id}/items`).send({ resourceId: link.id }).expect(204)
    }

    const wrong = await ana.delete('/api/me').send({ password: 'equivocada-1' }).expect(400)
    expect(wrong.body.error.fields).toHaveProperty('password')
    await ana.get('/api/me').expect(200)

    await ana.delete('/api/me').send({ password: PASSWORD }).expect(204)
    await ana.get('/api/me').expect(401)
    await client().post('/api/auth/login').send({ email: 'ana@example.com', password: PASSWORD }).expect(401)
    expect(await prisma.user.findMany({ select: { email: true } })).toEqual([{ email: 'luis@example.com' }])
    const left = [prisma.resource.count(), prisma.collection.count(), prisma.category.count(), prisma.session.count()]
    expect(await Promise.all(left)).toEqual([1, 1, 1, 1])
    await signUp()
  })
})

describe('recuperación de contraseña', () => {
  test('responde igual exista o no la cuenta y solo escribe a la que existe', async () => {
    await signUp()
    const known = await client().post('/api/auth/forgot-password').send({ email: 'ana@example.com' }).expect(202)
    const unknown = await client().post('/api/auth/forgot-password').send({ email: 'nadie@example.com' }).expect(202)
    expect(known.body).toEqual(unknown.body)
    await expect.poll(() => mails.map((m) => m.to)).toEqual(['ana@example.com'])
  })

  test('el enlace cambia la contraseña una sola vez y cierra todas las sesiones', async () => {
    const agent = await signUp()
    await client().post('/api/auth/forgot-password').send({ email: 'ana@example.com' })
    await expect.poll(() => mails.length).toBe(1)
    const token = resetTokenFrom(mails[0]!.text)
    expect(await prisma.passwordResetToken.findUnique({ where: { tokenHash: token } })).toBeNull()

    const body = { token, password: 'recuperada-123' }
    await client().post('/api/auth/reset-password').send(body).expect(204)
    await agent.get('/api/me').expect(401)
    await client().post('/api/auth/login').send({ email: 'ana@example.com', password: 'recuperada-123' }).expect(200)
    await client().post('/api/auth/reset-password').send(body).expect(400)
  })

  test('rechaza un enlace caducado', async () => {
    await signUp()
    await client().post('/api/auth/forgot-password').send({ email: 'ana@example.com' })
    await expect.poll(() => mails.length).toBe(1)
    await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(0) } })
    const res = await client()
      .post('/api/auth/reset-password')
      .send({ token: resetTokenFrom(mails[0]!.text), password: 'recuperada-123' })
      .expect(400)
    expect(res.body.error.code).toBe('INVALID_TOKEN')
  })
})

describe('rate limiting', () => {
  test('corta los intentos repetidos de login', async () => {
    const limited = makeApp({ authLimit: 3 })
    const attempt = () =>
      request(limited).post('/api/auth/login').set('Origin', ORIGIN).send({ email: 'a@b.co', password: 'x' })
    for (let i = 0; i < 3; i++) await attempt().expect(401)
    const res = await attempt().expect(429)
    expect(res.body.error.code).toBe('RATE_LIMITED')
  })
})

test('health responde sin sesión y las rutas desconocidas dan 404 en JSON', async () => {
  await request(app).get('/api/health').expect(200, { status: 'ok' })
  const res = await request(app).get('/api/no-existe').expect(404)
  expect(res.body.error.code).toBe('NOT_FOUND')
})
