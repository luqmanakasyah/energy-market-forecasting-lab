import { expect, test } from '@playwright/test'

const widths = [320, 375, 390, 768, 1024, 1280, 1512]

test.describe.configure({ mode: 'parallel' })

for (const width of widths) {
  test(`dashboard remains inside the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const runtimeErrors: string[] = []
    page.on('pageerror', (error) => runtimeErrors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('Failed to load resource')) {
        runtimeErrors.push(message.text())
      }
    })

    await page.goto('/')
    await expect(page.getByText('Published run is out of date')).toBeVisible()

    const layout = await page.evaluate(() => {
      const overflowing = [...document.querySelectorAll<HTMLElement>('body *')]
        .filter((node) => {
          const style = getComputedStyle(node)
          if (style.display === 'none' || style.visibility === 'hidden') return false
          const rect = node.getBoundingClientRect()
          return rect.width > 0 && (rect.left < -1 || rect.right > innerWidth + 1)
        })
        .map((node) => ({
          tag: node.tagName,
          className: node.className,
          text: (node.textContent ?? '').trim().slice(0, 60),
        }))
      return {
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth,
        overflowing,
      }
    })

    expect(layout.documentWidth).toBeLessThanOrEqual(width + 1)
    expect(layout.bodyWidth).toBeLessThanOrEqual(width + 1)
    expect(layout.overflowing).toEqual([])
    expect(runtimeErrors).toEqual([])

    if (width <= 420) {
      await page.getByRole('button', { name: 'Open navigation' }).click()
      const menu = await page.locator('nav.open').boundingBox()
      expect(menu).not.toBeNull()
      expect(menu!.x).toBeGreaterThanOrEqual(-1)
      expect(menu!.x + menu!.width).toBeLessThanOrEqual(width + 1)
      await page.getByRole('button', { name: 'Close navigation' }).click()

      const sliders = page.getByRole('slider')
      await sliders.nth(0).fill('1000')
      await sliders.nth(1).fill('500')
      const exposure = await page.locator('.exposure-output').evaluate((node) => ({
        clientWidth: node.clientWidth,
        scrollWidth: node.scrollWidth,
      }))
      expect(exposure.scrollWidth).toBeLessThanOrEqual(exposure.clientWidth + 1)
    }
  })
}
