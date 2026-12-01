// Dialog hub (design-review/2026-12-01-hub/SPEC.md §1): cover, progress «k из 3», three mandatory tasks (the person closes each one with
// «Готово» on the task screen), two optional ones. Any task opens in any order; the recommended next one is outlined with «Дальше».
import { DIALOGS } from '../data/dialogs.js?v=084bd26ce7';
import { cover } from '../data/covers.js?v=084bd26ce7';
import { register, go, back } from '../core/router.js?v=084bd26ce7';
import { L, fmtDur } from '../core/i18n.js?v=084bd26ce7';
import { tasksOf, tasksDone, nextTask, dlgTotal, TASKS } from '../core/path.js?v=084bd26ce7';
import * as P from '../core/player.js?v=084bd26ce7';
import * as cards from '../features/cards.js?v=084bd26ce7';
import { buzz } from '../core/tg.js?v=084bd26ce7';
import { nbTitle, ruTitle } from './path.js?v=084bd26ce7';

const SV = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const IC = {
  listen: '<svg ' + SV + '><path d="M6 14v-2a6 6 0 0 1 12 0v2"/><rect x="4" y="13" width="4" height="6" rx="1.5"/><rect x="16" y="13" width="4" height="6" rx="1.5"/></svg>',
  follow: '<svg ' + SV + '><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  speak: '<svg ' + SV + '><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  words: '<svg ' + SV + '><rect x="4" y="8" width="13.5" height="11.5" rx="2.5"/><path d="M7.5 5h11A2.5 2.5 0 0 1 21 7.5V16"/></svg>',
  chips: '<svg ' + SV + '><rect x="3" y="6" width="8" height="5" rx="2"/><rect x="13" y="6" width="8" height="5" rx="2"/><rect x="7" y="14" width="10" height="5" rx="2"/></svg>',
};
const BACK = '<svg width="24" height="24" ' + SV + '><path d="m15 18-6-6 6-6"/></svg>';
const CHK = '<span class="hb-chk"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
const CHEV = '<span class="hb-chev" aria-hidden="true"><svg width="20" height="20" ' + SV + '><path d="m9 6 6 6-6 6"/></svg></span>';
// «Готово» on a task screen sets this; the hub animates that task's check and bar segment once (AD hub step 1, edit 3)
let justClosed = null;
export const markClosed = (i, task) => { justClosed = { i, task }; };
export const TASK_LABEL = { listen: ['Слушать', 'Listen'], follow: ['Следить', 'Follow'], speak: ['Говорить', 'Speak'] };
const HINT = { listen: ['Пока губы не повторяют сами', 'Until your lips repeat it by themselves'], follow: ['Читай текст, слыша каждое слово', 'Read the text, hearing every word'], speak: ['Повторяй вслух за диктором', 'Repeat aloud after the speaker'] };

const newWords = n => { const k = n % 10, h = n % 100; return n + (h >= 11 && h <= 14 ? ' новых слов' : k === 1 ? ' новое слово' : k >= 2 && k <= 4 ? ' новых слова' : ' новых слов'); };

register('hub', (app, { i }) => {
  const d = DIALOGS[i], t = tasksOf(d.id), k = tasksDone(d.id), rec = k < 3 ? nextTask(d.id) : null;
  const jc = justClosed && justClosed.i === i ? justClosed.task : null; justClosed = null;
  const nx = DIALOGS[i + 1];
  const live = P.current() && P.current().i === i ? P.pending() : 0;
  const fresh = cards.learning(cards.forDialog(i)).length;
  const row = (key, title, hint, status, cls = '') => '<button class="hb-task' + cls + '" data-task="' + key + '"><span class="hb-ic">' + IC[key] + '</span>' +
    '<span class="hb-tx"><b>' + title + '</b><small>' + hint + '</small></span>' + status + '</button>';
  app.innerHTML = '<div class="hub">' +
    '<div class="top hub-top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button></div>' +
    '<img class="hub-cv" src="' + cover(d.id) + '" alt="" width="640" height="400">' +
    '<h1 class="hub-t" lang="nb">' + nbTitle(d) + '</h1><p class="hub-s">' + L('Диалог ', 'Dialogue ') + (i + 1) + ' · ' + ruTitle(d) + '</p>' +
    '<div class="hub-prog"><span>' + (k === 3 ? '<b>' + L('Диалог пройден', 'Dialogue done') + '</b>' : '<b>' + k + L(' из 3', ' of 3') + '</b>' + L(' обязательных заданий', ' required tasks')) + '</span><span>' + (dlgTotal(d.id) + live >= 60 ? fmtDur(dlgTotal(d.id) + live) : '') + '</span></div>' +
    '<div class="hub-bar" role="img" aria-label="' + k + L(' из 3', ' of 3') + '">' + TASKS.map(x => '<i' + (t[x] ? ' class="f' + (x === jc ? ' pop' : '') + '"' : '') + '></i>').join('') + '</div>' +
    '<p class="hub-sec">' + L('Обязательные', 'Required') + '</p>' +
    TASKS.map(x => row(x, L(...TASK_LABEL[x]), L(...HINT[x]), t[x] ? (x === jc ? CHK.replace('hb-chk', 'hb-chk pop') : CHK) : x === rec ? '<span class="hub-pill">' + L('Дальше', 'Next') + '</span>' : CHEV, x === rec ? ' rec' : '')).join('') +
    (k === 3 && nx ? '<button class="hub-next" id="hnext">' + L('Диалог ', 'Dialogue ') + (i + 2) + '\u00a0›</button>' : '') +
    '<p class="hub-sec">' + L('Дополнительно', 'Extra') + '</p>' +
    row('words', L('Слова диалога', 'Dialogue words'), fresh ? L(newWords(fresh) + ' в\u00a0карточки', fresh + (fresh === 1 ? ' new word' : ' new words') + ' for the cards') : L('Все слова отмечены как знакомые', 'All words are marked as known'), CHEV) +
    row('chips', L('Собери реплику', 'Build a line'), L('Предложения из новых слов', 'Sentences from the new words'), CHEV) +
    '</div>';
  app.querySelector('#bk').onclick = back;
  const hn = app.querySelector('#hnext'); if(hn) hn.onclick = () => { buzz('tap'); go('hub', { i: i + 1 }, { replace: true }); };
  app.querySelectorAll('.hb-task').forEach(b => { b.onclick = () => {
    const x = b.dataset.task; buzz('tap');
    if(x === 'words') return go('cdlg', { i });
    if(x === 'chips') return go('chips', { i });
    go('dialog', { i, task: x, autoplay: true });
  }; });
  return null;
});
