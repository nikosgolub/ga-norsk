// Blocks UI: strip (Home/Listen), break / goal / rest popups, collapsed break bar.
import { L } from '../core/i18n.js?v=3c86ab11c9';
import { state, update, subscribe } from '../core/store.js?v=3c86ab11c9';
import { blk, number, dayDone, isLongAfter, breakMs, blockLen, remaining, fracCur, minLeft, BLOCKS_PER_DAY, ensureBlocks } from '../core/blocks.js?v=3c86ab11c9';
import { currentIndex, lastTask } from '../core/path.js?v=3c86ab11c9';
import { DIALOGS } from '../data/dialogs.js?v=3c86ab11c9';
import { go, goRoot, setGuard, rerender, screenName } from '../core/router.js?v=3c86ab11c9';
import { popup, popupOpen, closePopup } from '../features/popup.js?v=3c86ab11c9';
import * as P from '../core/player.js?v=3c86ab11c9';
import { ringSVG } from '../core/ring.js?v=3c86ab11c9';
import { confetti } from '../features/confetti.js?v=3c86ab11c9';
import { buzz } from '../core/tg.js?v=3c86ab11c9';
import { seen, markSeen } from '../features/hints.js?v=3c86ab11c9';
import { icon } from '../core/icons.js?v=3c86ab11c9';

export const blockLabel = n => (n <= BLOCKS_PER_DAY ? L('Полчаса\u00a0', 'Half-hour\u00a0') + n + L('\u00a0из\u00a0', '\u00a0of\u00a0') + BLOCKS_PER_DAY : L('Полчаса\u00a0', 'Half-hour\u00a0') + n);   // NO-BLOCK SPEC 2.12: screen-reader only, the unit has no visible name

// Six segments, an extra gap between the cycles 1–3 and 4–6; done = accent ring color, current partly filled.
// One continuous 3 h bar with 5 thin gaps (BLOCKS.md update 30.11, variant C). labels = «0 · 1,5 ч · 3 ч» (AD no-block r1: same format as the Home caption) row under it (Home, break screens).
const stripPct = (pending = 0) => blk().done >= BLOCKS_PER_DAY ? 100 : Math.min(100, (blk().done * blockLen() + blk().cur + pending) / (BLOCKS_PER_DAY * blockLen()) * 100);
export function stripHTML(pending = 0, labels = false){
  return '<div class="bstrip-w" id="bstrip"><div class="bstrip" role="img" aria-label="' + blockLabel(number()) + '"><i class="f" style="width:' + stripPct(pending).toFixed(2) + '%"></i>' +
    [1, 2, 3, 4, 5].map(k => '<s style="left:' + (k / BLOCKS_PER_DAY * 100).toFixed(3) + '%"></s>').join('') + '</div>' +
    (labels ? '<div class="bs-lab"><span>0</span><span>' + L('1,5 ч', '1.5 h') + '</span><span>' + L('3 ч', '3 h') + '</span></div>' : '') + '</div>';
}
export function updateStrip(root, pending = 0){
  const f = root.querySelector('#bstrip .f'); if(f) f.style.width = stripPct(pending).toFixed(2) + '%';
}
export const breakNote = () => isLongAfter(number()) ? L('большой перерыв 20 мин', 'long break 20 min') : L('перерыв 5 мин', 'break 5 min');
const CHECK = '<span class="dchk" aria-hidden="true">' + icon('check', 16) + '</span>';
export const doneLabelHTML = () => CHECK + L('Все 3\u00a0часа', 'All 3\u00a0hours');
export const doneNote = () => L('на сегодня хватит', 'enough for today');
export const leftText = (pending = 0) => L('ещё\u00a0', '') + minLeft(remaining(pending)) + L('\u00a0мин', '\u00a0min left');

// ── end of block: break / goal / rest popups over the current screen (POPUPS SPEC 1.12, design-review/2026-12-01-popups) ──
const IMG = { rest: 'img/b/day-done-rest.webp', short: 'img/b/break-5min-walk.webp', long: 'img/b/break-long-meditate.webp', goal: 'img/b/goal-day-trophy.webp' };
function once(key){                                    // confetti + haptic once per milestone per day (stored in state.blocks.confetti)
  if(((blk().confetti || {})[key]) === blk().day) return false;
  update(s => { const x = ensureBlocks(s); (x.confetti || (x.confetti = {}))[key] = x.day; });
  return true;
}
const BAR_SCREENS = new Set(['home', 'cards', 'path', 'stats']);
// after a popup closes: root screens re-render (the break bar / rest Home appear), anything else (dialog, hub) goes Home
const settle = () => { const n = screenName(); if(BAR_SCREENS.has(n)) rerender(); else goRoot('home'); };

