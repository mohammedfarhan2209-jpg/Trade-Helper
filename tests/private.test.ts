import { afterEach, expect, test, vi } from 'vitest'
import worker from '../apps/worker/src/private'
import config from '../wrangler.private.json'

const origin = 'https://private.example'
const password = crypto.randomUUID()
const bindings = () => ({
  DASHBOARD_PASSWORD: password,
  LOGIN_LIMIT: { limit: vi.fn(async () => ({ success: true })) },
  ASSETS: { fetch: vi.fn(async (request: Request) => new Response(new URL(request.url).pathname)) },
})
function login(value: string, source = origin) {
  const body = new URLSearchParams({ password: value }).toString()
  return new Request(origin + '/auth/login', {
    method: 'POST',
    body,
    headers: {
      Origin: source,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': String(body.length),
    },
  })
}
function get(path: string, cookie = '', site = origin) {
  return new Request(site + path, { headers: { cookie } })
}
afterEach(() => {
  vi.useRealTimers()
})
test('private configuration checks every asset and disables version URLs', () => {
  expect(config.assets).toEqual({
    binding: 'ASSETS',
    directory: './apps/web/dist-private',
    run_worker_first: true,
  })
  expect(config.preview_urls).toBe(false)
  expect(config.ratelimits[0]?.name).toBe('LOGIN_LIMIT')
})
test('missing or short secret, unavailable limiter and insecure connections fail closed', async () => {
  const env = bindings()
  for (const secret of [undefined, 'short', ' '.repeat(40)]) {
    expect((await worker.fetch(get('/'), { ...env, DASHBOARD_PASSWORD: secret })).status).toBe(503)
  }
  expect((await worker.fetch(login(password), { ...env, LOGIN_LIMIT: undefined })).status).toBe(503)
  expect((await worker.fetch(get('/', '', 'http://private.example'), env)).status).toBe(403)
  env.LOGIN_LIMIT.limit.mockRejectedValueOnce(Error('offline'))
  expect((await worker.fetch(login(password), env)).status).toBe(503)
  expect(env.ASSETS.fetch).not.toHaveBeenCalled()
})
test('signed-out shell has no scripts, no external assets and no cache', async () => {
  const env = bindings()
  const response = await worker.fetch(get('/'), env)
  const html = await response.text()
  expect(html).toContain('Dashboard password')
  expect(html).not.toMatch(/<script|src=|binance|kraken/)
  expect(response.headers.get('cache-control')).toContain('no-store')
  expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")
  for (const path of [
    '/index.html',
    '/assets/app.js',
    '/logo.svg',
    '/auth/session',
    '/assets/study.css',
  ]) {
    expect((await worker.fetch(get(path), env)).status).toBe(401)
  }
  expect(env.ASSETS.fetch).not.toHaveBeenCalled()
})
test('login requires same origin, the correct secret and rate limit approval', async () => {
  const env = bindings()
  expect((await worker.fetch(login(password, 'https://elsewhere.example'), env)).status).toBe(403)
  const denied = await worker.fetch(login('wrong'), env)
  expect(denied.status).toBe(401)
  expect(denied.headers.has('Set-Cookie')).toBe(false)
  expect(await denied.text()).not.toContain(password)
  env.LOGIN_LIMIT.limit.mockResolvedValueOnce({ success: false })
  expect((await worker.fetch(login(password), env)).status).toBe(429)
})
test('session is signed, host-bound, temporary and invalidated by secret rotation', async () => {
  vi.useFakeTimers()
  const env = bindings()
  const signed = await worker.fetch(login(password), env)
  expect(signed.status).toBe(303)
  const header = signed.headers.get('Set-Cookie')!
  expect(header).toMatch(/__Host-th_session=.*Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800/)
  expect(header).not.toContain(password)
  const cookie = header.split(';')[0]!
  const request = get('/assets/chart.js', cookie)
  expect((await worker.fetch(request, env)).status).toBe(200)
  expect(env.ASSETS.fetch.mock.calls[0]![0].headers.has('cookie')).toBe(false)
  expect(await (await worker.fetch(get('/auth/session', cookie), env)).json()).toEqual({
    remaining: 28800,
  })
  expect((await worker.fetch(get('/auth/session', cookie + 'a'), env)).status).toBe(401)
  expect((await worker.fetch(get('/auth/session', cookie, 'https://other.example'), env)).status).toBe(
    401,
  )
  expect((await worker.fetch(request, { ...env, DASHBOARD_PASSWORD: crypto.randomUUID() })).status).toBe(
    401,
  )
  vi.advanceTimersByTime(28800000)
  expect((await worker.fetch(request, env)).status).toBe(401)
})
test('only same-origin POST can clear the browser cookie', async () => {
  for (const source of [origin, 'https://example.org']) {
    const result = await worker.fetch(
      new Request(origin + '/auth/logout', { method: 'POST', headers: { Origin: source } }),
      bindings(),
    )
    expect(result.status).toBe(source === origin ? 204 : 403)
    expect(result.headers.get('Set-Cookie')?.includes('Max-Age=0') ?? false).toBe(source === origin)
  }
})
