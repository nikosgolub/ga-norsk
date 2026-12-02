// Карточка слова (нижний лист): нажал слово в караоке → перевод, начальная форма, «В карточки».
import { L, } from '../core/i18n.js?v=26a406671a';
import { state, update } from '../core/store.js?v=26a406671a';
import { hint, markSeen } from './hints.js?v=26a406671a';
import { lookup, tokens, clean, base, kind } from './lookup.js?v=26a406671a';
import * as cards from './cards.js?v=26a406671a';
import { aiAsk } from './ai.js?v=26a406671a';
import { buzz } from '../core/tg.js?v=26a406671a';
import { GRAMMAR } from '../data/grammar.js?v=26a406671a';
import { typo } from '../core/typo.js?v=26a406671a';
import { dismissToast } from './toast.js?v=26a406671a';
import { emKey, emojiOf, setEmoji, removeEmoji } from './emoji.js?v=26a406671a';
import { mountPanel } from './emojipanel.js?v=26a406671a';
import { playWord, stopWord } from './wordaudio.js?v=26a406671a';
export const SND = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let root = null, onCloseCb = null, holeEl = null, holeOff = null;
export function closeSheet(){
  if(holeOff){ holeOff(); holeOff = null; }
  if(root){ const r = root; root = null; r.classList.add('closing'); setTimeout(() => r.remove(), 220); }
  const f = onCloseCb; onCloseCb = null; if(f) f();
}
export const onSheetClose = f => { onCloseCb = f; };   // generic sheets (e.g. the «…» menu) can react to closing
export function openSheet(html){
  dismissToast();
  if(root){ const sh = root.querySelector('.modal-sheet'); sh.innerHTML = '<i class="grip2"></i>' + html; return sh; }   // same sheet: no re-slide on state change
  root = document.createElement('div');
  root.className = 'modal';
  root.innerHTML = '<div class="modal-bg"></div><div class="modal-sheet" role="dialog" aria-modal="true"><i class="grip2"></i>' + html + '</div>';
  root.querySelector('.modal-bg').onclick = closeSheet;
  const hole = holeEl; holeEl = null;
  if(hole){   // WORD-SELECT.md UPDATE 1.12 (A) + AD review 1.12: the dim layer leaves a soft-edged full-width band over the tapped line (no card look)
    const bg = root.querySelector('.modal-bg'), sc = hole.closest('#sc') || document.scrollingElement;
    const place = () => {   // the band never covers the header (AD step 3, edit 1): clipped at its bottom edge, gone when the line is under it
      const r = hole.getBoundingClientRect(), hd = document.querySelector('.dlg-top'), lim = hd ? hd.getBoundingClientRect().bottom : 0;
      const t = r.bottom + 8 <= lim ? -999 : Math.max(r.top - 8, lim), b = r.bottom + 8 <= lim ? -999 : r.bottom + 8;
      bg.style.setProperty('--ht', t + 'px'); bg.style.setProperty('--hb', b + 'px'); };
    bg.classList.add('holed'); place();
    sc.addEventListener('scroll', place, { passive: true }); holeOff = () => sc.removeEventListener('scroll', place);
    const lift = () => {   // tapped line low on the screen or under a grown sheet: scroll it so the band ends 24 px above the sheet (no scroll back on close)
      if(!root) return;
      const top = innerHeight - root.querySelector('.modal-sheet').offsetHeight, r = hole.getBoundingClientRect(), bot = r.bottom + 8;
      const hd = document.querySelector('.dlg-top'), lim = hd ? hd.getBoundingClientRect().bottom : 0, how = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      if(bot > top - 16){
        const need = bot - (top - 24), room = sc.scrollHeight - sc.clientHeight - sc.scrollTop;
        if(need > room){   // last lines: not enough text below to scroll — add temporary room (removed on close)
          let pad = sc.querySelector(':scope > .lift-pad'); if(!pad){ pad = document.createElement('div'); pad.className = 'lift-pad'; pad.setAttribute('aria-hidden', 'true'); sc.appendChild(pad); }
          pad.style.height = Math.ceil((parseFloat(pad.style.height) || 0) + need - room + 1) + 'px';
        }
        sc.scrollBy({ top: need, behavior: how });
      }
      else if(r.top - 8 < lim) sc.scrollBy({ top: Math.max(r.top - 8 - (lim + 16), bot - (top - 24)), behavior: how });   // line hidden under the header: bring it back down
    };
    hole._lift = lift;
    { const off = holeOff; holeOff = () => { off(); const pad = sc.querySelector(':scope > .lift-pad'); if(pad) setTimeout(() => pad.remove(), 220); }; }
    if(window.ResizeObserver){ const ro = new ResizeObserver(() => lift()); ro.observe(root.querySelector('.modal-sheet')); const off = holeOff; holeOff = () => { ro.disconnect(); off(); }; }   // AD step 3, edit 1: on every sheet height change too
  }
  let y0 = null; const sh = root.querySelector('.modal-sheet');
  sh.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  sh.addEventListener('touchmove', e => { if(y0 !== null && e.touches[0].clientY - y0 > 60){ y0 = null; closeSheet(); } }, { passive: true });
  document.body.appendChild(root);
  if(hole){ hole._lift(); delete hole._lift; }
  return sh;
}

