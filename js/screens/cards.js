// «Мои карточки»: повторение (главное действие), список, добавление за «+», удаление с «Отменить».
import { register, go, back, rerender } from '../core/router.js?v=84146d0739';
import { L, wordsN } from '../core/i18n.js?v=84146d0739';
import * as cards from '../features/cards.js?v=84146d0739';
import { buzz } from '../core/tg.js?v=84146d0739';
import { toast } from '../features/toast.js?v=84146d0739';
import { update } from '../core/store.js?v=84146d0739';
import { findLine, playContext, stopContext } from '../features/ctxaudio.js?v=84146d0739';
import { openSheet, closeSheet } from '../features/wordcard.js?v=84146d0739';
let tab = 'learn';   // «Изучаю» / «Знаю» — kept for the session

const ctxText = s => String(s || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,24}:\s*/, '');   // no speaker names in contexts
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const topbar = t => '<div class="top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>' + (t ? '<span class="t">' + t + '</span>' : '') + '</div>';
const SPK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
const spk = (w, cls = '') => (w.ctx && findLine(w.ctx) ? '<button class="hb spk ' + cls + '" data-ctx="' + esc(w.ctx) + '" aria-label="' + L('Послушать фразу', 'Listen to the phrase') + '">' + SPK + '</button>' : '');
const bindSpk = app => app.querySelectorAll('[data-ctx]').forEach(b => { b.onclick = e => { e.stopPropagation(); playContext(b.dataset.ctx); }; });

register('cards', app => {
  const learn = cards.learning(), knownL = cards.knownCards(), dueN = cards.due().length;
  const shown = tab === 'known' ? knownL : learn;
  app.innerHTML = topbar('') +
    '<h1 class="h1 pg-t">' + L('Мои карточки', 'My Cards') + '</h1><p class="mut pg-s">' + wordsN(cards.list().length) + (dueN ? ' · ' + L(dueN + ' к повтору', dueN + ' due') : '') + '</p>' +
    '<div class="cseg" role="tablist"><button role="tab" data-t="learn" aria-selected="' + (tab === 'learn') + '">' + L('Изучаю · ', 'Learning · ') + learn.length + '</button><button role="tab" data-t="known" aria-selected="' + (tab === 'known') + '">' + L('Знаю · ', 'Known · ') + knownL.length + '</button></div>' +
    (tab === 'learn' && dueN ? '<button class="btn" id="rev" style="margin-top:var(--sp-5)">' + L('Повторить · ', 'Review · ') + dueN + '</button>' : '') +
    (shown.length ? '' : '<div class="empty"><img src="img/s/S-empty-words.webp" alt="" width="240" height="180"><p class="empty-t">' + (tab === 'known' ? L('Здесь будут слова, которые ты уже знаешь: они не попадают в повторение.', 'Words you already know will be here; they stay out of review.') : L('Пока пусто. Нажми на слово в режиме «Следить» — оно появится здесь.', 'Empty for now. Tap a word in Follow mode — it will appear here.')) + '</p></div>') +
    '<div class="clist">' + shown.map(w => {
      const i = cards.list().indexOf(w);
      return '<button class="crow' + (w.known ? ' kn' : '') + '" data-row="' + i + '"><span class="ctx-b"><b lang="nb">' + esc(w.n) + '</b><span>' + esc(w.r) + '</span>' + (w.ctx ? '<em lang="nb">' + esc(ctxText(w.ctx)) + '</em>' : '') + '</span>' +
        (w.known ? '' : '<span class="lvl" role="img" aria-label="' + L('Уровень ', 'Level ') + (w.s || 0) + L(' из 5', ' of 5') + '">' + [0, 1, 2, 3, 4].map(k => '<i class="' + (k < (w.s || 0) ? 'on' : '') + ((w.s || 0) >= 5 ? ' full' : '') + '"></i>').join('') + '</span>') + '</button>';
    }).join('') + '</div>' +
    (tab === 'learn' ? '<button class="addrow" id="plus">+ ' + L('Добавить слово', 'Add a word') + '</button>' +
    '<form class="add" id="addf" hidden><input id="an" lang="nb" placeholder="norsk" autocapitalize="off" maxlength="60" aria-label="norsk"><input id="ar" placeholder="' + L('перевод', 'translation') + '" maxlength="60" aria-label="' + L('перевод', 'translation') + '"><button class="btn sec" type="submit">' + L('Добавить', 'Add') + '</button></form>' : '');
  app.querySelector('#bk').onclick = back;
  app.querySelectorAll('.cseg [data-t]').forEach(b => { b.onclick = () => { tab = b.dataset.t; rerender(); }; });
  const rev = app.querySelector('#rev'); if(rev) rev.onclick = () => go('review');
  const plus = app.querySelector('#plus'); if(plus) plus.onclick = () => { const f = app.querySelector('#addf'); f.hidden = !f.hidden; if(!f.hidden) app.querySelector('#an').focus(); };
  const addf = app.querySelector('#addf'); if(addf) addf.onsubmit = e => { e.preventDefault(); if(cards.add(app.querySelector('#an').value, app.querySelector('#ar').value)){ buzz('ok'); rerender(); } };
  app.querySelectorAll('[data-row]').forEach(r => { r.onclick = () => rowSheet(cards.list()[+r.dataset.row]); });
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
    const i = cards.list().indexOf(w); closeSheet(); cards.removeAt(i); rerender();
    toast(L('Слово удалено', 'Word deleted'), { action: L('Отменить', 'Undo'), onAction: () => { update(s => { s.cards.list.splice(i, 0, w); }); rerender(); } });
  };
}

