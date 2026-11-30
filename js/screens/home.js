// Home, direction C: day block (ring 72 + minutes), path as a vertical thread with the current dialog expanded.
import { DIALOGS } from '../data/dialogs.js?v=f3c2f7d307';
import { cover } from '../data/covers.js?v=f3c2f7d307';
import { L, fmtDur, fmtLive, wordsN } from '../core/i18n.js?v=f3c2f7d307';
import { dlgState, currentIndex, daySec, DAY_GOAL_SEC, streak, STREAK_MIN_SEC, dlgTotal } from '../core/path.js?v=f3c2f7d307';
import { GA_LOGO } from '../core/logo.js?v=f3c2f7d307';
import * as P from '../core/player.js?v=f3c2f7d307';
import { doneItem, nextItem, bindThread, nbTitle, ruTitle, STAGE_LABEL } from './path.js?v=f3c2f7d307';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote } from './blocks.js?v=f3c2f7d307';
import { number } from '../core/blocks.js?v=f3c2f7d307';
import { register, go, rerender } from '../core/router.js?v=f3c2f7d307';
import { toggleTheme } from '../core/theme.js?v=f3c2f7d307';
import { state, update } from '../core/store.js?v=f3c2f7d307';
import * as cards from '../features/cards.js?v=f3c2f7d307';

const PLAYI = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const R = 31.5, C = 2 * Math.PI * R;
function ring(sec){
  const f = Math.min(1, sec / DAY_GOAL_SEC), a = 2 * Math.PI * (STREAK_MIN_SEC / DAY_GOAL_SEC);   // 10 min = 20°, svg is rotated −90°
  const nx = 36 + Math.cos(a) * R, ny = 36 + Math.sin(a) * R, ux = Math.cos(a), uy = Math.sin(a);
  return '<svg class="ring72" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="' + R + '" fill="none" stroke="var(--line)" stroke-width="9"/>' +
    '<circle id="arc" style="--c:' + C + '" cx="36" cy="36" r="' + R + '" fill="none" stroke="var(--ring-day)" stroke-width="9" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - f)) + '" stroke-linecap="' + (f < 0.015 ? 'butt' : 'round') + '"/>' +
    '<line x1="' + (nx - ux * 5.5) + '" y1="' + (ny - uy * 5.5) + '" x2="' + (nx + ux * 5.5) + '" y2="' + (ny + uy * 5.5) + '" stroke="var(--ink)" stroke-width="2"/></svg>';
}
const remain = sec => sec < STREAK_MIN_SEC ? L('до серии ещё ', 'to the streak: ') + Math.max(1, Math.ceil((STREAK_MIN_SEC - sec) / 60)) + L(' мин', ' min')
  : sec >= DAY_GOAL_SEC ? L('цель дня выполнена', 'goal reached') : L('ещё ', 'still ') + fmtDur(DAY_GOAL_SEC - sec);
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
    '<p class="cap">' + (tot ? fmtDur(tot) + L(' на диалоге · ориентир 3 ч', ' on this dialogue · guide 3 h') : ruTitle(d)) + '</p>' +
    '<button class="btn" id="go">' + PLAYI + verb + '</button></div></div></div>';
}
register('home', app => {
  const cur = currentIndex(), sec = P.liveDaySec();
  const lastDone = DIALOGS.map((d, i) => dlgState(d.id).stage === 'done' ? i : -1).filter(i => i >= 0).pop();
  const nexts = [cur + 1, cur + 2].filter(k => k < DIALOGS.length);
  app.innerHTML =
    noteHTML() +
    '<div class="day">' + ring(sec) + '<div class="dtx"><b id="rnow" class="num">' + fmtLive(sec) + '</b><span id="sline">' + L('из 3 ч · ', 'of 3 h · ') + remain(sec) + '</span></div></div>' +
    '<div class="bblock"><p class="bl"><b id="bhl">' + blockLabel(number()) + '</b><span id="bleft">' + leftText(P.pending()) + L(' до перерыва', ' to the break') + '</span></p>' + stripHTML(P.pending()) + '</div>' +
    '<div class="thread">' + (lastDone !== undefined ? doneItem(lastDone) : '') + curCard(cur) + nexts.map(i => nextItem(i)).join('') + '</div>' +
    '<button class="link-row" id="how">' + L('Как это работает ›', 'How it works ›') + '</button>';
  const imp = app.querySelector('#imp'); if(imp) imp.onclick = () => { update(st => { delete st.importNote; }); rerender(); };
  app.querySelector('#how').onclick = () => go('onboarding');
  app.querySelector('#go').onclick = () => go('dialog', { i: cur, autoplay: true });     // the button starts the sound right away
  bindThread(app);
  const live = () => {
    const s = P.liveDaySec(), f = Math.min(1, s / DAY_GOAL_SEC);
    const arc = app.querySelector('#arc'); if(arc){ arc.setAttribute('stroke-dashoffset', C * (1 - f)); arc.setAttribute('stroke-linecap', f < 0.015 ? 'butt' : 'round'); }
    const n = app.querySelector('#rnow'); if(n) n.textContent = fmtLive(s);
    const bh = app.querySelector('#bhl'); if(bh){ bh.textContent = blockLabel(number()); app.querySelector('#bleft').textContent = leftText(P.pending()) + L(' до перерыва', ' to the break'); app.querySelector('#bstrip').outerHTML = stripHTML(P.pending()); }
    const l = app.querySelector('#sline'); if(l) l.textContent = L('из 3 ч · ', 'of 3 h · ') + remain(s);
  };
  const iv = setInterval(live, 1000);
  return () => clearInterval(iv);
});
