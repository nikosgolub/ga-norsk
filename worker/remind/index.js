// Morning reminder for Gå! (EASY-START §3, AD 3.12). One KV key per user: r:<uid>, everything in its metadata so the cron reads the whole
// list with list() alone: { m: send minute in UTC (0..1439), tz: device offset in minutes (local = UTC + tz), s: local day last sent, d: local day counted }.
// App → POST /sub { t: 'HH:MM', tz } · POST /unsub · POST /done { tz } (the day reached 3 h) — all with the signed initData in X-Tg-Init.
// Cron */15: users whose minute fell in the last 15 min get «Доброе утро! …» + a WebApp button, unless today is already counted or sent.
// Bot says 403 (blocked / never started) → the key is deleted silently; the app shows the toggle off at its next sync (GET /state).
const ORIGINS = ['https://nikosgolub.github.io'];
const APP_URL = 'https://nikosgolub.github.io/ga-norsk/';
const INIT_MAX_AGE = 7 * 86400;
// AD 3.12: the wording follows the chosen local time (before 12:00 = morning) and the app language (md.l)
const TEXTS = { ru: ['Доброе утро! Первый час — матрице, соцсети подождут. Gå!', 'Пора на матрицу: сегодня ещё не набралось трёх часов. Gå!'],
                en: ['Good morning! The first hour goes to the matrix, social media can wait. Gå!', 'Time for the matrix: today\'s three hours aren\'t done yet. Gå!'] };
export const textFor = md => { const local = ((md.m + md.tz) % 1440 + 1440) % 1440; return (TEXTS[md.l] || TEXTS.ru)[local < 720 ? 0 : 1]; };

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(key, msg){
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
}
// same check as worker/ai verifyInit
export async function verifyInit(initData, token, now = Date.now() / 1000){
  if(!initData || !token) return null;
  const q = new URLSearchParams(initData), hash = q.get('hash');
  if(!hash) return null;
  q.delete('hash');
  const check = [...q.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  if(hex(await hmac(await hmac('WebAppData', token), check)) !== hash) return null;
  if(!(now - Number(q.get('auth_date') || 0) < INIT_MAX_AGE)) return null;
  try{ const u = JSON.parse(q.get('user') || '{}'); return u.id ? String(u.id) : null; }catch(e){ return null; }
}
const localDay = (tz, now = Date.now()) => new Date(now + tz * 60000).toISOString().slice(0, 10);
const okTz = tz => Number.isInteger(tz) && tz >= -840 && tz <= 840;
export const utcMinute = (t, tz) => { const [h, m] = String(t).split(':').map(Number); return ((h * 60 + m - tz) % 1440 + 1440) % 1440; };
// due: the send minute lies in (now-15, now] on the UTC clock (wraps at midnight)
export const due = (m, nowMin) => ((nowMin - m) % 1440 + 1440) % 1440 < 15;

async function send(env, uid, md){
  const r = await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: uid, text: textFor(md), reply_markup: { inline_keyboard: [[{ text: md.l === 'en' ? 'Open' : 'Открыть', web_app: { url: APP_URL } }]] } }) });
  return r.status;
}
export async function tick(env, now = Date.now()){
  const nowMin = Math.floor(now / 60000) % 1440; let cursor, sent = 0;
  do{
    const page = await env.SUBS.list({ prefix: 'r:', cursor }); cursor = page.list_complete ? null : page.cursor;
    for(const k of page.keys){
      const md = k.metadata; if(!md || !due(md.m, nowMin)) continue;
      const day = localDay(md.tz, now); if(md.s === day || md.d === day) continue;
      const uid = k.name.slice(2), st = await send(env, uid, md);
      if(st === 403 || st === 400) await env.SUBS.delete(k.name);             // blocked the bot / never started it / chat gone
      else if(st === 200){ sent++; await env.SUBS.put(k.name, '1', { metadata: Object.assign({}, md, { s: day }) }); }
    }
  } while(cursor);
  return sent;
}

const json = (o, status, cors) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
export default {
  async fetch(req, env){
    const origin = req.headers.get('Origin') || '';
    const allowed = ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const cors = { 'Access-Control-Allow-Origin': allowed ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Tg-Init', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
    if(req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if(req.method !== 'POST' || !allowed) return json({ error: 'forbidden' }, 403, cors);
    const uid = await verifyInit(req.headers.get('X-Tg-Init') || '', env.BOT_TOKEN);
    if(!uid) return json({ error: 'auth' }, 401, cors);
    const path = new URL(req.url).pathname, body = await req.json().catch(() => ({})), key = 'r:' + uid;
    const cur = (await env.SUBS.getWithMetadata(key)).metadata;
    if(path === '/state') return json({ on: !!cur }, 200, cors);
    if(path === '/unsub'){ if(cur) await env.SUBS.delete(key); return json({ on: false }, 200, cors); }
    const tz = Number(body.tz);
    if(!okTz(tz)) return json({ error: 'tz' }, 400, cors);
    if(path === '/sub'){
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.t || '')) return json({ error: 't' }, 400, cors);
      await env.SUBS.put(key, '1', { metadata: { m: utcMinute(body.t, tz), tz, l: body.l === 'en' ? 'en' : 'ru', s: cur && cur.s || '', d: cur && cur.d || '' } });
      return json({ on: true }, 200, cors);
    }
    if(path === '/done'){                                                  // only subscribers are stored; others: nothing to do
      if(cur && cur.d !== localDay(tz)) await env.SUBS.put(key, '1', { metadata: Object.assign({}, cur, { d: localDay(tz) }) });
      return json({ ok: true }, 200, cors);
    }
    return json({ error: 'path' }, 404, cors);
  },
  async scheduled(ev, env, ctx){ ctx.waitUntil(tick(env, ev.scheduledTime)); },
};
