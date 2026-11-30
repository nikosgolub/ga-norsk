// Blocks UI: strip (Home/Listen), «Блок N готов» sheet, break screen (5 / 20 min) and «Готово» state.
import { DIALOGS } from '../data/dialogs.js?v=24a02b0df1';
import { cover } from '../data/covers.js?v=24a02b0df1';
import { L } from '../core/i18n.js?v=24a02b0df1';
import { state, update, subscribe } from '../core/store.js?v=24a02b0df1';
import { blk, number, isLongAfter, breakMs, blockLen, remaining, fracCur, minLeft, BLOCKS_PER_DAY, ensureBlocks } from '../core/blocks.js?v=24a02b0df1';
import { currentIndex } from '../core/path.js?v=24a02b0df1';
import { GA_LOGO } from '../core/logo.js?v=24a02b0df1';
import { register, go, goRoot } from '../core/router.js?v=24a02b0df1';
import { openSheet, closeSheet } from '../features/wordcard.js?v=24a02b0df1';
import * as P from '../core/player.js?v=24a02b0df1';
import { nbTitle } from './path.js?v=24a02b0df1';
import { buzz } from '../core/tg.js?v=24a02b0df1';

export const blockLabel = n => (n <= BLOCKS_PER_DAY ? L('Блок ', 'Block ') + n + L(' из ', ' of ') + BLOCKS_PER_DAY : L('Блок ', 'Block ') + n);

// Six segments, an extra gap between the cycles 1–3 and 4–6; done = accent ring color, current partly filled.
// One continuous 3 h bar with 5 thin gaps (BLOCKS.md update 30.11, variant C). labels = «0 · 1 ч 30 · 3 ч» row under it (Home, break screens).
const stripPct = (pending = 0) => Math.min(100, (blk().done * blockLen() + blk().cur + pending) / (BLOCKS_PER_DAY * blockLen()) * 100);
export function stripHTML(pending = 0, labels = false){
  return '<div class="bstrip-w" id="bstrip"><div class="bstrip" role="img" aria-label="' + blockLabel(number()) + '"><i class="f" style="width:' + stripPct(pending).toFixed(2) + '%"></i>' +
    [1, 2, 3, 4, 5].map(k => '<s style="left:' + (k / BLOCKS_PER_DAY * 100).toFixed(3) + '%"></s>').join('') + '</div>' +
    (labels ? '<div class="bs-lab"><span>0</span><span>' + L('1 ч 30', '1 h 30') + '</span><span>' + L('3 ч', '3 h') + '</span></div>' : '') + '</div>';
}
export function updateStrip(root, pending = 0){
  const f = root.querySelector('#bstrip .f'); if(f) f.style.width = stripPct(pending).toFixed(2) + '%';
}
export const breakNote = () => isLongAfter(number()) ? L('большой перерыв 20 мин', 'long break 20 min') : L('перерыв 5 мин', 'break 5 min');
export const leftText = (pending = 0) => L('ещё ', '') + minLeft(remaining(pending)) + L(' мин', ' min left');

// ── end of block: sheet over the current screen ──
let sheetOpen = false;
export function maybeBlockEnd(){
  const b = blk();
  if(!b.pendingEnd || b.breakUntil) return;
  if(document.querySelector('.modal .bs-t')) return;          // already on screen (a sheet closed by the backdrop reopens next time)
  sheetOpen = true;
  const n = b.done, long = b.breakLong;
  const sh = openSheet('<h2 class="bs-t">' + L('Блок ', 'Block ') + n + L(' готов', ' done') + (long ? L(' · большой перерыв', ' · long break') : '') + '</h2>' +
    '<p class="bs-p">' + L('Вы занимались ', 'You studied ') + (long ? L('1 ч 30 мин', '1 h 30 min') : L('30 минут', '30 minutes')) + L('. Звук остановлен. Перерыв ', '. The sound is stopped. Break ') + (long ? L('20 минут', '20 minutes') : L('5 минут', '5 minutes')) + L(': встаньте, выпейте воды, посмотрите вдаль.', ': stand up, drink water, look into the distance.') + '</p>' +
    '<button class="btn" id="bk-start">' + L('Начать перерыв', 'Start the break') + '</button><button class="btn neutral" id="bk-skip">' + L('Пропустить перерыв', 'Skip the break') + '</button>');
  sh.querySelector('#bk-start').onclick = () => { sheetOpen = false; startBreak(); };
  sh.querySelector('#bk-skip').onclick = () => { sheetOpen = false; update(s => { const x = ensureBlocks(s); x.pendingEnd = false; x.skips = (x.skips || 0) + 1; }); closeSheet(); buzz('tap'); };
}
function startBreak(){
  const long = blk().breakLong;
  update(s => { const x = ensureBlocks(s); x.pendingEnd = false; x.breakUntil = Date.now() + breakMs(long); });
  closeSheet(); P.unload(); goRoot('break');
}

