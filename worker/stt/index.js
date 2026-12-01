// Speech-to-text for the exam: the app POSTs a 16 kHz mono WAV, gets back what Whisper heard.
// The expected line is never sent here: a prompt with the right answer makes the model "hear" it (false passes).
const ORIGINS = ['https://nikosgolub.github.io'];
const MODEL = '@cf/openai/whisper-large-v3-turbo';
const MAX_BYTES = 1_000_000;                  // ~30 s of 16 kHz PCM16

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
    const cors = { 'Access-Control-Allow-Origin': allowed ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
    if(req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if(req.method !== 'POST' || !allowed) return json({ error: 'forbidden' }, 403, cors);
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
