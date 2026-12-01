// Blocks UI: strip (Home/Listen), «Блок N готов» sheet, break screen (5 / 20 min) and «Готово» state.
import { L } from '../core/i18n.js?v=d205744c25';
import { state, update, subscribe } from '../core/store.js?v=d205744c25';
import { blk, number, dayDone, isLongAfter, breakMs, blockLen, remaining, fracCur, minLeft, BLOCKS_PER_DAY, ensureBlocks } from '../core/blocks.js?v=d205744c25';
import { currentIndex } from '../core/path.js?v=d205744c25';
import { register, go, goRoot, setGuard } from '../core/router.js?v=d205744c25';
import * as P from '../core/player.js?v=d205744c25';
import { ringSVG, setRing } from '../core/ring.js?v=d205744c25';
import { confetti } from '../features/confetti.js?v=d205744c25';
import { buzz } from '../core/tg.js?v=d205744c25';

export const blockLabel = n => (n <= BLOCKS_PER_DAY ? L('Блок\u00a0', 'Block\u00a0') + n + L('\u00a0из\u00a0', '\u00a0of\u00a0') + BLOCKS_PER_DAY : L('Блок\u00a0', 'Block\u00a0') + n);

// Six segments, an extra gap between the cycles 1–3 and 4–6; done = accent ring color, current partly filled.
// One continuous 3 h bar with 5 thin gaps (BLOCKS.md update 30.11, variant C). labels = «0 · 1 ч 30 · 3 ч» row under it (Home, break screens).
const stripPct = (pending = 0) => blk().done >= BLOCKS_PER_DAY ? 100 : Math.min(100, (blk().done * blockLen() + blk().cur + pending) / (BLOCKS_PER_DAY * blockLen()) * 100);
export function stripHTML(pending = 0, labels = false){
  return '<div class="bstrip-w" id="bstrip"><div class="bstrip" role="img" aria-label="' + blockLabel(number()) + '"><i class="f" style="width:' + stripPct(pending).toFixed(2) + '%"></i>' +
    [1, 2, 3, 4, 5].map(k => '<s style="left:' + (k / BLOCKS_PER_DAY * 100).toFixed(3) + '%"></s>').join('') + '</div>' +
    (labels ? '<div class="bs-lab"><span>0</span><span>' + L('1 ч 30', '1 h 30') + '</span><span>' + L('3 ч', '3 h') + '</span></div>' : '') + '</div>';
}
export function updateStrip(root, pending = 0){
  const f = root.querySelector('#bstrip .f'); if(f) f.style.width = stripPct(pending).toFixed(2) + '%';
}
export const breakNote = () => isLongAfter(number()) ? L('большой перерыв 20 мин', 'long break 20 min') : L('перерыв 5 мин', 'break 5 min');
const CHECK = '<span class="dchk" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#141414" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>';
export const doneLabelHTML = () => CHECK + L('Все 6 блоков', 'All 6 blocks');
export const doneNote = () => L('на сегодня хватит', 'enough for today');
export const leftText = (pending = 0) => L('ещё\u00a0', '') + minLeft(remaining(pending)) + L('\u00a0мин', '\u00a0min left');

// ── end of block: full-screen break / goal screens (design-review/2026-11-30-breaks/SPEC.md) ──
const IMG = { rest: 'img/b/day-done-rest.webp', short: 'img/b/break-5min-walk.webp', long: 'img/b/break-long-meditate.webp', goal: 'img/b/goal-day-trophy.webp' };
const onBScreen = () => !!document.querySelector('.bscr');
function once(key){                                    // confetti + haptic once per milestone per day (stored in state.blocks.confetti)
  if(((blk().confetti || {})[key]) === blk().day) return false;
  update(s => { const x = ensureBlocks(s); (x.confetti || (x.confetti = {}))[key] = x.day; });
  return true;
}
export function maybeBlockEnd(){
  const b = blk();
  if(!b.pendingEnd || b.breakUntil || onBScreen()) return;
  P.unload();
  if(b.done === BLOCKS_PER_DAY) goRoot('goal');                 // block 6: day goal replaces the long break
  else if(b.breakLong) goRoot('longbreak');
  else startBreak();                                             // short break starts at once
}
function startBreak(){
  const long = blk().breakLong;
  update(s => { const x = ensureBlocks(s); x.pendingEnd = false; x.breakMin = false; x.breakUntil = Date.now() + breakMs(long); });
  P.unload(); goRoot('break');
}
const skipBreak = () => { update(s => { const x = ensureBlocks(s); x.pendingEnd = false; x.breakUntil = 0; x.breakMin = false; x.skips = (x.skips || 0) + 1; }); buzz('tap'); goRoot('home'); };
const heroHTML = (kind, h, p) => '<img class="bscr-img" src="' + IMG[kind] + '" alt="" width="400" height="298"><h1 class="bscr-h">' + h + '</h1><p class="bscr-p">' + p + '</p>';
const PIE = () => ringSVG(24, 4, 1, 'id="bpie"') + '<b id="brk-time"></b>';
const FOLD = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

