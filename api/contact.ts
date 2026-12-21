const MAX_BODY = 8000;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;
const TIMEOUT = 8000;
const hits = new Map<string, number[]>();

function reply(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });
}

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

function field(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s && s.length <= max ? s : null;
}

export async function POST(req: Request): Promise<Response> {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin || !host || URL.parse(origin)?.host !== host) return reply(403, { error: 'Forbidden' });
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply(415, { error: 'Unsupported' });

  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
  if (limited(ip)) return reply(429, { error: 'Too many messages. Try again later.' });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return reply(413, { error: 'Message too long.' });

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply(400, { error: 'Invalid request.' });
  }
  if (!data || typeof data !== 'object') return reply(400, { error: 'Invalid request.' });
  if (data.website) return reply(200, { ok: true });

  const name = field(data.name, 100)?.replace(/[\r\n\t]+/g, ' ');
  const email = field(data.email, 254);
  const message = field(data.message, 5000);
  const service = field(data.service, 60)?.replace(/[^a-z0-9-]/g, '');
  if (!name || !email || !EMAIL.test(email) || !message) return reply(400, { error: 'Please fill in your name, a valid email and a message.' });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  if (!key || !to) return reply(503, { error: 'Contact is unavailable right now. Please email me directly.' });

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: 'marvelcollin.com <onboarding@resend.dev>',
        to: [to],
        reply_to: email,
        subject: service ? `Portfolio contact from ${name} about ${service}` : `Portfolio contact from ${name}`,
        text: `From: ${name} <${email}>\nService: ${service || 'not chosen'}\nIP: ${ip}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!res.ok) {
      console.error('contact: resend', res.status);
      return reply(502, { error: 'Could not send right now. Please email me directly.' });
    }
    return reply(200, { ok: true });
  } catch (err) {
    console.error('contact: resend unreachable', err);
    return reply(502, { error: 'Could not send right now. Please email me directly.' });
  }
}