// «Почему так» (SPEC §3, GRAMMAR-FORMAT.md): prepared entry for this dialog line + word (exact word first, then a word inside a span)
export function grammarFor(id, line, word){
  const es = (GRAMMAR[id] || []).filter(e => e.line === line), t = clean(word);
  return es.find(e => clean(e.word) === t) || es.find(e => e.span && tokens(e.span).includes(t)) || null;
}
const TAB_KEY = 'ga2_wctab', FLAG_KEY = 'ga2_gflag', AI_KEY = 'ga2_gai';
const lsGet = (k, d) => { try{ return JSON.parse(localStorage.getItem(k)) || d; }catch(e){ return d; } };
const lsSet = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
const getTab = () => { try{ return localStorage.getItem(TAB_KEY) === 'why' ? 'why' : 'tr'; }catch(e){ return 'tr'; } };
const setTab = t => { try{ localStorage.setItem(TAB_KEY, t); }catch(e){} };
function flag(x){ const a = lsGet(FLAG_KEY, []); a.push(Object.assign({ ts: Date.now() }, x)); lsSet(FLAG_KEY, a.slice(-50)); }
// AI answers are kept per dialog + line + word on the device, so a second tap shows the same text (AD step 3, edit 7)
const aiGet = k => lsGet(AI_KEY, {})[k] || null;
function aiPut(k, v){ const o = lsGet(AI_KEY, {}), ks = Object.keys(o); if(ks.length >= 200) delete o[ks[0]]; o[k] = v; lsSet(AI_KEY, o); }
const SKEL = '<div class="wg-sk" aria-hidden="true"><i class="sk-chip"></i><i></i><i></i><i class="sk-short"></i><i class="sk-ex"></i></div>';