// Long break offer (after block 3 = 1 h 30 min of active time)
register('longbreak', app => {
  app.innerHTML = '<div class="bscr" data-k="long">' + heroHTML('long', L('Пора размяться', 'Time to stretch'),
    L('Полтора часа позади, отличная работа. Голова поработала, дай ей переключиться: прогуляйся, подвигайся или посиди в тишине. Двадцать минут без экрана.', 'An hour and a half done, great work. Give your head a switch: take a walk, move around or sit in silence. Twenty minutes off the screen.')) +
    '<div class="bscr-btns"><button class="btn bscr-main" id="go-brk">' + L('Начать перерыв', 'Start the break') + '</button><button class="bscr-sec" id="skip-brk">' + L('Пропустить перерыв', 'Skip the break') + '</button></div></div>';
  app.querySelector('#go-brk').onclick = startBreak;
  app.querySelector('#skip-brk').onclick = skipBreak;
  if(once('blk3')) buzz('win');                               // confetti only at the 3 h goal
  return null;
});

// Day goal (block 6 done = 3 h)
register('goal', app => {
  const done = () => update(s => { const x = ensureBlocks(s); x.pendingEnd = false; });
  app.innerHTML = '<div class="bscr" data-k="goal">' + heroHTML('goal', L('Фух, ну ты и даёшь!', 'Phew, you are amazing!'), L('3 часа языка за один день. Это очень круто. Ты молодец!', '3 hours of language in one day. That is really cool. Well done!')) +
    '<div class="bscr-btns"><button class="btn bscr-main" id="g-ok">' + L('Готово', 'Done') + '</button><button class="bscr-sec" id="g-more">' + L('Закончить на сегодня', 'Finish for today') + '</button></div></div>';
  app.querySelector('#g-ok').onclick = () => { done(); goRoot('home'); };
  app.querySelector('#g-more').onclick = () => { done(); goRoot('home'); };
  if(once('goal')){ confetti(true); buzz('win'); }
  return null;
});

// ── break countdown (5 min / 20 min) ──
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
register('break', app => {
  if(blk().breakMin) update(s => { ensureBlocks(s).breakMin = false; });
  let lock = null;
  try{ if(navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {}); }catch(e){}
  const b = blk(), long = b.breakLong, total = breakMs(long), n = b.done;
  let iv = 0;
  const finish = () => { update(s => { const x = ensureBlocks(s); x.breakUntil = 0; x.pendingEnd = false; x.breakMin = false; }); };
  const draw = () => {
    const left = blk().breakUntil - Date.now(), done = left <= 0;
    app.innerHTML = '<div class="bscr" data-k="break">' + (done ? '' : '<div class="bscr-top"><button class="bfold" id="brk-fold" aria-label="' + L('Свернуть', 'Collapse') + '">' + FOLD + '</button><div class="bscr-cd" role="timer">' + PIE() + '</div></div>') + (done
      ? heroHTML(long ? 'long' : 'short', L('Отдых закончился', 'Break is over'), L('Следующий блок продолжит диалог с того места, где ты остановил паузу.', 'The next block continues the dialogue where you paused.'))
      : heroHTML(long ? 'long' : 'short', long ? L('Пора размяться', 'Time to stretch') : L('Встань на пять минут', 'Stand up for five minutes'),
          long ? L('Прогуляйся, подвигайся или посиди в тишине. Двадцать минут без экрана.', 'Take a walk, move around or sit in silence. Twenty minutes off the screen.') : L('Потянись, пройдись по комнате или просто посмотри вдаль.', 'Stretch, walk around the room or just look into the distance.')) +
        '') +
      '<div class="bscr-btns">' + (done ? '<button class="btn bscr-main" id="brk-go">' + L('Начать блок ', 'Start block ') + (n + 1) + '</button>' : '<button class="bscr-sec" id="brk-skip">' + L('Пропустить перерыв', 'Skip the break') + '</button>') + '</div></div>';
    const go1 = app.querySelector('#brk-go'); if(go1) go1.onclick = () => { finish(); goRoot('home'); setTimeout(() => { const c = P.current(), k = currentIndex(); go('dialog', { i: k, task: c && c.i === k ? c.mode : undefined, autoplay: true }); }, 0); };
    const fo = app.querySelector('#brk-fold'); if(fo) fo.onclick = () => {   // BREAK-COLLAPSE.md: the break keeps running, a bar above the footer reopens it
      update(s => { ensureBlocks(s).breakMin = true; }); buzz('tap');
      const sc = app.querySelector('.bscr'); sc.classList.add('folding'); setTimeout(() => goRoot('home'), 250);
    };
    const sk = app.querySelector('#brk-skip'); if(sk) sk.onclick = () => { update(s => { const x = ensureBlocks(s); x.skips = (x.skips || 0) + 1; }); finish(); buzz('tap'); goRoot('home'); };
    tickCd();
    return done;
  };
  const tickCd = () => {
    const left = blk().breakUntil - Date.now(), t = app.querySelector('#brk-time'), pie = app.querySelector('#bpie');
    if(t) t.textContent = fmt(left);
    setRing(pie, left / total);
  };
  let finished = draw();
  if(!finished) iv = setInterval(() => {
    if(blk().breakUntil - Date.now() <= 0){ clearInterval(iv); finished = draw(); buzz('win'); return; }
    tickCd();
  }, 500);
  return () => { clearInterval(iv); try{ if(lock) lock.release(); }catch(e){} };
});

