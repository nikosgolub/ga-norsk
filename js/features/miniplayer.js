// Мини-плеер на главной и в карточках: звук не гаснет при выходе из диалога.
import { DIALOGS } from '../data/dialogs.js?v=49f20d0204';
import { cover } from '../data/covers.js?v=49f20d0204';
import { current, playing, toggle, subscribe, pending } from '../core/player.js?v=49f20d0204';
import { go } from '../core/router.js?v=49f20d0204';
import { state } from '../core/store.js?v=49f20d0204';
import { dayDone, remaining, blockLen } from '../core/blocks.js?v=49f20d0204';
import { L } from '../core/i18n.js?v=49f20d0204';
import { nbTitle, numTitle } from '../screens/path.js?v=49f20d0204';

const PLAY = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const PAUSE = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
const RR = 24.25, RC = 2 * Math.PI * RR;   // ring 52, stroke 3.5
const SCREENS = new Set(['home', 'cards', 'path', 'stats']);

export function mountMini(name, app){
  if(!SCREENS.has(name)) return null;
  let el = null, lastH = "";
  const draw = () => {
    const P = dayDone() || (state.blocks && state.blocks.breakUntil) ? null : current();   // no mini-player after the 3 h goal (DAY-DONE-SCREEN) or during a break (BREAK-COLLAPSE)
    if(!P){ if(el){ el.remove(); el = null; app.classList.remove('has-mini'); } return; }
    const d = DIALOGS[P.i];
    if(!el){ lastH = '';
      el = document.createElement('div'); el.className = 'mini glass'; document.body.appendChild(el); app.classList.add('has-mini');
      el.onclick = e => { const C = current() || P;
        // owner bug 2.12: Play in Follow/Speak must not run without the text on screen (time counted as Follow) → open the task screen and play there
        if(e.target.closest('.mini-pp') && (playing() || C.mode === 'listen')) toggle();
        else go('dialog', { i: C.i, task: C.mode, autoplay: !playing() && e.target.closest('.mini-pp') ? true : undefined }); };
    }
    // MINI-PLAY UPDATE 1.12 (B): title on top, caption under it; time left of the block + Play/Pause inside a draining ring
    const h = '<img src="' + cover(d.id) + '" alt="" width="44" height="44"><span class="mini-tx"><b class="mini-t">' + numTitle(P.i) + '</b><small>' + (P.mode === 'follow' ? L('Следить', 'Follow') : P.mode === 'speak' ? L('Говорить', 'Speak') : L('Слушать', 'Listen')) + '</small></span>' +
      '<span class="mini-left num"></span><span class="mini-ring"><svg viewBox="0 0 52 52" aria-hidden="true"><circle class="trk" cx="26" cy="26" r="' + RR + '"/><circle class="arc" cx="26" cy="26" r="' + RR + '" stroke-dasharray="' + RC.toFixed(2) + '"/></svg>' +
      '<button class="mini-pp" aria-label="' + (playing() ? L('Пауза', 'Pause') : L('Играть', 'Play')) + '">' + (playing() ? PAUSE : PLAY) + '</button></span>';
    if(lastH !== h){ lastH = h; el.innerHTML = h; }   // rebuild only on a real change: a per-tick rebuild replaced the button mid-press (AD 2.12)
    tick();
  };
  const tick = () => {
    if(!el) return;
    const left = remaining(pending()), s = Math.max(0, Math.round(left)), t = el.querySelector('.mini-left'), a = el.querySelector('.arc');
    if(t) t.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if(a) a.setAttribute('stroke-dashoffset', (RC * (1 - Math.min(1, left / blockLen()))).toFixed(2));
  };
  const iv = setInterval(tick, 1000);
  draw();
  const off = subscribe(() => { const P = current(); if(!!P !== !!el || el) draw(); });
  return () => { off(); clearInterval(iv); if(el) el.remove(); app.classList.remove('has-mini'); };
}