// word — нажатое слово как в тексте; lineText — вся реплика (контекст для словосочетаний и ИИ); ctx — { id, line } для «Почему так»
export function openWordCard(word, lineText, onClose, liftLine, ctx){
  holeEl = (!root && liftLine) || null;
  let spanOn = [];
  const unspan = () => { spanOn.forEach(e => e.classList.remove('sel', 'sel-span')); spanOn = []; };
  onCloseCb = () => { stopWord(); unspan(); if(onClose) onClose(); };
  const toks = tokens(lineText), tok = clean(word);
  let i = toks.indexOf(tok); if(i < 0){ toks.push(tok); i = toks.length - 1; }
  const hit = lookup(toks, i);
  let c = hit
    ? { n: hit.e.n, r: state.lang === 'en' ? (hit.e.en || hit.e.r) : hit.e.r, word: (base(hit.e.n).indexOf(' ') >= 0 && kind(hit.e.n) === 'o') ? hit.e.n : tok, form: hit.kind === 'form', name: !!hit.e.name }
    : { n: tok, r: '', word: tok, form: false, unknown: true };
  let seq = 0, gseq = 0, tab = getTab(), sh = null, bodyMin = 0;
  // «Свой значок» (EMOJI-SPEC §1–2): a row under the body on both tabs; the key is the dictionary form found on open
  const ek = hit ? emKey(hit.e.n) : tok;
  let emPick = false, emUndo = null, emUndoT = 0, emOff = null;
  const PLUS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const emRow = () => {
    const e = emojiOf(ek);
    if(emUndo) return '<div class="wem-row"><span class="wem-c off">' + esc(emUndo) + '</span><span class="wem-tx"><b>' + L('Значок убран', 'Icon removed') + '</b></span><button class="wem-b" id="wem-undo">' + L('Вернуть', 'Undo') + '</button></div>';
    if(e) return '<div class="wem-row"><button class="wem-c" id="wem-open" aria-label="' + L('Сменить значок', 'Change icon') + '">' + esc(e) + '</button><span class="wem-tx"><b>' + L('Свой значок', 'Your icon') + '</b><small>' + L('Стоит у слова во всех диалогах', 'Shown with the word in every dialogue') + '</small></span>' +
      '<button class="wem-b" id="wem-rm">' + L('Убрать', 'Remove') + '</button></div>';
    return '<button class="wem-row wem-add" id="wem-open"><span class="wem-tx"><b>' + L('Свой значок', 'Your icon') + '</b><small>' + L('Картинка, которая напомнит слово', 'A picture that reminds you of the word') + '</small></span><span class="wem-c dash">' + PLUS + '</span></button>';
  };
  // the panel takes the whole sheet while open (EMOJI-SPEC UPDATE 1.12); closing returns the row
  const emDraw = () => {
    const box = sh && sh.querySelector('#wem'); if(!box) return;
    if(emOff){ emOff(); emOff = null; }
    sh.classList.toggle('emp-on', emPick);
    if(emPick){
      emOff = mountPanel(box, { word: hit ? base(hit.e.n) : tok, cur: emojiOf(ek),
        onPick: e => { setEmoji(ek, e); emPick = false; buzz('select'); emDraw(); fit(); },
        onCancel: () => { emPick = false; buzz('tap'); emDraw(); fit(); } });
      return;
    }
    box.innerHTML = emRow(); typo(box);
    const $ = q => box.querySelector(q);
    const openP = () => { emPick = true; emUndo = null; clearTimeout(emUndoT); buzz('tap'); emDraw(); };
    if($('#wem-open')) $('#wem-open').onclick = openP;
    if($('#wem-rm')) $('.wem-row').onclick = e => { if(!e.target.closest('#wem-rm, #wem-open')) openP(); };   // the whole set row opens the panel, except «Убрать» (AD panel r1-5)
    if($('#wem-rm')) $('#wem-rm').onclick = () => { emUndo = emojiOf(ek); removeEmoji(ek); buzz('tap'); emDraw(); clearTimeout(emUndoT); emUndoT = setTimeout(() => { emUndo = null; emDraw(); }, 4000); };
    if($('#wem-undo')) $('#wem-undo').onclick = () => { const e = emUndo; emUndo = null; clearTimeout(emUndoT); setEmoji(ek, e); buzz('ok'); emDraw(); };
  };
  const key = ctx ? ctx.id + '|' + ctx.line + '|' + tok : '';
  let g = ctx ? grammarFor(ctx.id, ctx.line, word) : null, gErr = '', gBusy = false, slowT = 0;
  if(!g && key) g = aiGet(key);
  const flags = () => lsGet(FLAG_KEY, []).some(f => f.id === ctx.id && f.line === ctx.line && f.word === tok);
  const withWhy = !!ctx && state.lang !== 'en' && !(c.name);       // pilot content is Russian only
  const markSpan = () => {                                           // the whole construction lights up in the line while «Почему так» is open
    unspan();
    if(!(tab === 'why' && g && g.span && liftLine)) return;
    const sp = tokens(g.span), ws = [...liftLine.querySelectorAll('.kw')], ts = ws.map(w => clean(w.textContent));
    for(let s0 = 0; s0 + sp.length <= ts.length; s0++) if(sp.every((x, j) => ts[s0 + j] === x)){ spanOn = ws.slice(s0, s0 + sp.length); break; }
    spanOn.forEach(e => e.classList.add('sel', 'sel-span'));
  };
  const whyHtml = () => {
    if(g) return (g.span ? '<p class="wg-span" lang="nb">' + esc(g.span) + '</p>' : '') + '<span class="wg-chip">' + esc(g.form) + '</span>' +
      '<p class="wg-why">' + esc(g.why) + '</p>' +
      (g.example && g.example[0] ? '<div class="wg-ex"><b lang="nb">' + esc(g.example[0]) + '</b><span>' + esc(g.example[1] || '') + '</span></div>' : '') +
      '<div class="wg-src"><span>' + (g.source === 'author' ? '✓ ' + L('Проверено · пояснение от автора курса', 'Checked · explained by the course author') : L('Пояснение от ИИ', 'Explained by AI')) + '</span>' +
      (flags() ? '<span class="wg-flag done">' + L('Отмечено', 'Marked') + '</span>' : '<button class="wg-flag" id="wg-flag">' + L('Неточно', 'Inaccurate') + '</button>') + '</div>';
    if(gBusy) return SKEL + '<p class="wg-slow" id="wg-slow"' + (slowT ? '' : ' hidden') + '>' + L('Объясняю…', 'Explaining…') + '</p>';
    return (gErr ? '<p class="wg-why wg-wait">' + L('Не получилось объяснить. Попробуй ещё раз', 'Could not explain. Try again') + '</p>' : '') +
      '<button class="btn wg-ai" id="wg-ai">' + (gErr ? L('Повторить', 'Try again') : L('Объяснить эту форму', 'Explain this form')) + '</button>';
  };
  const trHtml = () => {
    const have = c.r && cards.isIn(c.n), known = !!c.r && cards.isKnownWord(c.n);
    return (c.form && c.n !== c.word ? '<div class="wcard-base">' + L('Начальная форма: ', 'Base form: ') + '<b lang="nb">' + esc(c.n) + '</b></div>' : '') +
      (known ? '<div class="saved-row"><b>✓ ' + L('Знаю', 'Known') + '</b></div>' : have ? '<div class="saved-row"><b>✓ ' + L('В карточках', 'In My Cards') + '</b></div>' : c.name ? '' : c.r ? '<button class="btn" id="wc-known">' + L('Уже знаю это слово', 'I already know this word') + '</button>'
                         : '<button class="btn" id="wc-ai">' + L('Узнать перевод', 'Get translation') + '</button>');
  };
  const bodyHtml = t => withWhy && t === 'why' ? '<div class="wg">' + whyHtml() + '</div>' : trHtml();
  // Sheet height must not jump between tabs (AD step 3, edit 3): body min-height = the taller tab, capped at 85 % of the screen (scrolls inside beyond)
  const fit = () => {
    if(!withWhy || !sh) return;
    const bd = sh.querySelector('.wc-body'); if(!bd) return;
    const m = document.createElement('div'); m.className = 'wc-body'; m.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:' + bd.clientWidth + 'px';
    sh.appendChild(m);
    ['tr', 'why'].forEach(t => { m.innerHTML = bodyHtml(t); typo(m); bodyMin = Math.max(bodyMin, m.scrollHeight); });
    m.remove();
    // cap = 85 % of the screen, and lower if needed so header + tapped line (+ band) + 24 px always fit above the sheet (AD live check 1.12: line 0 was hidden)
    let cap = Math.floor((window.Telegram && Telegram.WebApp && Telegram.WebApp.viewportStableHeight || innerHeight) * 0.85);
    if(liftLine && liftLine.isConnected){ const hd = document.querySelector('.dlg-top'), lim = hd ? hd.getBoundingClientRect().bottom : 0; cap = Math.min(cap, Math.floor(innerHeight - lim - liftLine.getBoundingClientRect().height - 16 - 24)); }
    const avail = Math.max(cap - (sh.offsetHeight - bd.offsetHeight), 72);   // 72: small phones with the emoji row — body scrolls, same height on both tabs
    bd.style.minHeight = Math.min(bodyMin, avail) + 'px'; bd.style.maxHeight = avail + 'px';
  };
  const wire = () => {
    const wa = sh.querySelector('#wg-ai'); if(wa) wa.onclick = askWhy;
    const wf = sh.querySelector('#wg-flag'); if(wf) wf.onclick = () => {   // in place, same line height, no layout shift (AD step 3, edit 4); copy «Отмечено» until flags reach the owner
      flag({ id: ctx.id, line: ctx.line, word: tok, gen: !!g.gen }); buzz('win');
      const d = document.createElement('span'); d.className = 'wg-flag done'; d.textContent = L('Отмечено', 'Marked'); wf.replaceWith(d);
    };
    const kw = sh.querySelector('#wc-known'); if(kw) kw.onclick = () => { cards.addKnownWord(c.n); buzz('ok'); closeSheet(); };
    const q = sh.querySelector('#wc-ai'); if(q) q.onclick = () => ask(sh);
    markSpan();
  };
  const swap = () => {   // tab switch / AI states: only the body changes, the switch stays (thumb slides)
    if(!sh || !sh.isConnected) return;
    const sg = sh.querySelector('.wc-seg'); if(sg){ sg.dataset.on = tab; sg.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.t === tab))); }
    const bd = sh.querySelector('.wc-body'); bd.innerHTML = bodyHtml(tab); typo(bd); bd.scrollTop = 0;
    wire(); fit();
  };
  const askWhy = async () => {
    const my = ++gseq; gBusy = true; gErr = ''; slowT = 0; swap();
    const tm = setTimeout(() => { slowT = 1; const s = sh && sh.querySelector('#wg-slow'); if(s) s.hidden = false; }, 1000);
    try{
      const r = await aiAsk('Ты помощник в приложении для изучения норвежского (bokmål), уровень A1–A2, ученик говорит по-русски. Фраза из диалога: "' + lineText + '". Ученик нажал слово "' + String(word).replace(/^[^\p{L}0-9]+|[^\p{L}0-9]+$/gu, '') +
        '". Объясни, что особенного в форме этого слова именно в этой фразе (или почему здесь такой порядок слов): 1–3 коротких предложения, по-дружески на «ты», без лингвистических терминов. Не называй часть речи и не переводи слово — объясняй форму. ' +
        'Если в форме нет ничего особенного, form = "начальная форма", why = "Здесь слово стоит в словарной форме — ничего не меняется." ' +
        'Верни JSON: {"form": "название ФОРМЫ, до 2 слов, строчными, например: «инфинитив», «настоящее время», «прошедшее время», «определённая форма», «мн. число», «приказ», «начальная форма»", "why": "пояснение", "example": ["новое короткое предложение на норвежском, НЕ эта фраза", "его перевод на русский"]}. Только JSON.', true);
      if(my !== gseq) return;
      const cl = (x, n) => String(x || '').replace(/[<>]/g, '').trim().slice(0, n);
      const why = cl(r.why, 400); if(!why) throw new Error('empty');
      g = { form: cl(r.form, 30) || L('форма', 'form'), why, example: Array.isArray(r.example) ? [cl(r.example[0], 120), cl(r.example[1], 120)] : null, source: 'ai', gen: true };
      aiPut(key, g);
    }catch(e){ if(my !== gseq) return; gErr = e.message || 'err'; }
    clearTimeout(tm); gBusy = false; swap();
  };
  const draw = () => {
    sh = openSheet(
      '<div class="wcard-hd"><div class="wcard-w" lang="nb">' + esc(c.word) + '</div><button class="wc-snd" id="wc-snd" aria-label="' + L('Послушать слово', 'Listen to the word') + '">' + SND + '</button></div>' +
      (c.unknown ? '<div class="wcard-base" id="wc-tr">' + L('Этого слова нет в словаре курса', 'This word is not in the course vocabulary') + '</div>'
                 : '<div class="wcard-tr" id="wc-tr">' + esc(c.r) + '</div>') +
      (withWhy ? '<div class="seg seg-s wc-seg" data-on="' + tab + '" role="radiogroup" aria-label="' + L('Что показать', 'Show') + '"><button role="radio" data-t="tr" aria-checked="' + (tab !== 'why') + '">' + L('Перевод', 'Translation') + '</button><button role="radio" data-t="why" aria-checked="' + (tab === 'why') + '">' + L('Почему так', 'Why this form') + '</button></div>' : '') +
      '<div class="wc-body">' + bodyHtml(tab) + '</div><div class="wem" id="wem"></div>');
    sh.classList.toggle('wc-why', withWhy);
    typo(sh.querySelector('.wc-body'));
    sh.querySelectorAll('.wc-seg button').forEach(b => { b.onclick = () => { if(b.dataset.t === tab) return; tab = b.dataset.t; setTab(tab); buzz('select'); swap(); }; });
    const sb = sh.querySelector('#wc-snd'); if(sb) sb.onclick = () => playWord(c.word, sb);   // the form as tapped (WORD-AUDIO SPEC 1.12)
    wire(); emDraw(); fit();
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
  // HOW-TO SPEC §1: «add an icon» hint on the 3rd sheet open ever; never for someone who already has an icon
  update(st => { const h = st.hints || (st.hints = {}); h.wo = (h.wo || 0) + 1; });
  if(state.emoji && Object.keys(state.emoji).length) markSeen('word-emoji');
  else if(state.hints.wo >= 3) hint('word-emoji', () => sh && sh.querySelector('#wem-open.wem-add'), { ru: ['Добавь значок — он напомнит слово', 'Появится рядом со словом в тексте и в карточках'], en: ['Add an icon to remember the word', 'It appears next to the word in the text and in cards'], pass: '#wem-open' });
}
