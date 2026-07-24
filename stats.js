import { redisPipeline } from './_lib/redis.js';

function lastNDays(n) {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return res.status(500).json({ error: 'ADMIN_PASSWORD nije postavljen na serveru.' });
  }

  const supplied = req.headers['x-admin-password'];
  if (!supplied || supplied !== adminPassword) {
    return res.status(401).json({ error: 'Neispravna lozinka.' });
  }

  const days = lastNDays(30);

  const cmds = [
    ['GET', 'bl:visits:total'],
    ['GET', 'bl:events:form_submit:total'],
    ['GET', 'bl:events:chat_question:total'],
    ['GET', 'bl:events:chat_message:total'],
    ['GET', 'bl:leads:total'],
    ['SMEMBERS', 'bl:leads:services:set'],
    ['HGETALL', 'bl:leads:by_service'],
    ['SMEMBERS', 'bl:pages:set'],
    ['HGETALL', 'bl:pages:count'],
    ['LRANGE', 'bl:chat:recent', 0, 49],
    ...days.map((d) => ['GET', `bl:visits:daily:${d}`]),
    ...days.map((d) => ['GET', `bl:leads:daily:${d}`])
  ];

  try {
    const results = await redisPipeline(cmds);

    const [
      visitsTotalRaw,
      formSubmitTotalRaw,
      chatQTotalRaw,
      chatMsgTotalRaw,
      leadsTotalRaw,
      , // servicesSet (unused directly, leadsByService already has keys)
      leadsByServiceRaw,
      , // pagesSet (unused directly)
      pagesCountRaw,
      chatRecentRaw,
      ...rest
    ] = results;

    const dailyVisitsRaw = rest.slice(0, days.length);
    const dailyLeadsRaw = rest.slice(days.length);

    const toNum = (v) => Number(v) || 0;

    const hashToObj = (arr) => {
      // Upstash HGETALL vraća ravni niz [key, value, key, value, ...]
      const obj = {};
      if (!Array.isArray(arr)) return obj;
      for (let i = 0; i < arr.length; i += 2) {
        obj[arr[i]] = toNum(arr[i + 1]);
      }
      return obj;
    };

    const visitsTotal = toNum(visitsTotalRaw);
    const leadsTotal = toNum(leadsTotalRaw);

    const dailyVisits = days.map((date, i) => ({ date, visits: toNum(dailyVisitsRaw[i]) }));
    const dailyLeads = days.map((date, i) => ({ date, leads: toNum(dailyLeadsRaw[i]) }));

    const chatRecent = (Array.isArray(chatRecentRaw) ? chatRecentRaw : [])
      .map((s) => { try { return JSON.parse(s); } catch { return null; } })
      .filter(Boolean);

    res.status(200).json({
      ok: true,
      visitsTotal,
      leadsTotal,
      conversionRate: visitsTotal > 0 ? Number(((leadsTotal / visitsTotal) * 100).toFixed(1)) : 0,
      formSubmitTotal: toNum(formSubmitTotalRaw),
      chatQuestionsTotal: toNum(chatQTotalRaw) + toNum(chatMsgTotalRaw),
      leadsByService: hashToObj(leadsByServiceRaw),
      pagesCount: hashToObj(pagesCountRaw),
      chatRecent,
      dailyVisits,
      dailyLeads
    });
  } catch (e) {
    if (e.code === 'KV_NOT_CONFIGURED') {
      return res.status(200).json({ ok: false, reason: 'kv_not_configured' });
    }
    console.error('stats error', e);
    return res.status(500).json({ error: 'Dohvaćanje statistike nije uspjelo.' });
  }
}
