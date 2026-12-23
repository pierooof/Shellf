import { expect, test } from '@playwright/test'
import { code, createResource, register } from './helpers.ts'

test('crea, ordena, publica y retira una colección', async ({ page, browser }) => {
  await register(page)
  await createResource(page, code({ title: 'Primero' }))
  await createResource(page, code({ title: 'Segundo' }))
  await page.goto('/collections')
  await page.getByRole('button', { name: 'Nueva colección' }).click()
  await page.getByLabel('Nombre').fill('Equipo')
  await page.getByRole('button', { name: 'Crear colección' }).click()

  await page.getByRole('button', { name: 'Añadir recursos' }).click()
  await page.getByRole('button', { name: 'Añadir Primero' }).click()
  await expect(page.getByRole('button', { name: 'Primero ya está añadido' })).toBeVisible()
  await page.getByRole('button', { name: 'Añadir Segundo' }).click()
  await expect(page.getByRole('button', { name: 'Segundo ya está añadido' })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click()

  const titles = page.getByRole('list', { name: 'Elementos de la colección' }).locator('a[href^="/r/"]')
  await expect(titles).toHaveText(['Primero', 'Segundo'])
  const saved = page.waitForResponse((r) => r.url().endsWith('/items/order') && r.status() === 204)
  await page.getByRole('button', { name: 'Subir Segundo' }).click()
  await saved
  await page.reload()
  await expect(titles).toHaveText(['Segundo', 'Primero'])

  await page.getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByRole('dialog')).toContainText('Comprueba que no haya contraseñas')
  await page.getByRole('dialog').getByRole('button', { name: 'Publicar' }).click()
  const url = await page.getByLabel('Enlace', { exact: true }).inputValue()

  const guest = await (await browser.newContext()).newPage()
  await guest.goto(url)
  await expect(guest.getByRole('heading', { name: 'Equipo' })).toBeVisible()
  await expect(guest.getByRole('heading', { level: 2 })).toHaveText(['Segundo', 'Primero'])
  await expect(guest.getByText('React.useEffect').first()).toBeVisible()

  await page.getByRole('button', { name: 'Hacer privada' }).click()
  await expect(page.getByText('Privada: solo tú puedes verla')).toBeVisible()
  await guest.reload()
  await expect(guest.getByText('Esta colección no está disponible')).toBeVisible()
  await guest.context().close()
})
