import { expect, test } from '@playwright/test'
import { code, createResource, register } from './helpers.ts'

test('crea un snippet, lo copia, lo edita y lo elimina', async ({ page }) => {
  await register(page)
  await page.getByRole('link', { name: 'Nuevo recurso' }).click()
  await page.getByText('Comando', { exact: true }).click()
  await page.getByLabel('Título').fill('Listar puertos')
  await page.getByRole('textbox', { name: 'Contenido' }).click()
  await page.keyboard.type('ss -ltnp | grep 3000')
  await page.getByLabel('Etiquetas').fill('Linux, red')
  await page.getByRole('button', { name: 'Guardar recurso' }).click()

  await expect(page.getByRole('heading', { name: 'Listar puertos' })).toBeVisible()
  await expect(page.getByRole('link', { name: '#linux' })).toBeVisible()
  await page.getByRole('button', { name: 'Copiar' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ss -ltnp | grep 3000')

  await page.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel('Título').fill('Ver puertos')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('heading', { name: 'Ver puertos' })).toBeVisible()

  await page.getByRole('button', { name: 'Eliminar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click()
  await expect(page).toHaveURL(/\/snippets$/)
  await expect(page.getByText('Guarda tu primer snippet')).toBeVisible()
})

test('avisa antes de descartar cambios', async ({ page }) => {
  await register(page)
  await page.goto('/new')
  await page.getByLabel('Título').fill('A medias')
  page.once('dialog', (d) => d.dismiss())
  await page.getByRole('link', { name: 'Cancelar' }).click()
  await expect(page.getByLabel('Título')).toHaveValue('A medias')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('link', { name: 'Cancelar' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('un enlace repetido lleva al que ya existe', async ({ page }) => {
  await register(page)
  await createResource(page, { type: 'BOOKMARK', title: 'Guía', url: 'https://example.com/guia/' })
  await page.goto('/new?type=BOOKMARK')
  await page.getByLabel('URL').fill('https://example.com/guia?utm_source=x')
  await page.getByLabel('Título').fill('Otra vez')
  await page.getByRole('button', { name: 'Guardar recurso' }).click()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('link', { name: 'Ver el enlace guardado' }).click()
  await expect(page.getByRole('heading', { name: 'Guía' })).toBeVisible()
})

test('gestiona categorías y filtra por ellas', async ({ page }) => {
  await register(page)
  await page.goto('/bookmarks')
  await page.getByRole('button', { name: 'Categorías' }).click()
  await page.getByLabel('Nombre de la categoría nueva').fill('Docs')
  await page.getByRole('button', { name: 'Añadir' }).click()
  await expect(page.getByLabel('Nombre de Docs')).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click()

  await page.goto('/new?type=BOOKMARK')
  await page.getByLabel('URL').fill('https://example.com/a')
  await page.getByLabel('Título').fill('Con categoría')
  await page.getByLabel('Categoría').selectOption('Docs')
  await page.getByRole('button', { name: 'Guardar recurso' }).click()
  await expect(page.getByRole('heading', { name: 'Con categoría' })).toBeVisible()
  await createResource(page, { type: 'BOOKMARK', title: 'Suelto', url: 'https://example.com/b' })

  await page.goto('/bookmarks')
  await expect(page.getByText('2 resultados')).toBeVisible()
  await page.getByRole('combobox', { name: 'Categoría' }).selectOption('Docs')
  await expect(page.getByText('1 resultado', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Con categoría' })).toBeVisible()
})

test('busca desde cualquier página, filtra y conserva la búsqueda al recargar', async ({ page }) => {
  await register(page)
  await createResource(page, code())
  await createResource(page, code({ title: 'En una nota', type: 'NOTE', language: 'markdown', content: 'sobre useEffect' }))
  await createResource(page, code({ title: 'Ajeno', content: 'nada' }))
  await page.goto('/collections')
  await expect(page.getByRole('heading', { name: 'Colecciones' })).toBeVisible()
  await page.keyboard.press('Control+k')
  await expect(page.getByLabel('Buscar en todo')).toBeFocused()
  await page.keyboard.type('useeffect')
  await expect(page.getByText('2 resultados')).toBeVisible()
  await page.getByLabel('Tipo').selectOption('CODE')
  await expect(page.getByText('1 resultado', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Buscar en todo')).toHaveValue('useeffect')
  await expect(page.getByRole('link', { name: 'Efecto' })).toBeVisible()
  await expect(page.getByText('1 resultado', { exact: true })).toBeVisible()
})

test('marca favoritos', async ({ page }) => {
  await register(page)
  await createResource(page, code())
  await page.goto('/snippets')
  await page.getByRole('button', { name: 'Favorito: Efecto' }).click()
  await expect(page.getByRole('button', { name: 'Favorito: Efecto' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/favorites')
  await expect(page.getByRole('link', { name: 'Efecto' })).toBeVisible()
})

test('el HTML guardado se muestra como texto y no se ejecuta', async ({ page }) => {
  await register(page)
  const attack = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>[clic](javascript:window.hacked=1)'
  for (const [type, language] of [['NOTE', 'markdown'], ['CODE', 'html']]) {
    const { id } = await createResource(page, { type, language, title: attack.slice(0, 80), description: attack, content: attack })
    await page.goto(`/r/${id}`)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('<img')
    await expect(page.locator('main img, main script, main a[href^="javascript:"]')).toHaveCount(0)
  }
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false)
})
