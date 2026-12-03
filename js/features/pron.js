// Pronunciation check on «Говорить» (EASY-START §2, AD 3.12). Behind the dock toggle «Проверять произношение» (state.pron, off by default):
// a tapped line plays once → at its natural end the mic records the user's repeat (exam/rec.js) → Whisper (worker/stt) → the line's missed
// words fade, one result line under the text: «Всё слышно» / «Не расслышал: hus, gammel и ещё 2». No score, no percentages.
// E5 (AD 3.12): no speech → «Не услышал тебя — попробуй громче»; network/worker error or no answer in 6 s → «Не получилось проверить — нет сети». A new tap on any line cancels the take in flight.
import { L } from '../core/i18n.js?v=c8fba02886';
import { openMic, record, transcribe } from '../exam/rec.js?v=c8fba02886';
import { score } from '../exam/score.js?v=c8fba02886';

export const TIMEOUT = 6000;
const MAX_NAMED = 3;
// missed: the missed words as shown (punctuation stripped) → «Не расслышал: hus, gammel» / «… и ещё 2» (E6: named, not colour alone)
export const resultText = (missed = []) => { if(!missed.length) return L('Всё слышно', 'All clear');
  const named = missed.slice(0, MAX_NAMED).join(', '), rest = missed.length - MAX_NAMED;
  return L('Не расслышал: ', 'Missed: ') + named + (rest > 0 ? L(' и\u00a0ещё\u00a0', ' and\u00a0') + rest + L('', '\u00a0more') : ''); };
export const NO_SPEECH = () => L('Не услышал тебя — попробуй громче', 'Didn\'t hear you — try louder');   // E5: never fail silently
export const NO_NET = () => L('Не получилось проверить — нет сети', 'Couldn\'t check — no connection');

// host: the #kh element of speakView; words(k) → the line's words in .kw order. Test hook: window.__gaSTT(wav) replaces the network call.
export function pronCheck({ host, words }){
  let gen = 0, rec = null;
  const lineEl = k => host.querySelector('.kl[data-k="' + k + '"]');
  const out = (el, txt, cls) => {
    let r = el.querySelector('.pr-r');
    if(!r){ r = document.createElement('p'); r.className = 'pr-r'; r.setAttribute('aria-live', 'polite'); el.querySelector('.kl-body').append(r); }
    r.className = 'pr-r ' + cls; r.textContent = txt;
  };
  const clear = el => {
    if(!el) return;
    const r = el.querySelector('.pr-r'); if(r) r.remove();
    el.querySelectorAll('.kw.miss').forEach(w => w.classList.remove('miss'));
  };
  function cancel(){ gen++; if(rec){ try{ rec.stop(); }catch(e){} rec = null; } host.querySelectorAll('.pr-r.wait').forEach(r => r.remove()); }
  async function take(k){
    cancel(); const my = gen, el = lineEl(k); if(!el) return;
    clear(el); out(el, L('Слушаю…', 'Listening…'), 'wait');
    const drop = () => { if(my === gen){ const r = el.querySelector('.pr-r.wait'); if(r) r.remove(); } };
    try{
      await openMic();
      rec = record({ maxMs: 12000, silenceMs: 1200, waitMs: 5000 });
      const r = await rec.done; rec = null;
      if(my !== gen) return;
      if(!r.speech || r.dead) return out(el, NO_SPEECH(), 'err');
      const stt = window.__gaSTT || transcribe;
      let t;
      try{ t = await Promise.race([stt(r.wav), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), TIMEOUT))]); }
      catch(e){ if(my === gen) out(el, NO_NET(), 'err'); return; }
      if(my !== gen) return;
      const s = score(words(k).join(' '), (t && t.text) || '');
      if(!t || !t.text || !s.hit) return out(el, NO_SPEECH(), 'err');   // Whisper heard nothing usable (noise, a cough)
      const kws = el.querySelectorAll('.kw'), missed = [];
      s.tokens.forEach((x, j) => { if(x.ok === false && kws[j]){ kws[j].classList.add('miss'); missed.push(kws[j].textContent.replace(/[^\p{L}\p{N}'-]/gu, '')); } });   // faded = not heard
      out(el, resultText(missed.filter(Boolean)), missed.length ? 'miss' : 'ok');
    }catch(e){ drop(); }   // the mic could not open: the toggle / mic-denied flow handles that
  }
  return { take, cancel, clear: k => clear(lineEl(k)), dispose(){ cancel(); } };
}
