// Карточка слова (нижний лист): нажал слово в караоке → перевод, начальная форма, «В карточки».
import { L, } from '../core/i18n.js?v=1ebfba5c2a';
import { state } from '../core/store.js?v=1ebfba5c2a';
import { lookup, tokens, clean, base, kind } from './lookup.js?v=1ebfba5c2a';
import * as cards from './cards.js?v=1ebfba5c2a';
import { aiAsk } from './ai.js?v=1ebfba5c2a';
import { buzz } from '../core/tg.js?v=1ebfba5c2a';
import { dismissToast } from './toast.js?v=1ebfba5c2a';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let root = null, onCloseCb = null, holeEl = null;
export function closeSheet(){
  if(root){ const r = root; root = null; r.classList.add('closing'); setTimeout(() => r.remove(), 220); }
  const f = onCloseCb; onCloseCb = null; if(f) f();
}
export function openSheet(html){
  dismissToast();
  if(root){ const sh = root.querySelector('.modal-sheet'); sh.innerHTML = '<i class="grip2"></i>' + html; return sh; }   // same sheet: no re-slide on state change
  root = document.createElement('div');
  root.className = 'modal';
  root.innerHTML = '<div class="modal-bg"></div><div class="modal-sheet" role="dialog" aria-modal="true"><i class="grip2"></i>' + html + '</div>';
  const hole = holeEl; holeEl = null;
  if(hole){   // WORD-SELECT.md UPDATE 1.12 (A): the dim layer leaves the tapped word's line undimmed — a window cut out of the scrim over that line
    const r = hole.getBoundingClientRect(), bg = root.querySelector('.modal-bg');
    bg.classList.add('holed'); bg.style.setProperty('--ht', (r.top - 12) + 'px'); bg.style.setProperty('--hb', (r.bottom + 12) + 'px');   // full-width band with soft edges (mask), no card look
  }
  root.querySelector('.modal-bg').onclick = closeSheet;
  let y0 = null; const sh = root.querySelector('.modal-sheet');
  sh.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  sh.addEventListener('touchmove', e => { if(y0 !== null && e.touches[0].clientY - y0 > 60){ y0 = null; closeSheet(); } }, { passive: true });
  document.body.appendChild(root);
  return sh;
}

// word — нажатое слово как в тексте; lineText — вся реплика (контекст для словосочетаний и ИИ)
export function openWordCard(word, lineText, onClose, liftLine){
  onCloseCb = onClose || null; holeEl = (!root && liftLine) || null;
  const toks = tokens(lineText), tok = clean(word);
  let i = toks.indexOf(tok); if(i < 0){ toks.push(tok); i = toks.length - 1; }
  const hit = lookup(toks, i);
  let c = hit
    ? { n: hit.e.n, r: state.lang === 'en' ? (hit.e.en || hit.e.r) : hit.e.r, word: (base(hit.e.n).indexOf(' ') >= 0 && kind(hit.e.n) === 'o') ? hit.e.n : tok, form: hit.kind === 'form', name: !!hit.e.name }
    : { n: tok, r: '', word: tok, form: false, unknown: true };
  let seq = 0;
  const draw = () => {
    const have = c.r && cards.isIn(c.n), known = !!c.r && cards.isKnownWord(c.n);
    const sh = openSheet(
      '<div class="wcard-w" lang="nb">' + esc(c.word) + '</div>' +
      (c.unknown ? '<div class="wcard-base" id="wc-tr">' + L('Этого слова нет в словаре курса', 'This word is not in the course vocabulary') + '</div>'
                 : '<div class="wcard-tr" id="wc-tr">' + esc(c.r) + '</div>') +
      (c.form && c.n !== c.word ? '<div class="wcard-base">' + L('Начальная форма: ', 'Base form: ') + '<b lang="nb">' + esc(c.n) + '</b></div>' : '') +
      (known ? '<div class="saved-row"><b>✓ ' + L('Знаю', 'Known') + '</b></div>' : have ? '<div class="saved-row"><b>✓ ' + L('В карточках', 'In My Cards') + '</b></div>' : c.name ? '' : c.r ? '<button class="btn" id="wc-known">' + L('Уже знаю это слово', 'I already know this word') + '</button>'
                       : '<button class="btn" id="wc-ai">' + L('Узнать перевод', 'Get translation') + '</button>'));
    const kw = sh.querySelector('#wc-known'); if(kw) kw.onclick = () => { cards.addKnownWord(c.n); buzz('ok'); closeSheet(); };
    const q = sh.querySelector('#wc-ai'); if(q) q.onclick = () => ask(sh);
  };
  const ask = async sh => {
    const my = ++seq, btn = sh.querySelector('#wc-ai'), tr = sh.querySelector('#wc-tr');
    btn.disabled = true; btn.textContent = L('Ищу…', 'Looking up…');
    try{
      const r = await aiAsk('Ты помощник в приложении для изучения норвежского (bokmål), уровень A1–A2. Слово из фразы: "' + c.word + '", фраза: "' + lineText +
        '". Верни JSON: {"no": "начальная форма (en/ei/et для существительных, å для глаголов)", "ru": "краткий перевод на ' + (state.lang === 'en' ? 'английский' : 'русский') + '"}. Только JSON.', true);
      if(my !== seq) return;
      const t = String(r.ru || '').replace(/[<>&"]/g, '').trim().slice(0, 60), no = String(r.no || '').replace(/[<>&"]/g, '').trim().slice(0, 60);
      if(!t) throw new Error(L('ИИ не ответил', 'No answer'));
      c = { n: no || c.word, r: t, word: c.word, form: !!no && no !== c.word };
      draw();
    }catch(e){ btn.disabled = false; btn.textContent = L('Повторить', 'Try again'); tr.textContent = e.message; }
  };
  draw();
}