// ── break screen ──
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
register('break', app => {
  let lock = null;
  try{ if(navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {}); }catch(e){}
  const b = blk(), long = b.breakLong, total = breakMs(long), n = b.done, next = DIALOGS[currentIndex()];
  let iv = 0;
  const finish = () => {
    update(s => { const x = ensureBlocks(s); x.breakUntil = 0; x.pendingEnd = false; });
    goRoot('home');
  };
  const draw = () => {
    const left = blk().breakUntil - Date.now(), done = left <= 0;
    app.innerHTML = '<div class="brk"><div class="brk-top"><span class="logo" role="img" aria-label="Gå!">' + GA_LOGO + '</span></div>' + stripHTML(0, true) +
      '<p class="brk-sub">' + blockLabel(n) + L(' пройден', ' done') + '</p>' +
      '<p class="brk-lab">' + L('Перерыв после блока ', 'Break after block ') + n + (long ? L(' · большой', ' · long') : '') + '</p>' +
      (done ? '<p class="brk-time ready">' + L('Готово', 'Ready') + '</p>' : '<p class="brk-time" id="brk-time">' + fmt(left) + '</p><div class="brk-bar"><i id="brk-bar" style="width:' + Math.max(0, Math.min(100, left / total * 100)) + '%"></i></div>') +
      '<p class="brk-p">' + (done ? L('Отдохнули? Следующий блок продолжит диалог с того места, где вы остановились.', 'Rested? The next block continues the dialogue where you stopped.') : long ? L('Прогуляйтесь, поешьте, дайте глазам и ушам отдохнуть.', 'Take a walk, eat something, rest your eyes and ears.') : L('Встаньте, выпейте воды, посмотрите вдаль.', 'Stand up, drink water, look into the distance.')) + '</p>' +
      '<div class="brk-next"><img src="' + cover(next.id) + '" alt="" width="56" height="56"><span class="m-tx"><small>' + L('Дальше · блок ', 'Next · block ') + (n + 1) + '</small><b lang="nb">' + nbTitle(next) + '</b></span></div>' +
      (done ? '<button class="btn brk-cta" id="brk-go">' + L('Начать блок ', 'Start block ') + (n + 1) + '</button>' : '<button class="btn neutral brk-cta" id="brk-skip">' + L('Пропустить перерыв', 'Skip the break') + '</button>') + '</div>';
    const go1 = app.querySelector('#brk-go'); if(go1) go1.onclick = () => { finish(); goRoot('home'); setTimeout(() => go('dialog', { i: currentIndex(), autoplay: true }), 0); };
    const sk = app.querySelector('#brk-skip'); if(sk) sk.onclick = () => { update(s => { const x = ensureBlocks(s); x.skips = (x.skips || 0) + 1; }); finish(); };
    return done;
  };
  let finished = draw();
  if(!finished) iv = setInterval(() => {
    const left = blk().breakUntil - Date.now();
    if(left <= 0){ clearInterval(iv); finished = draw(); buzz('win'); return; }
    const t = app.querySelector('#brk-time'), bar = app.querySelector('#brk-bar');
    if(t) t.textContent = fmt(left); if(bar) bar.style.width = (left / total * 100) + '%';
  }, 500);
  return () => { clearInterval(iv); try{ if(lock) lock.release(); }catch(e){} };
});

// ── boot / triggers ──
export function initBlocks(){
  const check = () => { if(blk().breakUntil && !document.querySelector('.brk')) goRoot('break'); else maybeBlockEnd(); };
  subscribe(() => { if(blk().pendingEnd) maybeBlockEnd(); });
  document.addEventListener('visibilitychange', () => { if(!document.hidden) check(); });
  check();
}
