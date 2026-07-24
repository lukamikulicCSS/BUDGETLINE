// Mali helper koji govori s Vercel KV (Upstash Redis) preko REST API-ja.
// Ne treba nikakav npm paket — samo fetch, pa radi i na statičnom projektu.
//
// Vercel KV bazu treba spojiti u Vercel dashboardu:
// Project → Storage → Create Database → KV → Connect to Project
// Time se automatski postave env varijable KV_REST_API_URL i KV_REST_API_TOKEN.

export async function redisPipeline(commands) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    const err = new Error('KV_NOT_CONFIGURED');
    err.code = 'KV_NOT_CONFIGURED';
    throw err;
  }

  const resp = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commands)
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Redis pipeline failed (${resp.status}): ${text}`);
  }

  const data = await resp.json();
  // Upstash vraća niz { result } ili { error } objekata, jedan po komandi
  return data.map((entry) => entry.result);
}
