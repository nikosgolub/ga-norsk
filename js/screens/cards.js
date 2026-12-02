// «Мои карточки»: повторение (главное действие), список, добавление за «+», удаление с «Отменить».
import { register, go, back, rerender } from '../core/router.js?v=49f20d0204';
import { L, wordsN } from '../core/i18n.js?v=49f20d0204';
import * as cards from '../features/cards.js?v=49f20d0204';
import { buzz } from '../core/tg.js?v=49f20d0204';
import { toast } from '../features/toast.js?v=49f20d0204';
import { update } from '../core/store.js?v=49f20d0204';
import { DIALOGS } from '../data/dialogs.js?v=49f20d0204';
import { cover } from '../data/covers.js?v=49f20d0204';
import { nbTitle, numTitle, dnSpan, dnum } from './path.js?v=49f20d0204';
import { playWord, stopWord } from '../features/wordaudio.js?v=49f20d0204';
import { findLine, playContext, stopContext } from '../features/ctxaudio.js?v=49f20d0204';
import { openSheet, closeSheet } from '../features/wordcard.js?v=49f20d0204';
import { emKey, emojiOf } from '../features/emoji.js?v=49f20d0204';
let tab = 'learn';   // «Изучаю» / «Знаю» — kept for the session

const ctxText = s => String(s || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,24}:\s*/, '');   // no speaker names in contexts
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const topbar = t => '<div class="top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>' + (t ? '<span class="t">' + t + '</span>' : '') + '</div>';
const SPK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
const spk = (w, cls = '') => (w.ctx && findLine(w.ctx) ? '<button class="hb spk ' + cls + '" data-ctx="' + esc(w.ctx) + '" aria-label="' + L('Послушать фразу', 'Listen to the phrase') + '">' + SPK + '</button>' : '');
// Review card (WORD-AUDIO SPEC 1.12): two labelled chips «Слово» / «Фраза»; the active one turns blue while it plays
const SPK18 = SPK.replace('width="22" height="22"', 'width="18" height="18"');
const sndChips = w => '<div class="sndrow"><button class="sndc" data-word="' + esc(w.n) + '" aria-label="' + L('Послушать слово', 'Listen to the word') + '">' + SPK18 + L('Слово', 'Word') + '</button>' +
  (w.ctx && findLine(w.ctx) ? '<button class="sndc" data-ctx="' + esc(w.ctx) + '" aria-label="' + L('Послушать фразу', 'Listen to the phrase') + '">' + SPK18 + L('Фраза', 'Phrase') + '</button>' : '') + '</div>';
const bindSpk = app => {
  app.querySelectorAll('[data-ctx]').forEach(b => { b.onclick = e => { e.stopPropagation();
    if(!b.classList.contains('sndc')){ playContext(b.dataset.ctx); return; }
    stopWord(); b.classList.add('on'); playContext(b.dataset.ctx, () => b.classList.remove('on')).then(ok => { if(!ok) b.classList.remove('on'); }); }; });
  app.querySelectorAll('[data-word]').forEach(b => { b.onclick = e => { e.stopPropagation(); playWord(b.dataset.word, b); }; });
};

const CHEV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const wN = n => { const k = n % 10, h = n % 100; return n + L(h >= 11 && h <= 14 ? ' слов' : k === 1 ? ' слово' : k >= 2 && k <= 4 ? ' слова' : ' слов', n === 1 ? ' word' : ' words'); };
const meta = st => wN(st.total) + (st.due ? ' · ' + L(st.due + ' к повтору', st.due + ' due') : '') + (st.known ? ' · ' + L(st.known + ' знаю', st.known + ' known') : '');

