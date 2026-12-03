// Speech-to-text for the exam: the app POSTs a 16 kHz mono WAV, gets back what Whisper heard.
// The expected line is never sent here: a prompt with the right answer makes the model "hear" it (false passes).
const ORIGINS = ['https://nikosgolub.github.io'];
const MODEL = '@cf/openai/whisper-large-v3-turbo';
const MAX_BYTES = 1_000_000;                  // ~30 s of 16 kHz PCM16
// Guard (EASY-START §2, 3.12 — Speak now sends a line per tap): signed Telegram initData + daily caps, counters in the AI worker's KV (LIMITS, prefix stt:).
// ~3 s per line: 400/user/day ≈ 20 audio-min; 8000/day for everyone ≈ 400 audio-min (cost cap).
const OPEN_UNTIL = Date.parse('2026-12-10');   // app versions before 2.43 send no header: let them through (under the 'anon' cap) for a week
const LIMIT_USER = 400, LIMIT_DAY = 8000, INIT_MAX_AGE = 7 * 86400;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(key, msg){
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
}
// same check as worker/ai verifyInit (core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
export async function verifyInit(initData, tokens, now = Date.now() / 1000){
  if(!initData) return null;
  const q = new URLSearchParams(initData), hash = q.get('hash');
  if(!hash) return null;
  q.delete('hash');
  const check = [...q.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  for(const t of tokens){
    if(!t) continue;
    if(hex(await hmac(await hmac('WebAppData', t), check)) !== hash) continue;
    if(!(now - Number(q.get('auth_date') || 0) < INIT_MAX_AGE)) return null;
    try{ const u = JSON.parse(q.get('user') || '{}'); return u.id ? String(u.id) : null; }catch(e){ return null; }
  }
  return null;
}
async function spend(kv, uid){
  if(!kv) return null;
  const day = new Date().toISOString().slice(0, 10), ku = 'stt:u:' + uid + ':' + day, ka = 'stt:all:' + day;
  const [u, a] = await Promise.all([kv.get(ku), kv.get(ka)]).then(r => r.map(x => +x || 0));
  if(u >= LIMIT_USER || a >= LIMIT_DAY) return 'quota';
  await Promise.all([kv.put(ku, String(u + 1), { expirationTtl: 172800 }), kv.put(ka, String(a + 1), { expirationTtl: 172800 })]);
  return null;
}

const json = (o, status, cors) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
function b64(buf){
  const u = new Uint8Array(buf); let s = '';
  for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

export default {
  async fetch(req, env){
    const origin = req.headers.get('Origin') || '';
    const allowed = ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const cors = { 'Access-Control-Allow-Origin': allowed ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Tg-Init', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
    if(req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if(req.method !== 'POST' || !allowed) return json({ error: 'forbidden' }, 403, cors);
    const init = req.headers.get('X-Tg-Init');
    const uid = init === null && Date.now() < OPEN_UNTIL ? 'anon' : await verifyInit(init || '', [env.BOT_TOKEN, env.BOT_TOKEN_OLD]);
    if(!uid) return json({ error: 'auth' }, 401, cors);
    if(await spend(env.LIMITS, uid)) return json({ error: 'quota' }, 429, cors);
    const buf = await req.arrayBuffer();
    if(!buf.byteLength) return json({ error: 'empty' }, 400, cors);
    if(buf.byteLength > MAX_BYTES) return json({ error: 'too_long' }, 413, cors);
    const t0 = Date.now();
    try{
      const r = await env.AI.run(MODEL, { audio: b64(buf), language: 'no', vad_filter: true });
      return json({ text: (r.text || '').trim(), ms: Date.now() - t0 }, 200, cors);
    }catch(e){
      return json({ error: 'stt', detail: String(e && e.message || e).slice(0, 200) }, 502, cors);
    }
  },
};
