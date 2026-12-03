// Pronunciation check on «Говорить» (EASY-START §2, AD 3.12). Behind the dock toggle «Проверять произношение» (state.pron, off by default):
// a tapped line plays once → at its natural end the mic records the user's repeat (exam/rec.js) → Whisper (worker/stt) → the line's missed
// words get the pen underline, one result line under the text: «Всё слышно» / «Не расслышал: N слова». No score, no percentages.
// Silence, a network error or no answer within 6 s → the result is dropped silently. A new tap on any line cancels the take in flight.
import { L } from '../core/i18n.js?v=9098a4a0db';
import { openMic, record, transcribe } from '../exam/rec.js?v=9098a4a0db';
import { score } from '../exam/score.js?v=9098a4a0db';
import { penOf } from './emoji.js?v=9098a4a0db';

export const TIMEOUT = 6000;
const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'слово' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'слова' : 'слов';
export const resultText = miss => miss ? L('Не расслышал: ' + miss + ' ' + plural(miss), 'Missed: ' + miss + ' word' + (miss === 1 ? '' : 's')) : L('Всё слышно', 'All clear');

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
    el.querySelectorAll('.kw.miss').forEach(w => w.classList.remove('miss', 'pen', 'pa', 'pb', 'pc'));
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
      if(!r.speech || r.dead) return drop();
      const stt = window.__gaSTT || transcribe;
      const t = await Promise.race([stt(r.wav), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), TIMEOUT))]);
      if(my !== gen) return;
      const s = score(words(k).join(' '), t.text);
      if(!t.text || !s.hit) return drop();                          // heard nothing usable: say nothing (Whisper on noise, a cough)
      const kws = el.querySelectorAll('.kw'); let miss = 0;
      s.tokens.forEach((x, j) => { if(x.ok === false && kws[j]){ miss++; kws[j].classList.add('miss', 'pen', penOf(x.t)); } });
      out(el, resultText(miss), miss ? 'miss' : 'ok');
    }catch(e){ drop(); }
  }
  return { take, cancel, clear: k => clear(lineEl(k)), dispose(){ cancel(); } };
}
