import { expect, test } from 'vitest'
import worker from '../apps/worker/src'

test('health distinguishes service status from data availability', async () => {
  const response = await worker.request('/health')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ status: 'ok', marketData: 'unavailable' })
})

test('unconfigured market routes fail closed', async () => {
  expect((await worker.request('/candles')).status).toBe(404)
})
