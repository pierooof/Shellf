import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

for (const colorScheme of ['light', 'dark'] as const) {
  test(`la demo se recorre entera sin poder cambiar nada (${colorScheme})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme })
    const check = async (name: string) => {
      await page.waitForLoadState('networkidle')
      // A media animación los libros son translúcidos y el contraste medido no es el real.
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(violations.map((v) => `${name} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      await page.screenshot({ path: info.outputPath(`${name}.png`) })
    }

    await page.goto('/login')
    await expect(page.getByRole('button', { name: 'Ver demo' })).toBeVisible()
    await check('acceso')
    await page.getByRole('button', { name: 'Ver demo' }).click()
    await expect(page.getByRole('heading', { name: 'Tu biblioteca', exact: true })).toBeVisible()
    const notice = page.getByRole('complementary', { name: 'Demo' })
    await expect(notice).toContainText('Estás en la demo')
    await check('inicio')

    await page.goto('/favorites')
    await page.locator('main button[aria-pressed="true"]').first().click()
    const dialog = page.getByRole('dialog', { name: 'La demo es de solo lectura' })
    await expect(dialog).toBeVisible()
    await check('aviso')
    await dialog.getByRole('button', { name: 'Seguir mirando' }).click()
    await expect(dialog).toBeHidden()

    await page.goto('/collections')
    await page.getByRole('link', { name: /Arranque de proyecto/ }).click()
    await expect(page.getByRole('region', { name: 'Enlace público' })).toBeVisible()
    await check('coleccion')
    // Por encima de otro diálogo ya abierto.
    await page.getByRole('button', { name: 'Eliminar colección' }).click()
    await page.getByRole('dialog', { name: 'Eliminar colección' }).getByRole('button', { name: 'Eliminar', exact: true }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Crear cuenta' }).click()

    await expect(page).toHaveURL(/\/register$/)
    await expect(page.getByRole('heading', { name: 'Crea tu biblioteca' })).toBeVisible()
    await page.goto('/')
    await expect(page).toHaveURL(/\/login$/)
  })
}
