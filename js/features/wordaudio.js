// Word audio (WORD-AUDIO SPEC 1.12): mp3 from audio/w/<hash>.mp3 (Pernille via edge-tts, tools/make-word-audio.py) →
// fallback phone voice nb-NO for a missing file → silent if the device has no Norwegian voice.
// Always the speaker's own speed (owner 2.12: speed never changes; a 2nd tap just replays). One sound at a time (word ↔ phrase), the main player pauses.
import * as P from '../core/player.js?v=927af058e5';
import { stopContext } from './ctxaudio.js?v=927af058e5';
import { wordText, wordHash } from './wordhash.js?v=927af058e5';
import { toast } from './toast.js?v=927af058e5';
import { L } from '../core/i18n.js?v=927af058e5';

let a = null, btnOn = null;
const off = () => { if(btnOn){ btnOn.classList.remove('on'); btnOn.removeAttribute('aria-pressed'); btnOn = null; } };
export function stopWord(){ if(a){ a.pause(); a = null; } try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){} off(); }
const nbVoice = () => { try{ return (speechSynthesis.getVoices() || []).find(v => /^(nb|no|nn)([-_]|$)/i.test(v.lang)) || null; }catch(e){ return null; } };
function tts(t, done){
  const v = nbVoice();   // never a non-Norwegian voice (AD review 1.12): no file + no nb voice → say so
  if(!v || !window.SpeechSynthesisUtterance){ done(); toast(L('Озвучки для этого слова пока нет', 'No audio for this word yet'), { ms: 2000 }); return; }
  const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = .95;
  u.onend = u.onerror = done; speechSynthesis.cancel(); speechSynthesis.speak(u);
}
window.addEventListener('ga-ctx', () => stopWord());
export function playWord(text, btn){
  const t = wordText(text); if(!t) return;
  stopContext(); stopWord();
  if(P.playing()) P.toggle();
  if(btn){ btnOn = btn; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); }
  const me = a = new Audio('audio/w/' + wordHash(t) + '.mp3');
  const end = () => { if(a === me || !a){ a = null; off(); } };
  me.onended = end;
  me.onerror = () => { if(a !== me) return; a = null; tts(t, off); };
  me.play().catch(err => { if(a === me && err && err.name !== 'AbortError'){ a = null; tts(t, off); } });
}
