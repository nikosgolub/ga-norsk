// Morning reminder (EASY-START §3, AD 3.12): the bot @ganorsk_app writes once a morning «Доброе утро! …» (worker/remind).
// state.remind = { on, t: 'HH:MM', tz, asked, done: local day reported as counted }. Off by default; offered once after the first counted day.
// Enabling asks Telegram for write access (requestWriteAccess) inside the tap; declined → stays off, no message. Test hooks: __gaInit, __gaWrite.
import { L } from '../core/i18n.js?v=fbe32c0acb';
import { state, update, subscribe } from '../core/store.js?v=fbe32c0acb';
import { TG, inTelegram } from '../core/tg.js?v=fbe32c0acb';
import { daySec, dstr, STREAK_MIN_SEC } from '../core/path.js?v=fbe32c0acb';
import { popup, popupOpen, closePopup } from './popup.js?v=fbe32c0acb';

export const REMIND_URL = 'https://ga-remind.nikosgolub.workers.dev';
export const DEFAULT_T = '07:30';
const tz = () => -new Date().getTimezoneOffset();
const R = () => state.remind || {};
const set = o => update(s => { s.remind = Object.assign({}, s.remind, o); });
const init = () => inTelegram ? TG.initData : (window.__gaInit || '');
async function call(path, body){
  const r = await fetch(REMIND_URL + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Tg-Init': init() }, body: JSON.stringify(body || {}) });
  if(!r.ok) throw new Error('http ' + r.status);
  return r.json();
}
// Telegram's own «allow the bot to message you» prompt; true when granted (or already allowed). Older clients without it: let the worker try.
function writeAccess(){
  if(window.__gaWrite) return window.__gaWrite();
  return new Promise(res => { try{ if(TG && TG.requestWriteAccess && TG.isVersionAtLeast && TG.isVersionAtLeast('6.9')) TG.requestWriteAccess(ok => res(!!ok)); else res(inTelegram); }catch(e){ res(false); } });
}
export const remindAvailable = () => !!init();
// → true when the reminder is on afterwards
export async function enable(t){
  const time = t || R().t || DEFAULT_T;
  if(!(await writeAccess())) { set({ on: false, asked: true }); return false; }
  try{ await call('/sub', { t: time, tz: tz(), l: state.lang }); set({ on: true, t: time, tz: tz(), asked: true }); return true; }
  catch(e){ set({ on: false, asked: true }); return false; }
}
export async function disable(){ set({ on: false }); try{ await call('/unsub'); }catch(e){} }
export async function setTime(t){ set({ t }); if(R().on) try{ await call('/sub', { t, tz: tz(), l: state.lang }); set({ tz: tz() }); }catch(e){} }

// app start: the worker may have dropped us (bot blocked → 403 there); the device moved to another offset (DST, travel) → re-register
export async function syncRemind(){
  if(!R().on) return;
  try{
    const s = await call('/state');
    if(!s.on) set({ on: false });
    else if(R().tz !== tz()) await call('/sub', { t: R().t || DEFAULT_T, tz: tz(), l: state.lang }).then(() => set({ tz: tz() }));
  }catch(e){}
}
// the day reached 10 min → tell the worker once, so this morning's message is skipped if not yet sent
let posting = false;
subscribe(() => {
  const r = R(), d = dstr();
  if(!r.on || r.done === d || posting || daySec(d) < STREAK_MIN_SEC) return;
  posting = true;
  call('/done', { tz: tz() }).then(() => set({ done: d })).catch(() => {}).finally(() => { posting = false; });
});

// Home: offered once, after the first counted day (today or earlier)
const counted = () => Object.values(state.days || {}).some(r => (r.l || 0) + (r.f || 0) + (r.s || 0) >= STREAK_MIN_SEC);
export function offerRemind(){
  if(!init() || R().asked || R().on || !counted() || popupOpen() || document.querySelector('.modal') || document.documentElement.classList.contains('is-ob')) return false;
  const t0 = R().t || DEFAULT_T;
  set({ asked: true });                                                   // once, whatever the answer
  const p = popup({ k: 'rm', title: L('Напоминать о занятиях?', 'Remind you to practise?'),
    text: L('Первый час после пробуждения — лучший для матрицы.', 'The first hour after waking up is the best one for the matrix.'),
    extra: '<div class="srow rm-row"><span>' + L('Время', 'Time') + '</span><input class="rm-t" id="rm-pt" type="time" value="' + t0 + '" aria-label="' + L('Время напоминания', 'Reminder time') + '"></div>',   // owner 3.12: the user picks the time (same row as Stats)
    primary: { label: L('Напоминать', 'Remind me'), on: () => { const v = p.el.querySelector('#rm-pt').value; closePopup(); enable(/^\d\d:\d\d$/.test(v) ? v : t0); } },
    link: { label: L('Не нужно', 'No, thanks'), on: closePopup }, onClose: closePopup });
  return true;
}
