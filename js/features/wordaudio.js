// Word audio (WORD-AUDIO SPEC 1.12): mp3 from audio/w/<hash>.mp3 (Pernille via edge-tts, tools/make-word-audio.py) →
// fallback phone voice nb-NO for a missing file → silent if the device has no Norwegian voice.
// Tap 2 on the same button within 4 s = slower, tap 3 = normal again. One sound at a time (word ↔ phrase), the main player pauses.
import * as P from '../core/player.js?v=9a09dcf3de';
import { stopContext } from './ctxaudio.js?v=9a09dcf3de';
import { wordText, wordHash } from './wordhash.js?v=9a09dcf3de';
import { toast } from './toast.js?v=9a09dcf3de';
import { L } from '../core/i18n.js?v=9a09dcf3de';

let a = null, btnOn = null, last = { t: '', at: 0, n: 0 };
const off = () => { if(btnOn){ btnOn.classList.remove('on'); btnOn.removeAttribute('aria-pressed'); btnOn = null; } };
export function stopWord(){ if(a){ a.pause(); a = null; } try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){} off(); }
const nbVoice = () => { try{ return (speechSynthesis.getVoices() || []).find(v => /^(nb|no|nn)([-_]|$)/i.test(v.lang)) || null; }catch(e){ return null; } };
function tts(t, slow, done){
  const v = nbVoice();   // never a non-Norwegian voice (AD review 1.12): no file + no nb voice → say so
  if(!v || !window.SpeechSynthesisUtterance){ done(); toast(L('Озвучки для этого слова пока нет', 'No audio for this word yet'), { ms: 2000 }); return; }
  const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = slow ? .7 : .95;
  u.onend = u.onerror = done; speechSynthesis.cancel(); speechSynthesis.speak(u);
}
window.addEventListener('ga-ctx', () => stopWord());
function hintOnce(){
  try{ if(localStorage.getItem('ga_wslow')) return; localStorage.setItem('ga_wslow', '1'); }catch(e){ return; }
  toast(L('Ещё раз — медленнее', 'Tap again — slower'), { ms: 2600 });
}
export function playWord(text, btn){
  const t = wordText(text); if(!t) return;
  const now = Date.now();
  last = last.t === t && now - last.at < 4000 ? { t, at: now, n: last.n + 1 } : { t, at: now, n: 0 };
  const slow = last.n % 2 === 1;
  stopContext(); stopWord();
  if(P.playing()) P.toggle();
  if(btn){ btnOn = btn; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); }
  const me = a = new Audio('audio/w/' + wordHash(t) + '.mp3');
  const end = () => { if(a === me || !a){ a = null; off(); } };
  me.playbackRate = slow ? .75 : 1;
  try{ me.preservesPitch = true; }catch(e){}
  me.onended = end;
  me.onerror = () => { if(a !== me) return; a = null; tts(t, slow, off); };
  me.play().catch(err => { if(a === me && err && err.name !== 'AbortError'){ a = null; tts(t, slow, off); } });
  if(last.n === 0) hintOnce();
}
