// Home, direction C: day block (ring 72 + minutes), path as a vertical thread with the current dialog expanded.
import { DIALOGS } from '../data/dialogs.js?v=9f3cc52635';
import { cover } from '../data/covers.js?v=9f3cc52635';
import { L, fmtDur, fmtLive, wordsN } from '../core/i18n.js?v=9f3cc52635';
import { dlgState, currentIndex, daySec, DAY_GOAL_SEC, streak, STREAK_MIN_SEC, dlgTotal } from '../core/path.js?v=9f3cc52635';
import { GA_LOGO } from '../core/logo.js?v=9f3cc52635';
import * as P from '../core/player.js?v=9f3cc52635';
import { doneItem, nextItem, bindThread, nbTitle, ruTitle, STAGE_LABEL } from './path.js?v=9f3cc52635';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote, doneLabelHTML, doneNote, restHomeHTML, onBreak } from './blocks.js?v=9f3cc52635';
import { number, dayDone } from '../core/blocks.js?v=9f3cc52635';
import { register, go, rerender } from '../core/router.js?v=9f3cc52635';
import { toggleTheme } from '../core/theme.js?v=9f3cc52635';
import { state, update } from '../core/store.js?v=9f3cc52635';
import * as cards from '../features/cards.js?v=9f3cc52635';

const PLAYI = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
// Day indicator = filled pie (R10 §15): track --line, blue sector from 12 o'clock; the 10-min tick stays at 20° (svg is rotated −90°)
const PR = 36;
const pieD = f => {
  if(f <= 0) return '';
  if(f >= 0.9999) return 'M0 36a36 36 0 1 0 72 0a36 36 0 1 0-72 0z';
  const t = 2 * Math.PI * f;
  return 'M36 36L72 36A36 36 0 ' + (f > 0.5 ? 1 : 0) + ' 1 ' + (36 + Math.cos(t) * PR).toFixed(2) + ' ' + (36 + Math.sin(t) * PR).toFixed(2) + 'Z';
};
function ring(sec){
  const f = Math.min(1, sec / DAY_GOAL_SEC);
  return '<svg class="ring72" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="36" fill="var(--line)"/>' +
    '<path id="arc" fill="var(--ring-day)" d="' + pieD(f) + '"/></svg>';
}
// Day line (owner 30.11): goal 3 h, minimum 1.5 h; the streak still counts from 10 min
const remain = sec => dayDone() ? L('цель дня выполнена', 'goal reached') : sec < 90 * 60 ? L('цель 3 ч, минимум 1,5 ч', 'goal 3 h, minimum 1.5 h')
  : sec >= DAY_GOAL_SEC ? L('цель дня выполнена', 'goal reached') : L('минимум есть · до цели ещё ', 'minimum done · to the goal: ') + fmtDur(DAY_GOAL_SEC - sec);
