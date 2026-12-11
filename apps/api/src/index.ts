import { Hono } from 'hono';

// M0 skeleton only. /v1/identify, /v1/weather, /v1/config and webhooks are built in M3 (SPECS 13).
const app = new Hono();

app.get('/v1/health', (c) => c.json({ ok: true }));

export default app;
