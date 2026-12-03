// Warm-up before «Говорить» (EASY-START SPEC §3, AD 3.12): a compact popup, 4 mouth/lip exercises and a 60 s ring timer.
// Once a day at most; «Больше не показывать» turns it off for good (state.warmup = { day, off }). No time goes into the day ring.
import { L } from '../core/i18n.js?v=51d58b8d2d';
import { state, update } from '../core/store.js?v=51d58b8d2d';
import { popup, popupOpen } from './popup.js?v=51d58b8d2d';
import { ringSVG, setRing } from '../core/ring.js?v=51d58b8d2d';
import { dkey } from '../core/blocks.js?v=51d58b8d2d';
import { buzz } from '../core/tg.js?v=51d58b8d2d';

const SEC = 60;
const STEPS = [
  ['Помассируй щёки и губы пальцами', 'Massage your cheeks and lips with your fingers'],
  ['Вытяни губы трубочкой и растяни в улыбку — 10 раз', 'Push your lips into a tube, then stretch into a smile — 10 times'],
  ['Покрути языком по кругу за губами — по 5 раз в каждую сторону', 'Circle your tongue behind your lips — 5 times each way'],
  ['Пофыркай губами, как лошадь', 'Blow through your lips like a horse'],
];
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export const warmupDue = () => { const w = state.warmup || {}; return !w.off && w.day !== dkey(); };

export function warmup(){
  if(!warmupDue() || popupOpen()) return null;
  update(s => { s.warmup = Object.assign({}, s.warmup, { day: dkey() }); });   // shown = done for today, whatever the user taps
  let t0 = 0, raf = 0, off = false;
  const extra = () => '<ol class="wu-l">' + STEPS.map(([r, e]) => '<li>' + L(r, e) + '</li>').join('') + '</ol>' +
    '<div class="wu-r">' + ringSVG(64, 4, 0) + '<span class="wu-t" id="wu-t">' + mmss(SEC) + '</span></div>';
  const foot = () => '<button class="wu-off" id="wu-off" role="checkbox" aria-checked="' + off + '"><i aria-hidden="true"></i>' + L('Больше не показывать', 'Don\'t show again') + '</button>';
  const close = () => { cancelAnimationFrame(raf); if(off) update(s => { s.warmup.off = true; }); p.close(); };
  const tick = () => {
    const el = (performance.now() - t0) / 1000, left = Math.max(0, SEC - el);
    setRing(p.el.querySelector('.wu-r .rg'), el / SEC);
    const t = p.el.querySelector('#wu-t'); if(t) t.textContent = mmss(Math.ceil(left));
    if(left <= 0){ buzz('win'); close(); return; }
    raf = requestAnimationFrame(tick);
  };
  const bindOff = () => { const b = p.el.querySelector('#wu-off'); b.onclick = () => { off = !off; b.setAttribute('aria-checked', off); buzz('select'); }; };
  const start = () => { t0 = performance.now(); buzz('tap'); p.set({ primary: { label: L('Готово', 'Done'), on: close } }); bindOff(); tick(); };
  const p = popup({ k: 'wu', title: L('Разминка, 1 минута', 'Warm-up, 1 minute'), extra: extra(), foot: foot(),
    primary: { label: L('Начать', 'Start'), on: start }, link: { label: L('Пропустить', 'Skip'), on: close }, onClose: close });
  bindOff();
  return p;
}
