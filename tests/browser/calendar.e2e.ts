import { test, expect } from '@playwright/test'
test('calendar keeps the chart mounted, updates locally and checks the released month once', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2027-01-13T13:29:50Z') })
  let requests = 0
  await page.route('https://**/*', async (route) => {
    if (route.request().url().endsWith('/CUSR0000SA0')) {
      requests++
      return route.fulfill({
        json: {
          status: 'REQUEST_SUCCEEDED',
          Results: {
            series: [
              {
                seriesID: 'CUSR0000SA0',
                data: [
                  { year: '2026', period: 'M12', value: '101' },
                  { year: '2026', period: 'M11', value: '100' },
                ],
              },
            ],
          },
        },
      })
    }
    return route.abort()
  })
  await page.goto('http://127.0.0.1:4176')
  await page.getByRole('button', { name: 'Economic calendar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Date', { exact: true }).selectOption('Today')
  await expect(dialog.locator('.today')).toContainText('19:00 IST')
  await page.clock.fastForward(11000)
  await expect(dialog).toContainText('Awaiting release')
  await page.clock.fastForward(61000)
  await expect(dialog).toContainText('Released')
  await expect(dialog).toContainText('1.0%')
  expect(requests).toBe(1)
  await page.setViewportSize({ width: 360, height: 780 })
  await dialog.getByLabel('Date', { exact: true }).selectOption('All dates')
  await dialog.getByLabel('Currency').selectOption('JPY')
  await expect(dialog.locator('.event')).toHaveCount(3)
  await expect(dialog).toContainText('Time unconfirmed')
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await dialog.getByLabel('Impact').selectOption('Low')
  await expect(dialog).toContainText('No events')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(page.locator('.host script')).toHaveCount(1)
})
