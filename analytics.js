import { redisPipeline } from './_lib/redis.js';

const ALLOWED_TYPES = new Set(['pageview', 'form_submit', 'chat_question', 'chat_message']);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const { type, meta = {}, path = '/' } = body;

  if (!type || !ALLOWED_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid or missing event type' });
  }

  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const ONE_YEAR = 60 * 60 * 24 * 400;
  const safePath = String(path).slice(0, 120) || '/';

  const cmds = [
    ['INCR', `bl:events:${type}:total`]
  ];

  if (type === 'pageview') {
    cmds.push(['INCR', 'bl:visits:total']);
    cmds.push(['INCR', `bl:visits:daily:${today}`]);
    cmds.push(['EXPIRE', `bl:visits:daily:${today}`, ONE_YEAR]);
    cmds.push(['SADD', 'bl:pages:set', safePath]);
    cmds.push(['HINCRBY', 'bl:pages:count', safePath, 1]);
  }

  if (type === 'form_submit') {
    const service = String(meta.service || 'Nepoznato').slice(0, 80);
    cmds.push(['SADD', 'bl:leads:services:set', service]);
    cmds.push(['HINCRBY', 'bl:leads:by_service', service, 1]);
    cmds.push(['INCR', 'bl:leads:total']);
    cmds.push(['INCR', `bl:leads:daily:${today}`]);
    cmds.push(['EXPIRE', `bl:leads:daily:${today}`, ONE_YEAR]);
  }

  if (type === 'chat_question' || type === 'chat_message') {
    const q = String(meta.q || '').slice(0, 200).trim();
    if (q) {
      cmds.push(['LPUSH', 'bl:chat:recent', JSON.stringify({ q, time: new Date().toISOString() })]);
      cmds.push(['LTRIM', 'bl:chat:recent', 0, 199]);
    }
  }

  try {
    await redisPipeline(cmds);
    return res.status(204).end();
  } catch (e) {
    // Analitika ne smije nikad srušiti korisničko iskustvo na sajtu —
    // tiho odbijamo, frontend fetch već ima .catch(() => {}).
    if (e.code === 'KV_NOT_CONFIGURED') {
      return res.status(200).json({ ok: false, reason: 'kv_not_configured' });
    }
    console.error('analytics track error', e);
    return res.status(500).json({ error: 'Tracking failed' });
  }
}