// Root: folders per dialog — «Изучаю» (started) and «Впереди» (not started)
register('cards', app => {
  const all = cards.words().filter(w => cards.started(w.dlg)), dueN = cards.due().length;   // R9 owner decision: not-started dialogs stay hidden
  const folders = DIALOGS.map((d, i) => ({ d, i, st: cards.dialogStats(i), on: cards.started(i) })).filter(f => f.st.total);
  const row = f => f.on
    ? '<button class="crow fold" data-f="' + f.i + '"><img src="' + cover(f.d.id) + '" alt="" width="56" height="56"><span class="ctx-b hang">' + dnSpan(f.i) + '<b lang="nb">' + nbTitle(f.d) + '</b><span>' + meta(f.st) + '</span></span><span class="chev">' + CHEV + '</span></button>'
    : '<div class="crow fold soon" aria-disabled="true"><img src="' + cover(f.d.id) + '" alt="" width="56" height="56"><span class="ctx-b hang">' + dnSpan(f.i) + '<b lang="nb">' + nbTitle(f.d) + '</b><span>' + wN(f.st.total) + ' · ' + L('откроется позже', 'opens later') + '</span></span></div>';
  const on = folders.filter(f => f.on), soon = folders.filter(f => !f.on);
  app.innerHTML =
    '<h1 class="h1 pg-t">' + L('Мои карточки', 'My Cards') + '</h1><p class="mut pg-s">' + wN(all.length) + L(' доступно', ' available') + (dueN ? ' · ' + L(dueN + ' к повтору', dueN + ' due') : '') + '</p>' +
    (dueN ? '<button class="btn" id="rev" style="margin-top:var(--sp-5)">' + L('Повторить · ', 'Review · ') + dueN + '</button>' : '') +
    (on.length ? '<h2 class="sh2">' + L('Изучаю', 'Learning') + '</h2><div class="clist">' + on.map(row).join('') + '</div>'
      : '<div class="empty"><img src="img/s/S-empty-words.webp" alt="" width="240" height="180"><p class="empty-t">' + L('Начни первый диалог — его слова появятся здесь сами', 'Start the first dialogue — its words will appear here') + '</p></div>') +
    (soon.length ? '<h2 class="sh2">' + L('Впереди', 'Ahead') + '</h2><div class="clist">' + soon.map(row).join('') + '</div>' : '');
  const rev = app.querySelector('#rev'); if(rev) rev.onclick = () => go('review', {});
  app.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => go('cdlg', { i: +b.dataset.f }); });
  return null;
});

// One dialog's words: Изучаю / Знаю switch, review of this dialog only
register('cdlg', (app, { i }) => {
  const d = DIALOGS[i], st = cards.dialogStats(i), all = cards.forDialog(i);
  const want = cards.takeWantTab(); if(want) tab = want;
  const learn = cards.learning(all), knownL = cards.knownCards(all), dueN = cards.due(i).length;
  const shown = tab === 'known' ? knownL : learn;
  app.innerHTML =
    '<div class="top cd-top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button></div>' +
    '<h1 class="h1 pg-t cd-t" lang="nb">' + nbTitle(d) + '</h1><p class="mut pg-s">' + dnum(i) + ' · ' + meta(st) + '</p>' +
    '<div class="cseg" role="tablist"><button role="tab" data-t="learn" aria-selected="' + (tab === 'learn') + '">' + L('Изучаю · ', 'Learning · ') + learn.length + '</button><button role="tab" data-t="known" aria-selected="' + (tab === 'known') + '">' + L('Знаю · ', 'Known · ') + knownL.length + '</button></div>' +
    (tab === 'learn' && dueN ? '<button class="btn" id="rev" style="margin-top:var(--sp-5)">' + L('Повторить · ', 'Review · ') + dueN + '</button>' : '') +
    (shown.length ? '' : '<p class="mut" style="margin-top:var(--sp-5)">' + (tab === 'known' ? L('Здесь будут слова, которые ты уже знаешь', 'Words you already know will appear here') : L('Все слова диалога отмечены как знакомые', 'Every word of this dialogue is marked as known')) + '</p>') +
    '<div class="clist">' + shown.map((w, k) => '<div class="crow' + (w.known ? ' kn' : '') + '" role="button" tabindex="0" data-row="' + k + '"><span class="ctx-b"><b lang="nb">' + esc(w.n) + (emojiOf(emKey(w.n)) ? '<span class="cem" aria-hidden="true">' + esc(emojiOf(emKey(w.n))) + '</span>' : '') + '</b><span>' + esc(w.r) + '</span>' + (w.ctx ? '<em lang="nb">' + esc(ctxText(w.ctx)) + '</em>' : '') + '</span>' + spk(w) +
      (w.known ? '' : '<span class="lvl" role="img" aria-label="' + L('Уровень ', 'Level ') + (w.s || 0) + L(' из 5', ' of 5') + '">' + [0, 1, 2, 3, 4].map(k2 => '<i class="' + (k2 < (w.s || 0) ? (w.s >= 5 ? 'full' : 'on') : '') + '"></i>').join('') + '</span>') + '</div>').join('') + '</div>';
  app.querySelector('#bk').onclick = back;
  app.querySelectorAll('.cseg [data-t]').forEach(b => { b.onclick = () => { tab = b.dataset.t; rerender(); }; });
  const rev = app.querySelector('#rev'); if(rev) rev.onclick = () => go('review', { i });
  app.querySelectorAll('[data-row]').forEach(r => { r.onclick = () => rowSheet(shown[+r.dataset.row]); });
  bindSpk(app);
  return () => { stopContext(); closeSheet(); };
});

