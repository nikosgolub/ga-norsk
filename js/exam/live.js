// Exam recognition engines (EXAM-SPEC: built-in recognizer first, ga-stt fallback where it is missing).
// Built-in = webkitSpeechRecognition nb-NO (Apple on iOS): live text while the person speaks, so the result is ready right after «Готово».
// Fallback = raw PCM through rec.js, sent to ga-stt in ≤25 s pieces after the take (no live text, the result waits for the server).
import { micSupport, openMic, record, transcribe } from './rec.js?v=eccbbe1f7f';

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const engine = () => (SR() ? 'builtin' : micSupport().gum && micSupport().audio ? 'stt' : null);
const errOf = e => (e && (e.error || e.name || e.message)) || String(e);
export const micDenied = err => /not-allowed|service-not-allowed|NotAllowed|Permission/i.test(err || '');

// Whole-dialog take. onText(heardSoFar) on every change (built-in only), onLevel(0..1) for the mic rings.
// → { stop(): Promise<{ heard, err, sec }> }   (stop() is also what «Готово» and the auto-finish call)
export function take({ onText, onLevel, maxMs = 6 * 60000 } = {}){
  return engine() === 'builtin' ? takeBuiltin({ onText, onLevel, maxMs }) : takeStt({ onLevel, maxMs });
}
function takeBuiltin({ onText, onLevel, maxMs }){
  const Rec = SR(), done = [], t0 = Date.now();
  let cur = [], r = null, stopping = false, err = '', fin, ended = false;
  const out = new Promise(res => { fin = res; });
  const heard = () => done.concat(cur).join(' ').trim();
  const finish = () => { if(ended) return; ended = true; clearTimeout(cap); if(cur.length){ done.push(cur.join(' ')); cur = []; } fin({ heard: heard(), err, sec: (Date.now() - t0) / 1000 }); };
  const start = () => {                                   // iOS ends a recognition session by itself (~1 min, or a long pause): restart and keep the text
    r = new Rec(); r.lang = 'nb-NO'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = e => { cur = [...e.results].map(x => x[0].transcript); if(onLevel) onLevel(1); if(onText) onText(heard()); };
    r.onerror = e => { if(e.error !== 'no-speech' && e.error !== 'aborted') err = e.error || 'error'; };
    r.onend = () => {
      if(cur.length){ done.push(cur.join(' ')); cur = []; }
      if(stopping || err || Date.now() - t0 > maxMs) return finish();
      try{ start(); }catch(e){ err = errOf(e); finish(); }
    };
    r.start();
  };
  const cap = setTimeout(() => api.stop(), maxMs);
  const api = { stop: () => { stopping = true; try{ r.stop(); }catch(e){ finish(); } setTimeout(finish, 2500); return out; } };   // onend may never come (webview quirks)
  try{ start(); }catch(e){ err = errOf(e); finish(); }
  return api;
}
function takeStt({ onLevel, maxMs }){
  let h = null, fin, stopped = false;
  const out = new Promise(res => { fin = res; });
  openMic().then(() => {
    h = record({ maxMs, silenceMs: 1e9, waitMs: 1e9, pcm: true, onLevel });
    if(stopped) h.stop();
    return h.done;
  }).then(async r => {
    if(r.dead) return fin({ heard: '', err: 'audio-capture', sec: r.sec });
    const parts = splitPcm(r.pcm, 16000, 25);
    try{ const t = await Promise.all(parts.map(p => transcribe(p))); fin({ heard: t.map(x => x.text).join(' ').trim(), err: '', sec: r.sec }); }
    catch(e){ fin({ heard: '', err: 'network', sec: r.sec }); }
  }).catch(e => fin({ heard: '', err: errOf(e), sec: 0 }));
  return { stop: () => { stopped = true; if(h) h.stop(); return out; } };
}
// cut on the quietest 100 ms near each 25 s mark, so a piece rarely splits a word
function splitPcm(x, rate, maxSec){
  const out = [], max = maxSec * rate, win = rate / 10;
  let a = 0;
  while(x.length - a > max){
    let best = a + max, bestE = Infinity;
    for(let s = a + max - 4 * rate; s + win <= a + max; s += win / 2){
      let e = 0; for(let i = s; i < s + win; i++) e += x[i] * x[i];
      if(e < bestE){ bestE = e; best = s + win / 2; }
    }
    out.push(wav(x.subarray(a, best), rate)); a = best;
  }
  out.push(wav(x.subarray(a), rate));
  return out;
}
function wav(x, rate){
  const b = new ArrayBuffer(44 + x.length * 2), v = new DataView(b), w = (o, s) => { for(let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true);
  for(let i = 0; i < x.length; i++){ const s = Math.max(-1, Math.min(1, x[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
  return new Blob([b], { type: 'audio/wav' });
}

// One line (retry). Stops by itself 1.5 s after the last recognized word (built-in) or after 1.2 s of silence (fallback).
// → { stop(), done: Promise<{ heard, err, sec }> }
export function once({ onText, onLevel, silenceMs = 1500, waitMs = 8000, maxMs = 20000 } = {}){
  const t0 = Date.now();
  if(engine() !== 'builtin'){
    let h = null, stopped = false;
    const done = openMic().then(() => { h = record({ maxMs, waitMs, onLevel }); if(stopped) h.stop(); return h.done; })
      .then(async r => {
        if(!r.speech) return { heard: '', err: r.dead ? 'audio-capture' : '', sec: r.sec };
        try{ return { heard: (await transcribe(r.wav)).text, err: '', sec: r.sec }; }catch(e){ return { heard: '', err: 'network', sec: r.sec }; }
      }).catch(e => ({ heard: '', err: errOf(e), sec: 0 }));
    return { stop: () => { stopped = true; if(h) h.stop(); }, done };
  }
  const Rec = SR(); let r, fin, ended = false, text = '', kept = '', err = '', quiet = null, stopping = false, restarts = 0, lastText = 0;
  const done = new Promise(res => { fin = res; });
  const finish = () => { if(ended) return; ended = true; clearTimeout(quiet); clearTimeout(cap); fin({ heard: text.trim(), err, sec: (Date.now() - t0) / 1000 }); };
  const stop = () => { stopping = true; try{ r.stop(); }catch(e){ finish(); } setTimeout(finish, 2000); };
  const cap = setTimeout(stop, maxMs);
  quiet = setTimeout(stop, waitMs);                                       // nothing said at all
  try{
    start();
  }catch(e){ err = errOf(e); finish(); }
  return { stop, done };
  // iOS ends a session right after it starts when the audio route changes (the cue line just stopped playing): restart, keep the text
  function start(){
    let got = '';
    r = new Rec(); r.lang = 'nb-NO'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = e => { got = [...e.results].map(x => x[0].transcript).join(' '); text = (kept + ' ' + got).trim(); lastText = Date.now(); if(onLevel) onLevel(1); if(onText) onText(text); clearTimeout(quiet); quiet = setTimeout(stop, silenceMs); };
    r.onerror = e => { if(e.error === 'audio-capture' && !text && Date.now() - t0 < 3000) return;   // mic busy right after the cue: retried by onend
      if(e.error !== 'no-speech' && e.error !== 'aborted') err = e.error || 'error'; };
    r.onend = () => {
      kept = text;
      if(stopping || err || ended || Date.now() - t0 > maxMs || restarts >= 6) return finish();
      if(got && Date.now() - lastText > silenceMs) return finish();
      restarts++; setTimeout(() => { if(ended || stopping) return finish(); try{ start(); }catch(e){ err = errOf(e); finish(); } }, 300);   // let the audio route settle
    };
    r.start();
  }
}
