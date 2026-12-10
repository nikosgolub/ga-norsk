// Morning reminder (EASY-START §3, AD 3.12): the bot @ganorsk_app writes once a morning «Доброе утро! …» (worker/remind).
// state.remind = { on, t: 'HH:MM', tz, asked, done: local day reported as counted }. Off by default; offered once after the first counted day.
// Enabling asks Telegram for write access (requestWriteAccess) inside the tap; declined → stays off, no message. Test hooks: __gaInit, __gaWrite.
import { L } from '../core/i18n.js?v=d8145ecb8b';
import { state, update, subscribe } from '../core/store.js?v=d8145ecb8b';
import { TG, inTelegram } from '../core/tg.js?v=d8145ecb8b';
import { daySec, dstr, DAY_GOAL_SEC } from '../core/path.js?v=d8145ecb8b';
import { popup, popupOpen, closePopup } from './popup.js?v=d8145ecb8b';
import { icon } from '../core/icons.js?v=d8145ecb8b';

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
// AD 3.12 (owner: «не вижу, где выбрать время»): one time row for Stats and the offer popup — always visible, the WHOLE row (≥48) is the
// picker: a transparent <input type=time> stretched over it (iOS opens the wheel on a direct tap); showPicker() where supported as a fallback.
export const timeRowHTML = (id, t, off, cls) => '<label class="srow rm-tr' + (off ? ' off' : '') + (cls ? ' ' + cls : '') + '"><span>' + L('Время', 'Time') + '</span><b class="rm-v">' + t + '</b><i class="rm-ic" aria-hidden="true">' + icon('clock', 16) + '</i>' +
  '<input class="rm-t" id="' + id + '" type="time" value="' + t + '" aria-label="' + L('Время напоминания', 'Reminder time') + '"></label>';
export function bindTimeRow(root, id, onPick){
  const t = root.querySelector('#' + id); if(!t) return;
  const v = t.parentNode.querySelector('.rm-v');
  t.onclick = () => { try{ if(t.showPicker) t.showPicker(); }catch(e){} };
  t.oninput = t.onchange = () => { if(!/^\d\d:\d\d$/.test(t.value)) return; v.textContent = t.value; if(onPick) onPick(t.value); };
}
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
// the day reached 3 h (counted) → tell the worker once, so this morning's message is skipped if not yet sent
let posting = false;
subscribe(() => {
  const r = R(), d = dstr();
  if(!r.on || r.done === d || posting || daySec(d) < DAY_GOAL_SEC) return;
  posting = true;
  call('/done', { tz: tz() }).then(() => set({ done: d })).catch(() => {}).finally(() => { posting = false; });
});

// Home: offered once, after the first real practice (≥ 10 min on any day). Not «a counted day»: that now needs 3 h (owner 10.12), and a beginner who never reaches 3 h needs the reminder most.
const counted = () => Object.values(state.days || {}).some(r => (r.l || 0) + (r.f || 0) + (r.s || 0) >= 600);
export function offerRemind(){
  if(!init() || R().asked || R().on || !counted() || popupOpen() || document.querySelector('.modal') || document.documentElement.classList.contains('is-ob')) return false;
  const t0 = R().t || DEFAULT_T;
  set({ asked: true });                                                   // once, whatever the answer
  const p = popup({ k: 'rm', title: L('Напоминать о занятиях?', 'Remind you to practise?'),
    text: L('Первый час после пробуждения — лучший для матрицы.', 'The first hour after waking up is the best one for the matrix.'),
    extra: timeRowHTML('rm-pt', t0, false, 'rm-row'),   // owner 3.12: the user picks the time (same row as Stats)
    primary: { label: L('Напоминать', 'Remind me'), on: () => { const v = p.el.querySelector('#rm-pt').value; closePopup(); enable(/^\d\d:\d\d$/.test(v) ? v : t0); } },
    link: { label: L('Не нужно', 'No, thanks'), on: closePopup }, onClose: closePopup });
  bindTimeRow(p.el, 'rm-pt');
  return true;
}