export function maybeBlockEnd(){
  const b = blk();
  if(!b.pendingEnd || b.breakUntil || popupOpen()) return;
  P.endCue(b.done === BLOCKS_PER_DAY || state.lang === 'en' ? [P.CHIME] : [P.CHIME, 'audio/ui/break-ru.mp3']);   // A1: chime (+ «Перерыв» RU), then the element is released by breakEnd; the goal gets the chime only
  if(b.done === BLOCKS_PER_DAY) openGoal();                     // block 6: day goal replaces the long break
  else if(b.breakLong) openLongOffer();
  else startBreak();                                             // short break starts at once
}
function startBreak(open = true){
  const long = blk().breakLong;
  update(s => { const x = ensureBlocks(s); x.pendingEnd = false; x.breakMin = !open; x.breakUntil = Date.now() + breakMs(long); });
  P.unload(); P.breakSession();
  if(open) openBreak();
}
const skipBreak = () => { P.breakEnd(false); update(s => { const x = ensureBlocks(s); x.pendingEnd = false; x.breakUntil = 0; x.breakMin = false; x.skips = (x.skips || 0) + 1; }); buzz('tap'); closePopup(); settle(); };
const heroHTML = (kind, h, p) => '<img class="bscr-img" src="' + IMG[kind] + '" alt="" width="400" height="298"><h1 class="bscr-h">' + h + '</h1><p class="bscr-p">' + p + '</p>';
const SKIP = () => ({ label: L('Пропустить перерыв', 'Skip the break'), on: skipBreak });

// Long break offer (after block 3 = 1 h 30 min of active time). Close = start the break collapsed to the bar.
export const LONG_LATER_SEC = 300;
function openLongOffer(){
  popup({ k: 'long', img: IMG.long, title: L('Пора размяться', 'Time to stretch'),
    text: L('Полтора часа позади. Двадцать минут без звука и экрана.', 'An hour and a half done. Twenty minutes without sound or screen.'),   // A3: also true for someone listening on a walk
    primary: { label: L('Начать перерыв', 'Start the break'), on: () => startBreak() }, link: SKIP(),
    backdrop: false,   // A2 (AD 3.12): a stray tap on the dim must not decide; ✕ = «later»: offered again after the next 5 min of listening
    onClose: () => { P.breakEnd(false); update(s => { const x = ensureBlocks(s); x.pendingEnd = false; x.longLater = x.cur + LONG_LATER_SEC; }); buzz('tap'); closePopup(); settle(); } });
  if(once('blk3')) buzz('win');                               // confetti only at the 3 h goal
}

// Day goal (block 6 done = 3 h). One button; closing = «Готово».
function openGoal(){
  const done = () => { P.breakEnd(false); update(s => { const x = ensureBlocks(s); x.pendingEnd = false; }); closePopup(); goRoot('home'); };
  popup({ k: 'goal', img: IMG.goal, title: L('Фух, ну ты и даёшь!', 'Phew, you are amazing!'), text: L('3 часа языка за один день. Это очень круто. Ты молодец!', '3 hours of language in one day. That is really cool. Well done!'),
    primary: { label: L('Готово', 'Done'), on: done }, onClose: done });
  if(once('goal')){ confetti(true); buzz('win'); }
}

// ── break countdown (5 min / 20 min) and «Перерыв закончился». Close = collapse to the bar, the timer keeps running. ──
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const finish = () => P.breakEnd(false) || update(s => { const x = ensureBlocks(s); x.breakUntil = 0; x.pendingEnd = false; x.breakMin = false; });
const startNext = () => { finish(); closePopup(); goRoot('home'); setTimeout(() => { const c = P.current(), k = currentIndex(); go('dialog', { i: k, task: c && c.i === k ? c.mode : lastTask(DIALOGS[k].id) || undefined, autoplay: true }); }, 0); };   // owner 3.12: the block end unloads the player, so «Продолжить» resumes the dialog's last task (was: recTask → Follow jumped to Speak)
export function openBreak(){
  if(!onBreak()) return;
  if(blk().breakMin) update(s => { ensureBlocks(s).breakMin = false; });
  let lock = null, iv = 0;
  try{ if(navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {}); }catch(e){}
  const b = blk(), long = b.breakLong, total = breakMs(long), n = b.done;
  const stop = () => { clearInterval(iv); try{ if(lock) lock.release(); }catch(e){} lock = null; };
  const collapse = () => { stop(); update(s => { ensureBlocks(s).breakMin = true; }); buzz('tap'); closePopup(); settle(); };
  const endView = () => ({ k: 'break-end', title: L('Перерыв закончился', 'Break is over'), extra: '',
    text: L('Диалог продолжится с\u00a0того же места.', 'The dialogue picks up where you left off.'),
    primary: { label: L('Продолжить', 'Continue'), on: () => { stop(); startNext(); } }, link: null });
  const left0 = blk().breakUntil - Date.now();
  const pop = popup(left0 <= 0 ? Object.assign({ img: IMG[long ? 'long' : 'short'], onClose: collapse }, endView()) : {
    k: 'break', img: IMG[long ? 'long' : 'short'], onClose: collapse,
    title: long ? L('Пора размяться', 'Time to stretch') : L('Сними наушники на пять минут', 'Take the headphones off for five minutes'),   // A3 (AD 3.12): no desk-only «встань / посмотри вдаль»
    text: long ? L('Двадцать минут без звука и экрана.', 'Twenty minutes without sound or screen.') : L('Дай ушам отдохнуть.', 'Let your ears rest.'),
    sub: '<p class="pop-cd" role="timer" id="brk-time"></p>',   // A4: the time left right under the title, 24/28 tabular; the small ring is gone
    extra: (seen('brk') ? '' : '<p class="pop-note">' + L('Крестик сворачивает окно, перерыв продолжится.', '✕ folds the window, the break keeps going.') + '</p>'),   // first break only (HOW-TO SPEC §1)
    link: SKIP() });
  markSeen('brk');
  const origClose = pop.close; pop.close = now => { stop(); origClose(now); };
  if(left0 <= 0) return;
  const tick = () => {
    const left = blk().breakUntil - Date.now();
    if(left <= 0){ clearInterval(iv); pop.set(endView()); buzz('win'); return; }
    const t = pop.el.querySelector('#brk-time'); if(t) t.textContent = fmt(left);
  };
  tick(); iv = setInterval(tick, 500);
}