// Row sheet: «Уже знаю» / «Удалить» (learning) or «Вернуть в изучаемые» (known)
function rowSheet(w){
  if(!w) return;
  const sh = openSheet('<div class="wcard-w" lang="nb">' + esc(w.n) + '</div><div class="wcard-tr">' + esc(w.r) + '</div>' +
    (w.known ? '<button class="btn" id="rs-back">' + L('Вернуть в изучаемые', 'Back to learning') + '</button>'
             : '<button class="btn" id="rs-known">' + L('Уже знаю', 'I already know it') + '</button><button class="btn neutral" id="rs-del">' + L('Удалить', 'Delete') + '</button>'));
  const q = s => sh.querySelector(s);
  const k = q('#rs-known'); if(k) k.onclick = () => {
    cards.setKnown(w, true); closeSheet(); buzz('ok'); rerender();
    toast('«' + w.n.replace(/^(å|en|ei|et) /, '') + '» ' + L('убрано из повторения', 'removed from review'), { action: L('Отменить', 'Undo'), onAction: () => { cards.setKnown(w, false); rerender(); } });
  };
  const bk = q('#rs-back'); if(bk) bk.onclick = () => { cards.setKnown(w, false); closeSheet(); buzz('ok'); rerender(); };
  const dl = q('#rs-del'); if(dl) dl.onclick = () => {
    closeSheet(); cards.hide(w, true); rerender();
    toast(L('Слово убрано', 'Word removed'), { action: L('Отменить', 'Undo'), onAction: () => { cards.hide(w, false); rerender(); } });
  };
}

register('review', (app, { i } = {}) => {
  const queue = cards.due(i);
  const total = queue.length;
  let flipped = false, known = 0;
  const head = (n) => '<div class="top rv-top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button><span class="t">' + L('Повторение', 'Review') + '</span>' + (n ? '<b class="rv-n">' + n + '</b>' : '') + '</div>';
  const draw = () => {
    if(!queue.length){
      const nd = cards.nextDue();
      app.innerHTML = head('') + '<div class="done-box"><img src="img/s/S-all-done.webp" alt="" width="240" height="180"><h1 class="h1">' + L('На сегодня всё', 'All done for today') + '</h1><p class="mut">' + L('Повторено верно: ', 'Remembered: ') + known + L(' из ', ' of ') + total + (nd ? ' · ' + L('следующее повторение через ', 'next review in ') + nd + L(nd === 1 ? ' день' : nd < 5 ? ' дня' : ' дней', nd === 1 ? ' day' : ' days') : '') + '</p><button class="btn" id="ok">' + L('Готово', 'Done') + '</button></div>';
      app.querySelector('#bk').onclick = back; app.querySelector('#ok').onclick = back; return;
    }
    const w = queue[0], pos = total - queue.length + 1;
    app.innerHTML = head(pos + L(' из ', ' of ') + total) + '<div class="rv-bar"><i style="width:' + Math.round((pos - 1) / total * 100 + 100 / total * (flipped ? 1 : 0.5)) + '%"></i></div>' +
      '<div class="rwrap"><div class="rcard" id="flip">' + '<div class="rq" lang="nb">' + esc(w.n) + (!flipped && emojiOf(emKey(w.n)) ? '<span class="rem" aria-hidden="true">' + esc(emojiOf(emKey(w.n))) + '</span>' : '') + '</div>' + sndChips(w) + (flipped ? '<div class="rr">' + esc(w.r) + '</div>' : '') + (flipped && w.ctx ? '<div class="rc" lang="nb">' + esc(ctxText(w.ctx)) + '</div>' : '') + '</div>' +
      (flipped ? '<div class="two"><button class="btn neutral" id="no">' + L('Не помню', 'Again') + '</button><button class="btn" id="yes">' + L('Помню', 'Got it') + '</button></div>'
               : '<button class="btn" id="show">' + L('Показать перевод', 'Show translation') + '</button>') + '</div>';
    app.querySelector('#bk').onclick = back;
    const flip = () => { flipped = true; draw(); };
    app.querySelector('#flip').onclick = flip; const sw = app.querySelector('#show'); if(sw) sw.onclick = flip;
    const yes = app.querySelector('#yes'), no = app.querySelector('#no');
    if(yes) yes.onclick = () => { cards.grade(queue[0], true); known++; queue.shift(); flipped = false; buzz('ok'); draw(); };
    if(no) no.onclick = () => { cards.grade(queue[0], false); queue.push(queue.shift()); flipped = false; draw(); };
    bindSpk(app);
  };
  draw();
  return () => { stopContext(); stopWord(); };
});
