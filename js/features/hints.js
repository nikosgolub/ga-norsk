// First-meet hints (HOW-TO SPEC §1, AD 2.12): a dark bubble + pulsing ring around the target, one at a time, no button.
// Doing the action (a tap that matches `pass`) or any tap elsewhere dismisses it; that outside tap does not pass through.
// Either way the hint is seen forever (state.hints[id]). If the target leaves the page (screen change) it goes away unseen.
import { state, update } from '../core/store.js?v=26a406671a';
import { L } from '../core/i18n.js?v=26a406671a';
import { popupOpen } from './popup.js?v=26a406671a';
import { typo } from '../core/typo.js?v=26a406671a';

let cur = null;
export const seen = id => !!(state.hints && state.hints[id]);
export const markSeen = id => { if(!seen(id)) update(s => { (s.hints || (s.hints = {}))[id] = true; }); };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const blocked = () => popupOpen() || document.documentElement.classList.contains('is-ob') || document.documentElement.classList.contains('has-pop');

export function dismissHint(mark){ if(cur) cur.close(mark); }

// hint(id, () => targetEl, { ru: [main, sub], en: [main, sub], round, pass, delay, when })
export function hint(id, getTarget, o){
  if(seen(id) || cur) return;
  const t0 = setTimeout(() => show(), o.delay == null ? 600 : o.delay);
  let api = { close(){ clearTimeout(t0); if(cur === api) cur = null; } };
  cur = api;
  function show(){
    const target = getTarget();
    if(cur !== api) return;
    if(!target || !target.isConnected || blocked() || (o.when && !o.when())){ cur = null; return; }
    const [main, sub] = L(o.ru, o.en);
    const ring = document.createElement('div'), bub = document.createElement('div');
    ring.className = 'hint-ring' + (o.round ? ' round' : '') + (reduced() ? '' : ' pulse');
    bub.className = 'hint'; bub.setAttribute('role', 'status');
    bub.innerHTML = '<b></b>' + (sub ? '<small></small>' : '') + '<i class="hint-ar"></i>';
    bub.querySelector('b').textContent = main; if(sub) bub.querySelector('small').textContent = sub; typo(bub);
    document.body.append(ring, bub);
    let raf = 0, gone = false;
    const place = () => {
      if(gone) return;
      if(!target.isConnected){ api.close(false); return; }
      const r = target.getBoundingClientRect(), pad = o.round ? 4 : 6;
      Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      const sheet = target.closest('.modal-sheet, .sheet, .dlg') || document.body, sr = sheet.getBoundingClientRect();
      const left = Math.max(0, sr.left) + 12, width = Math.min(innerWidth, sr.right) - 12 - left;
      bub.style.left = left + 'px'; bub.style.width = width + 'px';
      const h = bub.offsetHeight, up = (r.top + r.height / 2 - sr.top) > sr.height * .4 && r.top - pad - 14 - h > 8;   // below a target in the top 40% of its sheet (AD: never over the header), else above when it fits
      bub.style.top = (up ? r.top - pad - 14 - h : r.bottom + pad + 14) + 'px';
      bub.classList.toggle('up', up);
      const ax = Math.max(18, Math.min(width - 18, r.left + r.width / 2 - left));
      bub.querySelector('.hint-ar').style.left = ax - 6 + 'px';
      raf = requestAnimationFrame(place);
    };
    place();
    requestAnimationFrame(() => bub.classList.add('on'));
    const onTap = e => {
      const hit = o.pass ? e.target.closest && e.target.closest(o.pass) : target.contains(e.target);
      api.close(true);
      if(!hit){ e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
    };
    addEventListener('click', onTap, true);
    api.close = mark => {
      if(gone) return; gone = true; if(cur === api) cur = null;
      cancelAnimationFrame(raf); removeEventListener('click', onTap, true);
      if(mark) markSeen(id);
      bub.classList.remove('on'); ring.remove();
      setTimeout(() => bub.remove(), reduced() ? 0 : 200);
    };
  }
  return api;
}