// ── boot / triggers ──
export function initBlocks(){
  const check = () => { if(blk().breakUntil){ P.breakSession(); if(!blk().breakMin && !popupOpen()) openBreak(); } else maybeBlockEnd(); };
  subscribe(() => { if(blk().pendingEnd) maybeBlockEnd(); });
  document.addEventListener('visibilitychange', () => { if(!document.hidden) check(); });
  check();
}

// ── after the 3 h goal: rest until local midnight (DAY-DONE-SCREEN.md, owner 1.12) ──
// Home shows restHomeHTML(); every way into a dialog (mini-player, path rows, «Продолжить») opens the rest popup instead and stays put.
const DOT = '<i class="rest-dot" aria-hidden="true"></i>';
export const restHomeHTML = () => '<div class="rest">' + heroHTML('rest', L('День закончен.<br>Приходи завтра', 'Day finished.<br>Come back tomorrow'),
  L('Отличная работа. Теперь отдых: мозгу нужно время, чтобы усвоить услышанное. Новый день откроется в полночь.', 'Great work. Now rest: your brain needs time to absorb what you heard. A new day opens at midnight.')) +
  '<span class="rest-chip">' + DOT + L('3 ч · цель выполнена', '3 h · goal reached') + '</span></div>';
export function openRest(){
  popup({ k: 'rest', img: IMG.rest, title: L('На сегодня всё. Отдыхай', 'That is all for today. Rest'),
    text: L('Три часа позади. Мозгу нужно время, чтобы усвоить услышанное. Завтра продолжим.', 'Three hours done. Your brain needs time to absorb what you heard. We continue tomorrow.'),
    primary: { label: L('Хорошо', 'OK'), on: () => closePopup() },   // owner 1.12: «Хорошо» closes; cards are the secondary link
    link: { label: L('Повторить карточки', 'Review cards'), on: () => { closePopup(); goRoot('cards'); go('review'); } },
    onClose: () => closePopup() });
}
export const onBreak = () => !!blk().breakUntil;
// a dialog can't open after the goal (rest popup) or during a running break (break popup); an ended break is finished by starting the dialog
setGuard((name, params) => {
  if(name !== 'dialog') return [name, params];
  if(dayDone()){ openRest(); return null; }
  if(onBreak()){ if(blk().breakUntil > Date.now()){ openBreak(); return null; } finish(); }
  return [name, params];
});

// Collapsed break: bar above the footer on root screens (BREAK-COLLAPSE.md). Tap → break popup. At 0 → «break is over» + haptic once.
let buzzedFor = 0;
export function mountBreakBar(name){
  if(!BAR_SCREENS.has(name) || !onBreak()) return null;
  const b = blk(), el = document.createElement('button'), html = document.documentElement;
  el.className = 'mini bbar';
  el.onclick = () => openBreak();
  document.body.appendChild(el); html.classList.add('has-bbar');
  const draw = () => {
    if(!onBreak()){ el.remove(); html.classList.remove('has-bbar'); return; }
    const left = blk().breakUntil - Date.now(), end = left <= 0;
    if(end && buzzedFor !== b.breakUntil){ buzzedFor = b.breakUntil; buzz('win'); }
    const lab = end ? L('Перерыв закончился. Продолжить', 'Break is over. Continue') : L('Перерыв, осталось ', 'Break, ') + Math.ceil(left / 60000) + L(' мин', ' min left');   // A5: the label carries the time, changes once a minute
    if(el.getAttribute('aria-label') !== lab) el.setAttribute('aria-label', lab);
    el.innerHTML = '<img src="' + IMG[b.breakLong ? 'long' : 'short'] + '" alt="" width="40" height="40"><span class="mini-tx"><b>' + (end ? L('Перерыв закончился', 'Break is over') : L('Перерыв', 'Break')) + '</b><small>' +
      (end ? L('Продолжить', 'Continue') : L('Звук вернётся после перерыва', 'Sound returns after the break')) + '</small></span>' +
      (end ? '' : '<span class="bbar-c">' + ringSVG(24, 4, left / breakMs(b.breakLong)) + '<b>' + fmt(left) + '</b></span>');
  };
  draw(); const iv = setInterval(draw, 1000);
  return () => { clearInterval(iv); el.remove(); html.classList.remove('has-bbar'); };
}
