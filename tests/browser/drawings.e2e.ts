import { expect, test, type Page } from '@playwright/test'
import { names, single, tools } from '../../apps/web/src/drawingModel'
const button = (page: Page, name: string) => page.getByTitle(name, { exact: true })
const key = 'trade-helper.drawings.v1.demo.BTC/USDT'
const data = (p: Page) => p.evaluate((k) => localStorage.getItem(k), key)
async function drag(page: Page, x: number, y: number, x2: number, y2: number) {
  const box = (await page.locator('.drawing-layer').boundingBox())!
  await page.mouse.move(box.x + x, box.y + y)
  await page.mouse.down()
  await page.mouse.move(box.x + x2, box.y + y2, { steps: 6 })
  await page.mouse.up()
}
for (const touch of [false, true]) {
  test(
    'create all nine drawings with ' + (touch ? 'touch' : 'mouse') + ' and restore after reload',
    async ({ browser }) => {
      test.setTimeout(60000)
      const page = await browser.newPage({
        viewport: { width: touch ? 375 : 1350, height: 860 },
        hasTouch: touch,
        isMobile: touch,
      })
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto('/')
      const click = async (name: string) =>
        touch ? button(page, name).tap() : button(page, name).click()
      await click('Drawing tools')
      const layer = page.locator('.drawing-layer')
      for (const [index, t] of tools.entries()) {
        await click(names[t])
        const a = { x: 100, y: 125 + index * 10 },
          b = { x: 220, y: 245 }
        if (touch) {
          await layer.tap({ position: a })
          if (!single(t)) await layer.tap({ position: b })
        } else if (single(t)) await layer.click({ position: a })
        else await drag(page, a.x, a.y, b.x, b.y)
        if (t === 'text') {
          await page.getByRole('textbox', { name: 'Text', exact: true }).fill('Check this level')

          await page.getByRole('button', { name: 'Save drawing' }).click()
        }
        await expect(layer.locator('g[data-tool="' + t + '"]')).toHaveCount(1)
        await expect(layer.locator('g')).toHaveCount(index + 1)
      }
      const saved = await data(page)
      expect(JSON.parse(saved!)).toHaveLength(9)
      await page.reload()
      await expect(layer.locator('g')).toHaveCount(9)
      await expect(layer.locator('text')).toHaveText('Check this level')
      expect(await data(page)).toBe(saved)
      expect(errors).toEqual([])
      await page.close()
    },
  )
}

test('move, resize, edit, duplicate, lock, hide, clear, undo and redo', async ({ page }) => {
  await page.goto('/')
  const click = (title: string) => button(page, title).click()
  await click('Drawing tools')
  await click('Trendline')
  await drag(page, 180, 140, 380, 220)
  const line = page.locator('g[data-tool="trend"]')
  const path = line.locator('path').first()
  const initial = await data(page)
  await drag(page, 280, 180, 310, 190)
  expect(await data(page)).not.toBe(initial)
  await expect(line.locator('[data-handle=a]')).toHaveAttribute('cx', /^2(09|10)/)
  await drag(page, 410, 230, 480, 180)
  await expect(line.locator('[data-handle=b]')).toHaveAttribute('cx', /^4(79|80)/)
  await click('Edit drawing')
  await page.getByLabel('Color', { exact: true }).fill('#ff00aa')
  await page.getByLabel('Line style').selectOption('dotted')
  await page.getByLabel('Thickness').selectOption('5')
  await page.getByRole('button', { name: 'Save drawing' }).click()
  await expect(path).toHaveAttribute('stroke', '#ff00aa')
  await expect(path).toHaveAttribute('stroke-width', '5')
  await expect(path).toHaveAttribute('stroke-dasharray', '2 5')
  await click('Lock drawing')
  await expect(button(page, 'Delete drawing')).toBeDisabled()
  await click('Duplicate drawing')
  await expect(line).toHaveCount(2)
  await click('Delete drawing')
  await expect(line).toHaveCount(1)
  await click('Undo drawing')
  await expect(line).toHaveCount(2)
  await click('Redo drawing')
  await expect(line).toHaveCount(1)
  await click('Manage drawings')
  await click('Hide')
  await expect(line).toHaveCount(0)
  await click('Show')
  await click('Unlock')
  await page.getByText('Clear unlocked drawings').click()
  await page.getByText('Confirm clear').click()
  await expect(line).toHaveCount(0)
  await page.keyboard.press('Control+z')
  await expect(line).toHaveCount(1)
})

test('coordinates follow zoom, pan, resize and interval changes with separate instrument storage', async ({
  page,
}) => {
  await page.goto('/')
  const click = (title: string) => button(page, title).click()
  await click('Drawing tools')
  await click('Trendline')
  await drag(page, 260, 140, 440, 220)
  const path = page.locator('.drawing-layer path').first()
  const before = await path.getAttribute('d')
  const saved = await data(page)
  await click('Deselect drawing')
  await click('Zoom in')
  await expect(path).not.toHaveAttribute('d', before!)
  const zoomed = await path.getAttribute('d')
  await drag(page, 520, 110, 620, 110)
  await expect(path).not.toHaveAttribute('d', zoomed!)
  await click('Reset view')
  await page.setViewportSize({ width: 1150, height: 800 })
  await expect(path).not.toHaveAttribute('d', before!)
  await page.getByRole('button', { name: '4h', exact: true }).click()
  await expect(path).toHaveAttribute('d', /^M/)
  expect(await data(page)).toEqual(saved)
  await page.getByRole('button', { name: 'ETH/USDT', exact: true }).click()
  await expect(page.locator('.drawing-layer g')).toHaveCount(0)
  await page.getByRole('button', { name: 'BTC/USDT', exact: true }).click()
  await expect(page.locator('.drawing-layer g')).toHaveCount(1)
  expect(await data(page)).toEqual(saved)
})

test('magnet, favorites and default styling are saved in this browser', async ({ page }) => {
  await page.goto('/')
  const click = (title: string) => button(page, title).click()
  await click('Drawing tools')
  await click('Snap to OHLC')
  await click('Drawing defaults')
  await page.getByRole('dialog').getByRole('button', { name: 'Ray', exact: true }).click()
  await page.getByLabel('Thickness').selectOption('4')
  await page.getByRole('button', { name: 'Save drawing' }).click()
  await page.reload()
  await click('Drawing tools')
  await expect(button(page, 'Snap to OHLC')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.draw-rail > button[title="Ray"]')).toHaveCount(1)
  await click('Ray')
  await drag(page, 200, 160, 400, 205)
  const drawing = JSON.parse((await data(page))!)[0]
  expect(drawing.a.time % 3600).toBe(0)
  expect(drawing.b.time % 3600).toBe(0)
  expect(drawing.width).toBe(4)
})
