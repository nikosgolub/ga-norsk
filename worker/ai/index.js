// AI proxy for Gå! (Gemini key stays here). Deploy: cd worker/ai && npx wrangler@4 deploy
// Guard (owner 1.12): only the app's page (Origin), only real Telegram users (initData signed by the bot token),
// at most LIMIT_USER requests per user per day and LIMIT_DAY for everyone together (spend cap). Counters in KV (LIMITS).
const ALLOWED = ['https://nikosgolub.github.io'];
const LIMIT_USER = 100, LIMIT_DAY = 1500, INIT_MAX_AGE = 7 * 86400;

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(key, msg){
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
}
// Telegram Mini App initData check (core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app):
// secret = HMAC_SHA256("WebAppData", bot_token); hash = hex(HMAC_SHA256(secret, sorted "key=value" lines without hash)).
export async function verifyInit(initData, tokens, now = Date.now() / 1000){
  if(!initData) return null;
  const q = new URLSearchParams(initData), hash = q.get('hash');
  if(!hash) return null;
  q.delete('hash');
  const check = [...q.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  for(const t of tokens){
    if(!t) continue;
    if(hex(await hmac(await hmac('WebAppData', t), check)) !== hash) continue;
    const age = now - Number(q.get('auth_date') || 0);
    if(!(age < INIT_MAX_AGE)) return null;
    try{ const u = JSON.parse(q.get('user') || '{}'); return u.id ? String(u.id) : null; }catch(e){ return null; }
  }
  return null;
}
// Daily counters; KV is eventually consistent, so the limits are approximate (fine for a cost guard).
async function spend(kv, uid){
  if(!kv) return null;
  const day = new Date().toISOString().slice(0, 10), ku = 'u:' + uid + ':' + day, ka = 'all:' + day;
  const [u, a] = await Promise.all([kv.get(ku), kv.get(ka)]).then(r => r.map(x => +x || 0));
  if(u >= LIMIT_USER || a >= LIMIT_DAY) return 'quota';
  await Promise.all([kv.put(ku, String(u + 1), { expirationTtl: 172800 }), kv.put(ka, String(a + 1), { expirationTtl: 172800 })]);
  return null;
}

// Предпочитаемые модели. Если Google их переименует — воркер сам найдёт живую (см. discoverModels).
// 3.12: 2.5-flash is retired (404) and the flash models return 503 «high demand» at peaks → a lite model is the fallback (Google's own suggestion).
// lite goes first: answers in ~1 s and is enough for 1–3 sentence hints; the full flash models stay as fallbacks.
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.5-flash'];

const BAD = /preview|exp|thinking|image|audio|tts|live|embedding|vision|learnlm|gemma/i;

const CALL_TIMEOUT = 20000;   // мс на один запрос к модели, чтобы зависание не съедало минуту
const MAX_TOKENS = 1024;      // ответу нужно 2-3 предложения, но с запасом на «размышления»

// Кеш рабочей модели на время жизни изолята — чтобы не спрашивать список каждый раз.
let cachedModel = null;
let cachedList = null;

function cors(origin) {
  const ok = ALLOWED.includes(origin) ? origin : ALLOWED[0];
  return {
    'Access-Control-Allow-Origin': ok,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Tg-Init',
    'Access-Control-Max-Age': '86400'
  };
}

function version(name) {
  const m = name.match(/gemini-(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

// Модели Gemini по умолчанию «размышляют» перед ответом, и на коротком разборе
// ошибки это даёт десятки секунд ожидания на ровном месте. Просим минимум:
// у 2.5 размышления выключаются в ноль, у 3.x полностью выключить нельзя — ставим low.
function thinkCfg(model) {
  const v = version(model);
  if (v >= 3) return { thinkingLevel: 'low' };
  if (v >= 2.5) return { thinkingBudget: 0 };
  return null;
}

// Спрашиваем у Google, какие модели реально доступны этому ключу.
async function discoverModels(key) {
  if (cachedList) return cachedList;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${key}&pageSize=200`,
      { signal: AbortSignal.timeout(CALL_TIMEOUT) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const list = (data.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(n => n.indexOf('flash') >= 0 && !BAD.test(n))
      .sort((a, b) => {
        const dv = version(b) - version(a);
        if (dv) return dv;
        const la = a.indexOf('lite') >= 0 ? 1 : 0;
        const lb = b.indexOf('lite') >= 0 ? 1 : 0;
        return la - lb;
      });
    cachedList = list;
    return list;
  } catch (e) {
    return [];
  }
}

function buildPayload(prompt, wantJson, think) {
  const cfg = wantJson
    ? { responseMimeType: 'application/json', temperature: 0.4 }
    : { temperature: 0.5 };
  cfg.maxOutputTokens = MAX_TOKENS;
  if (think) cfg.thinkingConfig = think;
  return { contents: [{ parts: [{ text: prompt }] }], generationConfig: cfg };
}

async function once(model, key, payload) {
  let res;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(CALL_TIMEOUT)
      }
    );
  } catch (e) {
    const timedOut = String(e && e.name) === 'TimeoutError';
    return { ok: false, status: timedOut ? 'timeout' : 'network', detail: String(e).slice(0, 120) };
  }
  if (res.ok) {
    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map(p => p.text || '')
      .join('')
      .trim();
    if (text) return { ok: true, text };
    return { ok: false, status: 200, detail: 'пустой ответ (возможно, сработал фильтр)' };
  }
  let detail = '';
  try {
    const raw = await res.text();
    try { detail = JSON.parse(raw)?.error?.message || raw; } catch (e) { detail = raw; }
  } catch (e) { detail = 'нет тела ответа'; }
  return { ok: false, status: res.status, detail: String(detail).slice(0, 300) };
}

// Потоковый ответ: слова идут к человеку по мере генерации. Даже если модель
// думает двадцать секунд, первые слова появляются через одну-две, и ожидание
// перестаёт быть ожиданием.
async function streamModel(model, key, prompt) {
  const think = thinkCfg(model);
  let res;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(prompt, false, think)),
        signal: AbortSignal.timeout(CALL_TIMEOUT)
      }
    );
  } catch (e) {
    return { ok: false, status: String(e && e.name) === 'TimeoutError' ? 'timeout' : 'network',
             detail: String(e).slice(0, 120) };
  }
  // Заголовки приходят раньше тела, поэтому отказ ещё можно отдать обычным JSON.
  if (!res.ok || !res.body) {
    let detail = '';
    try { const raw = await res.text(); try { detail = JSON.parse(raw)?.error?.message || raw; } catch (e) { detail = raw; } }
    catch (e) { detail = 'нет тела ответа'; }
    return { ok: false, status: res.status, detail: String(detail).slice(0, 300) };
  }
  return { ok: true, body: res.body };
}

// Перекладываем поток Gemini в свой: наружу уходит только текст, без внутренностей.
function pipeStream(body, model, started) {
  const { readable, writable } = new TransformStream();
  const enc = new TextEncoder(), dec = new TextDecoder();
  const w = writable.getWriter();
  const send = o => w.write(enc.encode('data: ' + JSON.stringify(o) + '\n\n'));
  (async () => {
    const reader = body.getReader();
    let buf = '', any = false;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          const raw = line.slice(5).trim();
          if (!raw || raw === '[DONE]') continue;
          let j; try { j = JSON.parse(raw); } catch (e) { continue; }
          const t = (j?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
          if (t) { any = true; await send({ t: t }); }
        }
      }
      await send({ done: true, model: model, ms: Date.now() - started, empty: !any });
    } catch (e) {
      await send({ error: 'stream', detail: String(e).slice(0, 120) });
    }
    try { await w.close(); } catch (e) {}
  })();
  return readable;
}

async function callModel(model, key, prompt, wantJson) {
  const think = thinkCfg(model);
  const r = await once(model, key, buildPayload(prompt, wantJson, think));
  // Модель не знает про настройку размышлений — повторяем без неё, чтобы не потерять ответ.
  if (!r.ok && think && r.status === 400 && /think/i.test(r.detail || '')) {
    return await once(model, key, buildPayload(prompt, wantJson, null));
  }
  return r;
}

function reasonOf(tried) {
  const codes = tried.map(t => t.status);
  if (codes.includes(429)) return 'quota';
  if (codes.some(c => c === 401 || c === 403)) return 'key';
  if (codes.every(c => c === 404)) return 'model';
  if (codes.includes(400)) return 'key';
  return 'other';
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = { ...cors(origin), 'Content-Type': 'application/json' };

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (request.method !== 'POST') {
      return new Response('POST only', { status: 405, headers: cors(origin) });
    }
    if (!ALLOWED.includes(origin)) {
      return new Response(JSON.stringify({ error: 'forbidden', reason: 'origin', origin }), { status: 403, headers });
    }
    if (!env.GEMINI_KEY) {
      return new Response(JSON.stringify({ error: 'upstream', reason: 'key', tried: [] }), { status: 500, headers });
    }

    const uid = await verifyInit(request.headers.get('X-Tg-Init') || '', [env.BOT_TOKEN, env.BOT_TOKEN_OLD]);
    if (!uid) {
      return new Response(JSON.stringify({ error: 'forbidden', reason: 'auth' }), { status: 401, headers });
    }
    if (await spend(env.LIMITS, uid)) {
      return new Response(JSON.stringify({ error: 'limit', reason: 'quota' }), { status: 429, headers });
    }

    let body;
    try { body = await request.json(); }
    catch (e) { return new Response(JSON.stringify({ error: 'bad json' }), { status: 400, headers }); }

    const prompt = String(body.prompt || '').slice(0, 12000);
    const wantJson = !!body.json;
    // Потоком отдаём только обычный текст: JSON нужен целиком, по кускам он бесполезен.
    const wantStream = !!body.stream && !wantJson;
    if (!prompt) {
      return new Response(JSON.stringify({ error: 'empty prompt' }), { status: 400, headers });
    }

    const started = Date.now();
    const tried = [];
    const seen = new Set();
    const sseHeaders = { ...cors(origin), 'Content-Type': 'text/event-stream; charset=utf-8',
                         'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' };

    // 1) сначала та, что сработала в прошлый раз, потом список предпочтений
    const queue = [];
    if (cachedModel) queue.push(cachedModel);
    for (const m of MODELS) if (!queue.includes(m)) queue.push(m);

    for (const model of queue) {
      if (seen.has(model)) continue;
      seen.add(model);
      let r;
      try {
        r = wantStream ? await streamModel(model, env.GEMINI_KEY, prompt)
                       : await callModel(model, env.GEMINI_KEY, prompt, wantJson);
      }
      catch (e) { tried.push({ model, status: 'network', detail: String(e).slice(0, 120) }); continue; }
      if (r.ok) {
        cachedModel = model;
        if (r.body) return new Response(pipeStream(r.body, model, started), { headers: sseHeaders });
        return new Response(JSON.stringify({ text: r.text, model, ms: Date.now() - started }), { headers });
      }
      if (cachedModel === model) cachedModel = null;
      tried.push({ model, status: r.status, detail: r.detail });
      if (r.status === 429) break; // квота кончилась — другие модели не помогут
    }

    // 2) ничего из списка не подошло — спрашиваем у Google живые модели
    if (!tried.some(t => t.status === 429)) {
      const found = await discoverModels(env.GEMINI_KEY);
      // untried models only; lite first: when the full flash models are overloaded, the lite ones usually still answer
      const rest = found.filter(m => !seen.has(m)).sort((a, b) => (b.indexOf('lite') >= 0) - (a.indexOf('lite') >= 0));
      for (const model of rest.slice(0, 4)) {
        if (seen.has(model)) continue;
        seen.add(model);
        let r;
        try {
          r = wantStream ? await streamModel(model, env.GEMINI_KEY, prompt)
                         : await callModel(model, env.GEMINI_KEY, prompt, wantJson);
        }
        catch (e) { tried.push({ model, status: 'network', detail: String(e).slice(0, 120) }); continue; }
        if (r.ok) {
          cachedModel = model;
          if (r.body) return new Response(pipeStream(r.body, model, started), { headers: sseHeaders });
          return new Response(JSON.stringify({ text: r.text, model, ms: Date.now() - started }), { headers });
        }
        tried.push({ model, status: r.status, detail: r.detail });
        if (r.status === 429) break;
      }
    }

    return new Response(
      JSON.stringify({ error: 'upstream', reason: reasonOf(tried), tried, ms: Date.now() - started }),
      { status: 502, headers }
    );
  }
};
