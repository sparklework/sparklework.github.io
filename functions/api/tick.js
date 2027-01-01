// Saatlik yedek tetik (1 Oca 2027, kullanıcı: GitHub zamanlaması 3 kez tetiklemedi, "yedeği kur"). Cloudflare Pages Function:
// GET /api/tick. Cloudflare cron Worker'ı (tools/cf-tick) her saat :38'de (GitHub'ın :23'üne 15 dk pay) ve 06:12 UTC'de çağırır.
// "Mağaza verisi" işi son 45 dakikada (GitHub zamanlaması, WearCheckout olayı ya da elle) başlamışsa hiçbir şey yapmaz,
// yoksa workflow_dispatch gönderir (mevcut GH_TOKEN; yeni sır yok). Sır istemediği için herkese açık: en kötü durumda
// 45 dakikada bir çalışma, zamanlamanın kendisiyle aynı. ?digest=1 yalnızca 06:00–06:59 UTC'de (09:00 TR) sabah özetini ister.
const API = 'https://api.github.com/repos/sparklework/garmin/actions/workflows/veri.yml';

export async function onRequestGet({ request, env }) {
  if (!env.GH_TOKEN) return new Response('not configured', { status: 503 });
  const h = { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'sparklework-tick' };
  const digest = new URL(request.url).searchParams.get('digest') === '1' && new Date().getUTCHours() === 6;
  const runs = await fetch(`${API}/runs?per_page=5`, { headers: h });
  if (!runs.ok) return new Response('github ' + runs.status, { status: 502 });
  const list = (await runs.json()).workflow_runs || [];
  const now = Date.now();
  // sabah özeti: bugün (UTC) özet çalışması olduysa tekrar yok; saatlik: son 45 dakikada herhangi bir çalışma varsa yok
  const recent = list.find((r) => now - Date.parse(r.created_at) < 45 * 60 * 1000);
  if (digest) {
    const today = new Date().toISOString().slice(0, 10);
    // GitHub'ın kendi 06:02 zamanlaması bugün çalıştıysa özet gitti (Worker 06:12'de, tek sefer çağırır)
    const done = list.find((r) => r.event === 'schedule' && r.created_at.startsWith(today + 'T06'));
    if (done) return new Response('skip digest: ' + done.created_at);
  } else if (recent) {
    return new Response('skip: ' + recent.event + ' ' + recent.created_at);
  }
  const r = await fetch(`${API}/dispatches`, {
    method: 'POST',
    headers: { ...h, 'Content-Type': 'application/json' },
    body: JSON.stringify(digest ? { ref: 'main', inputs: { digest: 'true' } } : { ref: 'main' }),
  });
  return new Response(r.ok ? (digest ? 'dispatched digest' : 'dispatched') : 'github ' + r.status, { status: r.ok ? 200 : 502 });
}

export function onRequest() {
  return new Response('GET only', { status: 405 });
}
