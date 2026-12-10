// Path as a vertical thread (direction C): done = collapsed line with a check, current = ring node + expanded card, next = thumb + title.
import { DIALOGS } from '../data/dialogs.js?v=819da2a277';
import { cover } from '../data/covers.js?v=819da2a277';
import { L } from '../core/i18n.js?v=819da2a277';
import { dlgState, currentIndex } from '../core/path.js?v=819da2a277';
import { register, go, back } from '../core/router.js?v=819da2a277';
import { icon } from '../core/icons.js?v=819da2a277';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const nbTitleRaw = d => d.title.replace(/\s+[-–—]\s+\d+$/, '');
export const nbTitle = d => esc(nbTitleRaw(d));   // NUMBERS SPEC 2.12: no part suffix — the part lives only in ruTitle («…, часть 1»)
export const dnum = i => String(i + 1).padStart(2, '0');   // the only place that builds the dialog ordinal 01…30
export const dnSpan = i => '<span class="dn">' + dnum(i) + '</span>';   // list rows: a separate grid cell → the number hangs, wrapped titles keep one left edge (AD numbers review)
export const numTitle = i => '<span class="dn">' + dnum(i) + '</span><span lang="nb">' + nbTitle(DIALOGS[i]) + '</span>';   // ordinal (muted, tabular) + nb title
export const ruTitle = d => esc(d.sub.split(' · ')[0].replace(/^(.*?)(\s+[-–—]\s+(\d+))$/, (m, t, _x, n) => t + (/[?!]$/.test(t) ? ' · часть ' : ', часть ') + n));
const CHECK = icon('check', 16);
export const STAGE_LABEL = { listen: ['Слушать', 'Listen'], follow: ['Следить', 'Follow'], speak: ['Говорить', 'Speak'], exam: ['Экзамен', 'Exam'], done: ['Пройден', 'Done'] };

export const doneItem = i => { const d = DIALOGS[i];   // no time on done rows (owner 1.12: hours must not read as a norm); cover like a next row (done-cover SPEC, owner 4.12)
  return '<button class="ti nx done" data-i="' + i + '"><span class="nd ok" aria-label="' + L('Пройден', 'Done') + '">' + CHECK + '</span><img src="' + cover(d.id) + '" alt="" width="56" height="56" loading="lazy"><span class="tx"><b lang="nb">' + dnSpan(i) + nbTitle(d) + '</b><small>' + ruTitle(d) + '</small></span></button>'; };
export const nextItem = (i, current = false) => { const d = DIALOGS[i];
  return '<button class="ti nx' + (current ? ' is-cur' : '') + '" data-i="' + i + '"><span class="nd ' + (current ? 'ring' : 'hol') + '"></span><img src="' + cover(d.id) + '" alt="" width="56" height="56" loading="lazy"><span class="tx"><b lang="nb">' + dnSpan(i) + nbTitle(d) + '</b><small>' + ruTitle(d) + '</small></span></button>'; };
// The rail ends at the centre of the last row's dot (was a bg-coloured mask that painted over «Как это работает», owner bug 1.12).
// Both ends are measured: the rail starts at the first dot's centre (it poked out through the ring's halo, owner bug 1.12).
const dotC = row => { const nd = row && row.querySelector(':scope > .nd'); return nd ? row.offsetTop + nd.offsetTop + nd.offsetHeight / 2 : null; };   // layout offsets: not shifted by the rows' rise animation
function railEnd(th){
  const a = dotC(th.firstElementChild), b = dotC(th.lastElementChild);
  if(a === null) th.style.removeProperty('--rail-t'); else th.style.setProperty('--rail-t', Math.round(a) + 'px');
  if(b === null) th.style.removeProperty('--rail-b'); else th.style.setProperty('--rail-b', Math.max(0, Math.round(th.clientHeight - b)) + 'px');
}
export const bindThread = app => {
  app.querySelectorAll('.ti[data-i]').forEach(b => { b.onclick = () => go('hub', { i: +b.dataset.i }); });
  app.querySelectorAll('.thread').forEach(th => { railEnd(th); if(window.ResizeObserver) new ResizeObserver(() => railEnd(th)).observe(th); });
};

register('path', app => {
  const cur = currentIndex();
  app.innerHTML = '<h1 class="h1 pg-t">' + L('Весь путь', 'Full path') + '</h1>' +
    '<div class="thread">' + DIALOGS.map((_, i) => dlgState(DIALOGS[i].id).stage === 'done' ? doneItem(i) : nextItem(i, i === cur)).join('') + '</div>';
  bindThread(app);
});