const dayWord = n => { const k = n % 10, h = n % 100; return L(h >= 11 && h <= 14 ? 'дней' : k === 1 ? 'день' : k >= 2 && k <= 4 ? 'дня' : 'дней', n === 1 ? 'day' : 'days'); };
function streakHTML(){
  const n = streak();
  if(!n) return '';
  const today = daySec() >= STREAK_MIN_SEC;
  return '<span class="streak' + (today ? ' today' : '') + '" aria-label="' + L('Серия: ', 'Streak: ') + n + ' ' + dayWord(n) + (today ? '' : L(' — сегодня ещё нет', ' — not yet today')) + '">' +
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + (today ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg><b>' + n + '</b> ' + dayWord(n) + '</span>';
}
function noteHTML(){
  const n = state.importNote;
  if(!n || !n.dialogs) return '';
  return '<button class="import-note" id="imp">' + L('Перенесено из старого приложения: ', 'Imported from the old app: ') + fmtDur(n.sec) + L(' слушания, диалогов: ', ' of listening, dialogues: ') + n.dialogs + (n.cards ? L(', слов в карточках: ', ', cards: ') + n.cards : '') + ' ✕</button>';
}
function curCard(i){
  const d = DIALOGS[i], s = dlgState(d.id), tot = dlgTotal(d.id);
  const verb = s.stage === 'follow' ? L('Следить', 'Follow') : s.stage === 'speak' ? L('Говорить', 'Speak') : s.stage === 'exam' ? L('Экзамен', 'Exam') : tot ? L('Продолжить', 'Continue') : L('Слушать', 'Listen');
  return '<div class="ti cur"><span class="nd ring"></span><div class="ccard"><img class="cv" src="' + cover(d.id) + '" alt="" width="309" height="193">' +
    '<div class="cbody"><p class="lab">' + L('Диалог ', 'Dialogue ') + (i + 1) + ' · ' + L(...STAGE_LABEL[s.stage]) + '</p><h2 class="ct" lang="nb">' + nbTitle(d) + '</h2>' +
    (onBreak() ? '<p class="cap">' + L('слушать после перерыва', 'listen after the break') + '</p></div></div></div>'   // BREAK-COLLAPSE.md: no Play during a break
    : '<p class="cap">' + (tot ? fmtDur(tot) + L(' на диалоге', ' on this dialogue') : ruTitle(d)) + '</p>' +
    '<button class="btn" id="go">' + PLAYI + verb + '</button></div></div></div>');
}
register('home', app => {
  if(dayDone()){                                   // DAY-DONE-SCREEN.md: day finished → rest view; back to normal at local midnight
    app.innerHTML = restHomeHTML();
    const iv = setInterval(() => { if(!dayDone()) rerender(); }, 30000);
    return () => clearInterval(iv);
  }
  const cur = currentIndex(), sec = P.liveDaySec();
  const lastDone = DIALOGS.map((d, i) => dlgState(d.id).stage === 'done' ? i : -1).filter(i => i >= 0).pop();
  const nexts = [cur + 1, cur + 2].filter(k => k < DIALOGS.length);
  app.innerHTML =
    noteHTML() +
    '<div class="day">' + ring(sec) + '<div class="dtx"><b id="rnow" class="num">' + (dayDone() ? L('3 ч', '3 h') : fmtLive(sec)) + '</b><span id="sline">' + remain(sec) + '</span></div></div>' +
    '<div class="bblock"><p class="bl"><b id="bhl">' + (dayDone() ? doneLabelHTML() : blockLabel(number())) + '</b><span id="bleft">' + (dayDone() ? doneNote() : onBreak() ? L('после перерыва', 'after the break') : leftText(P.pending()) + L(' до перерыва', ' to the break')) + '</span></p>' + stripHTML(P.pending(), true) + '</div>' +
    '<div class="thread">' + (lastDone !== undefined ? doneItem(lastDone) : '') + curCard(cur) + nexts.map(i => nextItem(i)).join('') + '</div>' +
    '<button class="link-row" id="how">' + L('Как это работает ›', 'How it works ›') + '</button>';
  const imp = app.querySelector('#imp'); if(imp) imp.onclick = () => { update(st => { delete st.importNote; }); rerender(); };
  app.querySelector('#how').onclick = () => go('onboarding');
  const gob = app.querySelector('#go'); if(gob) gob.onclick = () => go('dialog', { i: cur, autoplay: true });
  else app.querySelector('.ccard').onclick = () => go('break');     // the button starts the sound right away
  bindThread(app);
  const live = () => {
    const s = P.liveDaySec(), f = Math.min(1, s / DAY_GOAL_SEC);
    const arc = app.querySelector('#arc'); if(arc) arc.setAttribute('d', pieD(f));
    const n = app.querySelector('#rnow'); if(n) n.textContent = dayDone() ? L('3 ч', '3 h') : fmtLive(s);
    const bh = app.querySelector('#bhl'); if(bh && dayDone()){ if(!bh.querySelector('.dchk')){ bh.innerHTML = doneLabelHTML(); app.querySelector('#bleft').textContent = doneNote(); } updateStrip(app, 0); } else if(bh){ bh.textContent = blockLabel(number()); app.querySelector('#bleft').textContent = onBreak() ? L('после перерыва', 'after the break') : leftText(P.pending()) + L(' до перерыва', ' to the break'); updateStrip(app, P.pending()); }
    const l = app.querySelector('#sline'); if(l) l.textContent = remain(s);
  };
  const iv = setInterval(() => { if(dayDone() && !app.querySelector('.rest')) return rerender(); live(); }, 1000);
  return () => clearInterval(iv);
});
