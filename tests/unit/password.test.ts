import { expect, test } from 'vitest'
import { hashPassword, verifyPassword } from '../../server/lib/password.ts'

test('acepta la contraseña correcta y rechaza otra', async () => {
  const hash = await hashPassword('correcta-123')
  expect(await verifyPassword('correcta-123', hash)).toBe(true)
  expect(await verifyPassword('incorrecta-123', hash)).toBe(false)
})

test('usa una sal distinta cada vez y no guarda la contraseña', async () => {
  const [a, b] = await Promise.all([hashPassword('correcta-123'), hashPassword('correcta-123')])
  expect(a).not.toBe(b)
  expect(a).not.toContain('correcta-123')
})

test('sin hash rechaza, aunque haga el mismo trabajo', async () => {
  expect(await verifyPassword('loquesea-123', null)).toBe(false)
})
