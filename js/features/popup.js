// Centred popup over the current screen (POPUPS SPEC 1.12): breaks, day goal, rest — and future «обращения»/rewards.
// popup({ k, img, title, text, sub (html right under the title), extra, primary: {label, on}, link: {label, on}, foot (html under the buttons), onClose, backdrop }) → { el, set(opts), close() }
// ✕, a tap on the backdrop, Telegram «Назад» and Esc all call onClose (the caller decides what closing means); close() just removes it.
import { L } from '../core/i18n.js?v=12f4fff464';
import { setOverlayBack } from '../core/router.js?v=12f4fff464';
import { icon } from '../core/icons.js?v=12f4fff464';
import { typo } from '../core/typo.js?v=12f4fff464';   // popups live outside #app, so the screen-level typo watcher never sees them

let cur = null;
const X = icon('x', 16);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function body(o){
  return (o.img ? '<div class="pop-art"><img class="pop-img" src="' + o.img + '" alt="" width="400" height="267"></div>' : '') +
    '<h2 class="pop-h" id="pop-h">' + o.title + '</h2>' + (o.sub || '') + (o.text ? '<p class="pop-p">' + o.text + '</p>' : '') + (o.extra || '') +
    (o.primary || o.link ? '<div class="pop-btns">' + (o.primary ? '<button class="btn pop-main" id="pop-main">' + o.primary.label + '</button>' : '') +
      (o.link ? '<button class="pop-link" id="pop-link">' + o.link.label + '</button>' : '') + '</div>' : '') + (o.foot || '');
}

export function popup(o){
  if(cur) cur.close(true);
  const el = document.createElement('div');
  el.className = 'pop' + (reduced() ? '' : ' pop-in');
  el.innerHTML = '<div class="pop-bg"></div><div class="pop-card" role="dialog" aria-modal="true" aria-labelledby="pop-h" data-k="' + (o.k || '') + '">' +
    '<button class="pop-x" id="pop-x" aria-label="' + L('Закрыть', 'Close') + '"><i>' + X + '</i></button><div class="pop-body"></div></div>';
  const card = el.querySelector('.pop-card'), bodyEl = el.querySelector('.pop-body');
  let opts = o, gone = false;
  const dismiss = () => { if(!gone && opts.onClose) opts.onClose(); else api.close(); };
  const set = n => {
    opts = Object.assign({}, opts, n);
    bodyEl.innerHTML = body(opts); typo(bodyEl);   // owner rule 1.12: nbsp for short words / units in every popup
    const m = bodyEl.querySelector('#pop-main'); if(m) m.onclick = () => opts.primary.on();
    const l = bodyEl.querySelector('#pop-link'); if(l) l.onclick = () => opts.link.on();
    if(n.k) card.dataset.k = n.k;
  };
  const onKey = e => { if(e.key === 'Escape') dismiss(); };
  const api = {
    el, set,
    close(now){
      if(gone) return; gone = true;
      if(cur === api) cur = null;
      document.removeEventListener('keydown', onKey); setOverlayBack(null);
      document.documentElement.classList.remove('has-pop');
      if(now || reduced()) el.remove();
      else { el.classList.add('pop-out'); setTimeout(() => el.remove(), 200); }
    },
  };
  set(o);
  el.querySelector('.pop-bg').onclick = () => { if(opts.backdrop !== false) dismiss(); };   // backdrop:false → only the buttons and ✕ decide (long-break offer, AD 3.12)
  el.querySelector('#pop-x').onclick = dismiss;
  document.addEventListener('keydown', onKey);
  document.body.appendChild(el);
  setOverlayBack(() => { dismiss(); return true; });
  if(!reduced()) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('pop-in')));
  document.documentElement.classList.add('has-pop');   // hides the break bar behind (one timer on screen, AD review 1.12)
  cur = api;
  return api;
}
export const popupOpen = k => !!cur && (!k || cur.el.querySelector('.pop-card').dataset.k === k);
export const closePopup = () => { if(cur) cur.close(); };