register('review', app => {
  const queue = cards.due().map(w => cards.list().indexOf(w));
  const total = queue.length;
  let flipped = false, known = 0;
  const head = (n) => '<div class="top rv-top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button><span class="t">' + L('Повторение', 'Review') + '</span>' + (n ? '<b class="rv-n">' + n + '</b>' : '') + '</div>';
  const draw = () => {
    if(!queue.length){
      const nd = cards.nextDue();
      app.innerHTML = head('') + '<div class="done-box"><img src="img/s/S-all-done.webp" alt="" width="240" height="180"><h1 class="h1">' + L('На сегодня всё', 'All done for today') + '</h1><p class="mut">' + L('Повторено верно: ', 'Remembered: ') + known + L(' из ', ' of ') + total + (nd ? ' · ' + L('следующее повторение через ', 'next review in ') + nd + L(nd === 1 ? ' день' : nd < 5 ? ' дня' : ' дней', nd === 1 ? ' day' : ' days') : '') + '</p><button class="btn" id="ok">' + L('Готово', 'Done') + '</button></div>';
      app.querySelector('#bk').onclick = back; app.querySelector('#ok').onclick = back; return;
    }
    const w = cards.list()[queue[0]], pos = total - queue.length + 1;
    app.innerHTML = head(pos + L(' из ', ' of ') + total) + '<div class="rv-bar"><i style="width:' + Math.round((pos - 1) / total * 100 + 100 / total * (flipped ? 1 : 0.5)) + '%"></i></div>' +
      '<div class="rwrap"><div class="rcard" id="flip"><div class="rq" lang="nb">' + esc(w.n) + '</div>' + spk(w, 'under') + (flipped ? '<div class="rr">' + esc(w.r) + '</div>' : '') + (flipped && w.ctx ? '<div class="rc" lang="nb">' + esc(ctxText(w.ctx)) + '</div>' : '') + '</div>' +
      (flipped ? '<div class="two"><button class="btn sec" id="no">' + L('Не помню', 'Again') + '</button><button class="btn" id="yes">' + L('Помню', 'Got it') + '</button></div>'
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
  return stopContext;
});
