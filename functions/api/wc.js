// WearCheckout webhook → GitHub "Mağaza verisi" işi (1 Oca 2027, kullanıcı: "yarım saatin dışında wearcheckout'a bildirim
// geldiğinde de sistem otomatik güncellensin ve bana bilgi gelsin"). Cloudflare Pages Function: POST /api/wc.
// İmza (WearCheckout-Signature: t=…,v1=… HMAC-SHA256 "t.body", WC_SECRET) doğrulanır, 5 dk'dan eski t reddedilir; sonra
// GitHub workflow_dispatch (GH_TOKEN: yalnızca sparklework/garmin, Actions yazma). Gövde okunmaz ve saklanmaz: panel ve
// telefon bildirimi GitHub işinden gelir (store_watch + wc_sync), kişi bilgisi buradan hiçbir yere gitmez.
const enc = new TextEncoder();

async function valid(body, header, secret) {
  const p = Object.fromEntries((header || '').split(',').map((x) => x.split('=')));
  if (!p.t || !p.v1 || Math.abs(Date.now() / 1000 - Number(p.t)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`${p.t}.${body}`)));
  const want = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (want.length !== p.v1.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ p.v1.charCodeAt(i);
  return d === 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.WC_SECRET || !env.GH_TOKEN) return new Response('not configured', { status: 503 });
  const body = await request.text();
  if (!(await valid(body, request.headers.get('WearCheckout-Signature'), env.WC_SECRET))) {
    return new Response('bad signature', { status: 401 });
  }
  const r = await fetch('https://api.github.com/repos/sparklework/garmin/actions/workflows/veri.yml/dispatches', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'sparklework-wc-hook', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: 'main' }),
  });
  // GitHub düşerse WearCheckout 3 gün yeniden dener
  return new Response(r.ok ? 'ok' : 'github ' + r.status, { status: r.ok ? 200 : 502 });
}

export function onRequest() {
  return new Response('POST only', { status: 405 });
}
