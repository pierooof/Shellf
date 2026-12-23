import { expect, test } from '@playwright/test'
import { newEmail, PASSWORD, register } from './helpers.ts'

test('sin sesión lleva al acceso y después a la página pedida', async ({ page }) => {
  const email = await register(page)
  await page.context().clearCookies()
  await page.goto('/snippets?type=NOTE')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill('incorrecta-1')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toContainText('Email o contraseña incorrectos')
  await page.getByLabel('Contraseña').fill(PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/snippets\?type=NOTE$/)
})

test('cerrar sesión impide volver a entrar con atrás', async ({ page, isMobile }) => {
  await register(page)
  if (isMobile) await page.getByRole('button', { name: 'Abrir menú' }).click()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('heading', { name: 'Entra en tu biblioteca' })).toBeVisible()
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
})

test('el registro muestra los errores junto a cada campo', async ({ page }) => {
  await page.goto('/register')
  await page.getByLabel('Nombre').fill('Ana')
  await page.getByLabel('Email').fill('no-es-email')
  await page.getByLabel('Contraseña').fill('corta')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page.getByText('Escribe un email válido')).toBeVisible()
  await expect(page.getByText('Mínimo 10 caracteres')).toBeVisible()
  await expect(page.getByLabel('Email')).toBeFocused()
})

test('recupera la contraseña con el enlace del correo', async ({ page, request }) => {
  const email = newEmail()
  await register(page, email)
  await page.context().clearCookies()
  await page.goto('/forgot-password')
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Enviar enlace' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'recibirás un enlace' })).toBeVisible()

  let id = ''
  await expect
    .poll(async () => {
      const res = await request.get(`http://localhost:8025/api/v1/search?query=to:${email}`)
      id = (await res.json()).messages[0]?.ID ?? ''
      return id
    })
    .not.toBe('')
  const { Text } = await (await request.get(`http://localhost:8025/api/v1/message/${id}`)).json()
  await page.goto(Text.match(/http\S+/)[0])
  await page.getByLabel('Contraseña nueva').fill('otra-contraseña-1')
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click()
  await page.getByRole('link', { name: 'Entrar' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill('otra-contraseña-1')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Empieza tu biblioteca' })).toBeVisible()
})

test('cambia el nombre desde el perfil', async ({ page }) => {
  await register(page)
  await page.goto('/profile')
  await page.getByLabel('Nombre').fill('Ana María')
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await expect(page.getByText('Perfil guardado')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Nombre')).toHaveValue('Ana María')
})

test('borra la cuenta desde el perfil tras confirmar con la contraseña', async ({ page }) => {
  const email = await register(page)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Borrar cuenta' }).click()
  const dialog = page.getByRole('dialog', { name: 'Borrar tu cuenta' })
  await dialog.getByLabel('Contraseña').fill('incorrecta-1')
  await dialog.getByRole('button', { name: 'Borrar para siempre' }).click()
  await expect(dialog.getByText('La contraseña no es correcta')).toBeVisible()
  await dialog.getByLabel('Contraseña').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Borrar para siempre' }).click()
  await expect(page.getByRole('heading', { name: 'Entra en tu biblioteca' })).toBeVisible()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill(PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toContainText('Email o contraseña incorrectos')
})
