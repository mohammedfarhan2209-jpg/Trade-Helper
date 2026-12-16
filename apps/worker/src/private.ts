import { loginPage } from './login'

type Bindings = {
  DASHBOARD_PASSWORD?: string
  LOGIN_LIMIT?: { limit: (options: { key: string }) => Promise<{ success: boolean }> }
  ASSETS?: { fetch: (request: Request) => Promise<Response> }
}

const name = '__Host-th_session'
const lifetime = 8 * 60 * 60
const encoder = new TextEncoder()
const bytes = (s: string) => encoder.encode(s)
const hex = (data: ArrayBuffer) =>
  Array.from(new Uint8Array(data), (n) => n.toString(16).padStart(2, '0')).join('')
const keyFor = (secret: string) =>
  crypto.subtle.importKey('raw', bytes(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
const sign = (key: CryptoKey, data: string) => crypto.subtle.sign('HMAC', key, bytes(data))
const cookie = (value: string, age: number) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`

async function expiry(request: Request, key: CryptoKey, origin: string, now: number) {
  const token = request.headers
    .get('cookie')
    ?.split(';')
    .map((v) => v.trim())
    .find((v) => v.startsWith(name + '='))
    ?.slice(name.length + 1)
  const parts = token?.match(/^(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/)
  if (!parts) return 0
  const until = Number(parts[1])
  if (until <= now || until > now + lifetime) return 0
  const signature = Uint8Array.from(parts[3]!.match(/../g)!, (v) => parseInt(v, 16))
  return (await crypto.subtle.verify(
    'HMAC',
    key,
    signature,
    bytes(`session|${origin}|${until}.${parts[2]}`),
  ))
    ? until
    : 0
}

function reply(body: BodyInit | null, status: number, extra?: HeadersInit) {
  const h = new Headers(extra)
  h.set('Cache-Control', 'private, no-store')
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('X-Frame-Options', 'DENY')
  h.set('Referrer-Policy', 'same-origin')
  h.set('Strict-Transport-Security', 'max-age=31536000')
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  h.set('Cross-Origin-Resource-Policy', 'same-origin')
  h.set('X-Robots-Tag', 'noindex, nofollow')
  h.set(
    'Content-Security-Policy',
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://data-api.binance.vision wss://data-stream.binance.vision https://api.kraken.com wss://ws.kraken.com https://api.gold-api.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  )
  return new Response(body, { status, headers: h })
}

const login = (message = '', status = 200) =>
  reply(loginPage(message), status, { 'Content-Type': 'text/html; charset=utf-8' })
const unavailable = () => reply('Private dashboard unavailable.', 503)
async function handle(request: Request, env: Bindings) {
  const url = new URL(request.url)
  if (url.protocol !== 'https:') return reply('HTTPS required.', 403)
  const secret = env.DASHBOARD_PASSWORD
  if (!secret || !/^[!-~]{32,128}$/.test(secret) || !env.ASSETS || !env.LOGIN_LIMIT) return unavailable()
  const now = Math.floor(Date.now() / 1000)
  const key = await keyFor(secret)
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin) return reply(null, 403)
    if (url.pathname === '/auth/logout') return reply(null, 204, { 'Set-Cookie': cookie('', 0) })
    if (url.pathname !== '/auth/login') return reply(null, 404)
    if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type') ?? ''))
      return reply(null, 415)
    const length = Number(request.headers.get('content-length'))
    if (!(length > 0 && length <= 1024)) return reply(null, 413)
    const allowed = await env.LOGIN_LIMIT.limit({
      key: request.headers.get('CF-Connecting-IP') || 'unknown',
    })
    if (!allowed.success) return login('Too many attempts. Wait a minute before trying again.', 429)
    const form = new URLSearchParams(await request.text())
    const candidate = form.get('password') ?? ''
    const proof = await sign(key, 'login|' + secret)
    if (
      form.getAll('password').length !== 1 ||
      !(await crypto.subtle.verify('HMAC', key, proof, bytes('login|' + candidate)))
    )
      return login('Incorrect dashboard password. Try again.', 401)
    const payload = now + lifetime + '.' + crypto.randomUUID().replaceAll('-', '')
    const token = payload + '.' + hex(await sign(key, 'session|' + url.origin + '|' + payload))
    return reply(null, 303, { Location: '/', 'Set-Cookie': cookie(token, lifetime) })
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return reply(null, 405)
  const until = await expiry(request, key, url.origin, now)
  if (!until) return url.pathname === '/' && request.method === 'GET' ? login() : reply(null, 401)
  if (url.pathname === '/auth/session')
    return reply(JSON.stringify({ remaining: until - now }), 200, { 'Content-Type': 'application/json' })
  if (url.pathname.startsWith('/auth/')) return reply(null, 404)
  // Send only the path and method to the asset service. Never forward cookies or form data.
  const asset = await env.ASSETS.fetch(
    new Request(url.origin + url.pathname, { method: request.method }),
  )
  return reply(asset.body, asset.status, asset.headers)
}
export default {
  async fetch(request: Request, env: Bindings) {
    try {
      return await handle(request, env)
    } catch {
      return unavailable()
    }
  },
}
