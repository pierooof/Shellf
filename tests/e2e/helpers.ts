import { expect, type Page } from '@playwright/test'

export const PASSWORD = 'contraseña-e2e-1'
export const newEmail = () => `e2e-${crypto.randomUUID()}@example.com`

export async function register(page: Page, email = newEmail()) {
  await page.goto('/register')
  await page.getByLabel('Nombre').fill('Ana')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill(PASSWORD)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page.getByRole('heading', { name: 'Empieza tu biblioteca' })).toBeVisible()
  return email
}

/** Crea un recurso por la API, con la sesión de la página. */
export async function createResource(page: Page, body: object) {
  const { origin } = new URL(page.url())
  const res = await page.request.post('/api/resources', { data: body, headers: { Origin: origin } })
  expect(res.status()).toBe(201)
  return (await res.json()) as { id: string }
}

export const code = (over: object = {}) => ({
  type: 'CODE',
  title: 'Efecto',
  language: 'typescript',
  content: 'React.useEffect(() => {}, [])',
  ...over,
})
