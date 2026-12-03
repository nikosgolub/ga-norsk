import { TG, inTelegram } from '../core/tg.js?v=3c86ab11c9';
// Microphone capture for the exam: raw PCM through Web Audio (no MediaRecorder: iOS gives mp4/AAC that the
// recognizer may not decode), stops by itself after ~1.2 s of silence once speech started, returns a 16 kHz mono WAV.
const TARGET = 16000;

export const micSupport = () => ({
  gum: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  audio: !!(window.AudioContext || window.webkitAudioContext),
  sr: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
});

let ctx = null, stream = null, live = null;   // live: keeps the audio nodes referenced (Chrome/WebKit can GC an unreferenced ScriptProcessor mid-recording)
// must run inside a tap (iOS unlocks audio and asks for the microphone only from a user gesture)
export async function openMic(){
  if(!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if(ctx.state === 'suspended') await ctx.resume();
  if(!stream || !stream.active) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  return stream;
}
export function closeMic(){ if(stream) stream.getTracks().forEach(t => t.stop()); stream = null; }

// → Promise<{ wav: Blob, sec, speech: bool, dead: bool (no audio frames at all) }>; handle.stop() ends it early (tap «Стоп»)
export function record({ onLevel, maxMs = 12000, silenceMs = 1200, waitMs = 6000 } = {}){
  const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), mute = ctx.createGain();
  mute.gain.value = 0; src.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
  live = { src, proc, mute };
  const chunks = [], rate = ctx.sampleRate, t0 = performance.now();
  let speech = false, lastLoud = 0, done, stopped = false, floor = 0.01, dead = false;
  const p = new Promise(r => { done = r; });
  let frames = 0; const dog = setTimeout(() => { if(!frames){ dead = true; stop(); } }, 2500);
  const stop = () => {
    if(stopped) return; stopped = true;
    clearTimeout(dog); live = null;
    try{ proc.disconnect(); src.disconnect(); mute.disconnect(); }catch(e){}
    const len = chunks.reduce((a, c) => a + c.length, 0), all = new Float32Array(len); let o = 0;
    chunks.forEach(c => { all.set(c, o); o += c.length; });
    const y = resample(all, rate, TARGET);
    done({ wav: toWav(y, TARGET), pcm: y, sec: len / rate, speech, dead });
  };
  proc.onaudioprocess = e => {
    if(stopped) return;
    frames++; const x = new Float32Array(e.inputBuffer.getChannelData(0)); chunks.push(x);
    let s = 0; for(let i = 0; i < x.length; i++) s += x[i] * x[i];
    const rms = Math.sqrt(s / x.length), now = performance.now() - t0;
    if(now < 300) floor = Math.min(0.05, Math.max(floor, rms * 1.5));   // first 0.3 s = room noise; capped, so speaking right away still counts
    if(rms > Math.max(0.02, floor * 2)){ speech = true; lastLoud = now; }
    if(onLevel) onLevel(Math.min(1, rms * 8));
    if(now > maxMs || (speech && now - lastLoud > silenceMs) || (!speech && now > waitMs)) stop();
  };
  return { done: p, stop };
}

function resample(x, from, to){
  if(from === to) return x;
  const r = from / to, n = Math.floor(x.length / r), y = new Float32Array(n);
  for(let i = 0; i < n; i++){                                   // box filter = cheap low-pass before decimation
    const a = Math.floor(i * r), b = Math.min(x.length, Math.floor((i + 1) * r)); let s = 0;
    for(let k = a; k < b; k++) s += x[k];
    y[i] = s / Math.max(1, b - a);
  }
  return y;
}
function toWav(x, rate){
  const b = new ArrayBuffer(44 + x.length * 2), v = new DataView(b), w = (o, s) => { for(let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true);
  for(let i = 0; i < x.length; i++){ const s = Math.max(-1, Math.min(1, x[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
  return new Blob([b], { type: 'audio/wav' });
}

export const STT_URL = 'https://ga-stt.nikosgolub.workers.dev';
export async function transcribe(wav){
  const t0 = performance.now();
  const init = inTelegram ? TG.initData : (window.__gaInit || '');   // the worker checks signed Telegram initData (3.12); __gaInit = test hook
  const r = await fetch(STT_URL, { method: 'POST', headers: { 'Content-Type': 'audio/wav', 'X-Tg-Init': init }, body: wav });
  const j = await r.json().catch(() => ({}));
  if(!r.ok) throw new Error(j.error || ('http ' + r.status));
  return { text: j.text || '', ms: Math.round(performance.now() - t0) };
}
