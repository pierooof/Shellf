import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { code, createResource, register } from './helpers.ts'

async function check(page: Page, path: string) {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(overflow, `desborde horizontal en ${path}`).toBeLessThanOrEqual(0)
}

const cases = (['light', 'dark'] as const).flatMap((colorScheme) => [0, 1, 2].map((group) => ({ colorScheme, group })))

// Las vistas se reparten en tres grupos para revisarlas en paralelo.
for (const { colorScheme, group } of cases) {
  test(`las vistas son accesibles y caben en pantalla (${colorScheme}, ${group + 1}/3)`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (m) => m.type() === 'error' && !m.text().includes('401') && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(e.message))
    await page.emulateMedia({ colorScheme })
    const guest = ['/login', '/register', '/forgot-password', '/reset-password#x']
    if (group === 0) for (const path of guest) await check(page, path)

    await register(page)
    const long = 'palabra-larguisima-sin-espacios-'.repeat(5)
    const { id } = await createResource(page, code({ title: long, description: long, tags: ['uno', 'dos'] }))
    const note = await createResource(page, code({ type: 'NOTE', language: 'markdown', content: '# Hola\n\n- `uno`\n- [dos](https://example.com)' }))
    await createResource(page, { type: 'BOOKMARK', title: 'Enlace', url: 'https://example.com/' + long })
    const headers = { Origin: new URL(page.url()).origin }
    const collection = await (await page.request.post('/api/collections', { data: { name: 'Balda' }, headers })).json()
    for (const resourceId of [id, note.id]) {
      await page.request.post(`/api/collections/${collection.id}/items`, { data: { resourceId }, headers })
    }
    const { shareId } = await (
      await page.request.patch(`/api/collections/${collection.id}`, { data: { visibility: 'PUBLIC' }, headers })
    ).json()

    const paths = ['/', '/snippets', '/bookmarks', '/favorites', '/search?q=palabra', '/new', '/new?type=BOOKMARK']
    paths.push(`/r/${id}`, `/r/${note.id}`, `/r/${id}/edit`, '/collections', `/collections/${collection.id}`)
    paths.push('/profile', `/c/${shareId}`)
    for (const path of paths.filter((_, i) => i % 3 === group)) await check(page, path)
    expect(errors).toEqual([])
  })
}

test('el tema elegido se conserva al recargar', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/login')
  await page.getByRole('button', { name: 'Usar tema oscuro' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('el tema nuevo se extiende desde el botón', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/login')
  const button = page.getByRole('button', { name: 'Usar tema oscuro' })
  const { clip, x, y } = await button.evaluate(async (el: HTMLElement) => {
    const box = el.getBoundingClientRect()
    el.click()
    let clip = 'none'
    for (let frame = 0; frame < 60 && !clip.startsWith('circle'); frame++) {
      await new Promise(requestAnimationFrame)
      clip = getComputedStyle(document.documentElement, '::view-transition-new(root)').clipPath
    }
    return { clip, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  })
  const [, cx, cy] = clip.match(/at ([\d.]+)px ([\d.]+)px/) ?? []
  expect(Number(cx), clip).toBeCloseTo(x, 0)
  expect(Number(cy), clip).toBeCloseTo(y, 0)
})

test('pulsar el tema dos veces seguidas vuelve al inicial', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/login')
  await page.getByRole('button', { name: 'Usar tema oscuro' }).click()
  // Sin esperar a que acabe la animación: el segundo clic debe llegar al botón.
  await page.getByRole('button', { name: 'Usar tema claro' }).click({ force: true, timeout: 400 })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-changing')
})
