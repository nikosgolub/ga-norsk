// Dialog hub (design-review/2026-12-01-hub/SPEC.md §1, EXAM-SPEC §0–1 — owner 1.12 option Б): cover, exam status line (no «k из 3», no bar, no per-dialog
// time), three practice tasks without a done state, two optional ones. Any task opens in any order; the one after the task used last is outlined with «Дальше».
import { DIALOGS } from '../data/dialogs.js?v=15270de48e';
import { cover } from '../data/covers.js?v=15270de48e';
import { register, go, back } from '../core/router.js?v=15270de48e';
import { L } from '../core/i18n.js?v=15270de48e';
import { recTask, dlgState, TASKS, examOf, examLeft } from '../core/path.js?v=15270de48e';
import { replN } from './exam.js?v=15270de48e';
import * as cards from '../features/cards.js?v=15270de48e';
import { buzz } from '../core/tg.js?v=15270de48e';
import { nbTitle, ruTitle, numTitle, dnSpan } from './path.js?v=15270de48e';
import { icon } from '../core/icons.js?v=15270de48e';

const IC = {
  listen: icon('headphones'),
  follow: icon('eye'),
  speak: icon('mic'),
  words: icon('gallery-vertical-end'),
  exam: icon('award'),
  chips: icon('puzzle')
};
const BACK = icon('chevron-left');
const CHK = '<span class="hb-chk">' + icon('check', 16) + '</span>';
const CHEV = '<span class="hb-chev" aria-hidden="true">' + icon('chevron-right', 20) + '</span>';
export const TASK_LABEL = { listen: ['Слушать', 'Listen'], follow: ['Следить', 'Follow'], speak: ['Говорить', 'Speak'] };
const HINT = { listen: ['Пока губы не\u00a0вторят', 'Until your lips echo it'], follow: ['Читай под\u00a0голос', 'Read along to the voice'], speak: ['Говори сам, вслух', 'Speak yourself, aloud.'] };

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
    // HUB-NEXT SPEC 10.12: a passed dialog offers the next one as a regular recommended row (cover in the icon slot), not a floating pill
    (passed && nx ? '<p class="hub-sec">' + L('Дальше', 'Next') + '</p><button class="hb-task rec" id="hnext"><span class="hb-ic hb-cv"><img src="' + cover(nx.id) + '" alt="" width="44" height="44"></span>' +
      '<span class="hb-tx"><b>' + numTitle(i + 1) + '</b><small>' + ruTitle(nx) + '</small></span><span class="hub-pill">' + L('Дальше', 'Next') + '</span></button>' : '') +
    '<p class="hub-sec">' + L('Дополнительно', 'Extra') + '</p>' +
    row('words', L('Слова диалога', 'Dialogue words'), fresh ? L(newWords(fresh) + ' в\u00a0карточки', fresh + (fresh === 1 ? ' new word' : ' new words') + ' for the cards') : L('Все слова отмечены как знакомые', 'All words are marked as known'), CHEV) +
    row('chips', L('Собери реплику', 'Build a line'), L('Предложения из новых слов', 'Sentences from the new words'), CHEV) +
    '</div>';
  app.querySelector('#bk').onclick = back;
  const hn = app.querySelector('#hnext'); if(hn) hn.onclick = () => { buzz('tap'); go('hub', { i: i + 1 }, { replace: true }); };
  app.querySelectorAll('.hb-task[data-task]').forEach(b => { b.onclick = () => {
    const x = b.dataset.task; buzz('tap');
    if(x === 'words') return go('cdlg', { i });
    if(x === 'chips') return go('chips', { i });
    if(x === 'exam') return go('exam', { i });
    go('dialog', { i, task: x, autoplay: true });
  }; });
  return null;
});
