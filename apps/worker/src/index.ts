import { Hono } from 'hono'

const app = new Hono()
app.get('/health', (c) => c.json({ status: 'ok', marketData: 'unavailable' }))
export default app
