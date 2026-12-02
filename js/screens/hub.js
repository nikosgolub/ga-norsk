// Dialog hub (design-review/2026-12-01-hub/SPEC.md §1, EXAM-SPEC §0–1 — owner 1.12 option Б): cover, exam status line (no «k из 3», no bar, no per-dialog
// time), three practice tasks without a done state, two optional ones. Any task opens in any order; the one after the task used last is outlined with «Дальше».
import { DIALOGS } from '../data/dialogs.js?v=f1f1044eb8';
import { cover } from '../data/covers.js?v=f1f1044eb8';
import { register, go, back } from '../core/router.js?v=f1f1044eb8';
import { L } from '../core/i18n.js?v=f1f1044eb8';
import { recTask, dlgState, TASKS, examOf, examLeft } from '../core/path.js?v=f1f1044eb8';
import { replN } from './exam.js?v=f1f1044eb8';
import * as cards from '../features/cards.js?v=f1f1044eb8';
import { buzz } from '../core/tg.js?v=f1f1044eb8';
import { nbTitle, ruTitle, numTitle, dnum, dnSpan } from './path.js?v=f1f1044eb8';

const SV = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const IC = {
  listen: '<svg ' + SV + '><path d="M6 14v-2a6 6 0 0 1 12 0v2"/><rect x="4" y="13" width="4" height="6" rx="1.5"/><rect x="16" y="13" width="4" height="6" rx="1.5"/></svg>',
  follow: '<svg ' + SV + '><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  speak: '<svg ' + SV + '><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  words: '<svg ' + SV + '><rect x="4" y="8" width="13.5" height="11.5" rx="2.5"/><path d="M7.5 5h11A2.5 2.5 0 0 1 21 7.5V16"/></svg>',
  exam: '<svg ' + SV + '><circle cx="12" cy="9" r="6"/><path d="M8.5 13.9 7 22l5-3 5 3-1.5-8.1"/></svg>',
  chips: '<svg ' + SV + '><rect x="3" y="6" width="8" height="5" rx="2"/><rect x="13" y="6" width="8" height="5" rx="2"/><rect x="7" y="14" width="10" height="5" rx="2"/></svg>',
};
const BACK = '<svg width="24" height="24" ' + SV + '><path d="m15 18-6-6 6-6"/></svg>';
const CHK = '<span class="hb-chk"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
const CHEV = '<span class="hb-chev" aria-hidden="true"><svg width="20" height="20" ' + SV + '><path d="m9 6 6 6-6 6"/></svg></span>';
export const TASK_LABEL = { listen: ['Слушать', 'Listen'], follow: ['Следить', 'Follow'], speak: ['Говорить', 'Speak'] };
const HINT = { listen: ['Пока губы сами не начнут повторять', 'Until your lips repeat it by themselves'], follow: ['Читай текст, слыша каждое слово', 'Read the text, hearing every word'], speak: ['Говори вслух сам. Нажми строку, чтобы услышать, как звучит', 'Speak aloud on your own. Tap a line to hear how it sounds'] };

const newWords = n => { const k = n % 10, h = n % 100; return n + (h >= 11 && h <= 14 ? ' новых слов' : k === 1 ? ' новое слово' : k >= 2 && k <= 4 ? ' новых слова' : ' новых слов'); };

register('hub', (app, { i }) => {
  const d = DIALOGS[i], passed = dlgState(d.id).stage === 'done', left = examLeft(d.id), ex = examOf(d.id);
  // EXAM-SPEC §0: the exam takes the highlight once the person has spent time in Говорить on this dialog; otherwise the task after the last used
  const examRec = !passed && !ex.passed && (dlgState(d.id).sec.s || 0) > 0, rec = examRec || passed ? null : recTask(d.id);   // passed: «Диалог N+1 ›» is the only blue action (AD exam round 2)
  const nx = DIALOGS[i + 1];
  const fresh = cards.learning(cards.forDialog(i)).length;
  const row = (key, title, hint, status, cls = '') => '<button class="hb-task' + cls + '" data-task="' + key + '"><span class="hb-ic">' + IC[key] + '</span>' +
    '<span class="hb-tx"><b>' + title + '</b><small>' + hint + '</small></span>' + status + '</button>';
  app.innerHTML = '<div class="hub">' +
    '<div class="top hub-top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button></div>' +
    '<img class="hub-cv" src="' + cover(d.id) + '" alt="" width="640" height="400">' +
    '<p class="hub-n">' + dnSpan(i) + '</p><h1 class="hub-t" lang="nb">' + nbTitle(d) + '</h1><p class="hub-s">' + ruTitle(d) + '</p>' +
    (passed ? '<p class="hub-ex ok">' + CHK + L('Диалог пройден', 'Dialogue done') + '</p>'
      : '<p class="hub-ex">' + (left ? L('Осталось пересдать ', 'Left to retake: ') + replN(left) : L('Экзамен впереди', 'Exam ahead')) + '</p>') +
    '<p class="hub-sec">' + L('Занятия', 'Practice') + '</p>' +
    TASKS.map(x => row(x, L(...TASK_LABEL[x]), L(...HINT[x]), x === rec ? '<span class="hub-pill">' + L('Дальше', 'Next') + '</span>' : CHEV, x === rec ? ' rec' : '')).join('') +
    '<p class="hub-sec">' + L('Экзамен', 'Exam') + '</p>' +
    row('exam', L('Сдай диалог', 'Pass the dialogue'), left ? L('Осталось пересдать ', 'Left to retake: ') + replN(left) : L('Скажи его целиком по памяти', 'Say it all from memory'),
      passed ? CHK : examRec ? '<span class="hub-pill">' + (left ? L('Дальше', 'Next') : L('Начать', 'Start')) + '</span>' : CHEV, examRec ? ' rec' : '') +
    (passed && nx ? '<button class="hub-next" id="hnext">' + L('Диалог ', 'Dialogue ') + dnum(i + 1) + '\u00a0›</button>' : '') +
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
    if(x === 'exam') return go('exam', { i });
    go('dialog', { i, task: x, autoplay: true });
  }; });
  return null;
});