// ── boot / triggers ──
export function initBlocks(){
  const check = () => { if(blk().breakUntil && !blk().breakMin && !document.querySelector('.bscr[data-k="break"]')) goRoot('break'); else maybeBlockEnd(); };
  subscribe(() => { if(blk().pendingEnd) maybeBlockEnd(); });
  document.addEventListener('visibilitychange', () => { if(!document.hidden) check(); });
  check();
}

// ── after the 3 h goal: rest until local midnight (DAY-DONE-SCREEN.md, owner 1.12) ──
// Home shows restHomeHTML(); every way into a dialog (mini-player, path rows, «Продолжить») lands on the «rest» screen instead.
const DOT = '<i class="rest-dot" aria-hidden="true"></i>';
export const restHomeHTML = () => '<div class="rest">' + heroHTML('rest', L('День закончен.<br>Приходи\u00a0завтра', 'Day finished.<br>Come back tomorrow'),
  L('Отличная работа. Теперь отдых: мозгу нужно время, чтобы усвоить услышанное. Новый день откроется в\u00a0полночь.', 'Great work. Now rest: your brain needs time to absorb what you heard. A new day opens at\u00a0midnight.')) +
  '<span class="rest-chip">' + DOT + L('3\u00a0ч · цель выполнена', '3\u00a0h · goal reached') + '</span></div>';
register('rest', app => {
  app.innerHTML = '<div class="bscr" data-k="rest">' + heroHTML('rest', L('На сегодня всё.<br>Отдыхай', 'That is all for today.<br>Rest'),
    L('Три часа позади. Мозгу нужно время, чтобы усвоить услышанное. Прогуляйся, поспи, займись другим. Завтра продолжим.', 'Three hours done. Your brain needs time to absorb what you heard. Take a walk, sleep, do something else. We continue tomorrow.')) +
    '<div class="bscr-btns"><button class="btn bscr-main" id="rest-cards">' + L('Повторить карточки', 'Review cards') + '</button></div></div>';
  app.querySelector('#rest-cards').onclick = () => { goRoot('cards'); go('review'); };
  return null;
});
export const onBreak = () => !!blk().breakUntil;
setGuard((name, params) => name !== 'dialog' ? [name, params] : dayDone() ? ['rest', {}] : onBreak() ? ['break', {}] : [name, params]);

// Collapsed break: bar above the footer on root screens (BREAK-COLLAPSE.md). Tap → break screen. At 0 → «break is over» + haptic once.
let buzzedFor = 0;
const BAR_SCREENS = new Set(['home', 'cards', 'path', 'stats']);
export function mountBreakBar(name){
  if(!BAR_SCREENS.has(name) || !onBreak()) return null;
  const b = blk(), el = document.createElement('button'), html = document.documentElement;
  el.className = 'mini bbar'; el.setAttribute('aria-label', L('Перерыв — открыть', 'Break — open'));
  el.onclick = () => go('break');
  document.body.appendChild(el); html.classList.add('has-bbar');
  const draw = () => {
    const left = blk().breakUntil - Date.now(), end = left <= 0;
    if(end && buzzedFor !== b.breakUntil){ buzzedFor = b.breakUntil; buzz('win'); }
    el.innerHTML = '<img src="' + IMG[b.breakLong ? 'long' : 'short'] + '" alt="" width="40" height="40"><span class="mini-tx"><b>' + (end ? L('Перерыв закончился', 'Break is over') : L('Перерыв', 'Break')) + '</b><small>' +
      (end ? L('Начать блок\u00a0', 'Start block\u00a0') + (b.done + 1) : L('Звук вернётся после перерыва', 'Sound returns after the break')) + '</small></span>' +
      (end ? '' : '<span class="bbar-c">' + ringSVG(24, 4, left / breakMs(b.breakLong)) + '<b>' + fmt(left) + '</b></span>');
  };
  draw(); const iv = setInterval(draw, 1000);
  return () => { clearInterval(iv); el.remove(); html.classList.remove('has-bbar'); };
}
