// Path as a vertical thread (direction C): done = collapsed line with a check, current = ring node + expanded card, next = thumb + title.
import { DIALOGS } from '../data/dialogs.js?v=780281cfb2';
import { cover } from '../data/covers.js?v=780281cfb2';
import { L, fmtDur } from '../core/i18n.js?v=780281cfb2';
import { dlgState, dlgTotal } from '../core/path.js?v=780281cfb2';
import { register, go, back } from '../core/router.js?v=780281cfb2';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const nbTitle = d => esc(d.title.replace(/\s+[-–—]\s+(\d+)$/, ' · $1'));
export const ruTitle = d => esc(d.sub.split(' · ')[0].replace(/^(.*?)(\s+[-–—]\s+(\d+))$/, (m, t, _x, n) => t + (/[?!]$/.test(t) ? ' · часть ' : ', часть ') + n));
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';
export const STAGE_LABEL = { listen: ['Слушать', 'Listen'], follow: ['Следить', 'Follow'], speak: ['Говорить', 'Speak'], exam: ['Экзамен', 'Exam'], done: ['Пройден', 'Done'] };

export const doneItem = i => { const d = DIALOGS[i], tot = dlgTotal(d.id);
  return '<button class="ti done" data-i="' + i + '"><span class="nd ok" aria-label="' + L('Пройден', 'Done') + '">' + CHECK + '</span><span class="tl"><b lang="nb">' + nbTitle(d) + '</b>' + (tot ? '<i> · ' + fmtDur(tot) + '</i>' : '') + '</span></button>'; };
export const nextItem = (i, current = false) => { const d = DIALOGS[i];
  return '<button class="ti nx' + (current ? ' is-cur' : '') + '" data-i="' + i + '"><span class="nd ' + (current ? 'ring' : 'hol') + '"></span><img src="' + cover(d.id) + '" alt="" width="56" height="56" loading="lazy"><span class="tx"><b lang="nb">' + nbTitle(d) + '</b><small>' + ruTitle(d) + '</small></span></button>'; };
export const bindThread = app => app.querySelectorAll('.ti[data-i]').forEach(b => { b.onclick = () => go('dialog', { i: +b.dataset.i }); });

register('path', app => {
  const cur = DIALOGS.findIndex(d => dlgState(d.id).stage !== 'done');
  app.innerHTML = '<h1 class="h1 pg-t">' + L('Весь путь', 'Full path') + '</h1>' +
    '<div class="thread">' + DIALOGS.map((_, i) => dlgState(DIALOGS[i].id).stage === 'done' ? doneItem(i) : nextItem(i, i === cur)).join('') + '</div>';
  bindThread(app);
});
