// Home, direction C: day block (ring 72 + minutes), path as a vertical thread with the current dialog expanded.
import { DIALOGS } from '../data/dialogs.js?v=e57aedc624';
import { cover } from '../data/covers.js?v=e57aedc624';
import { L, fmtDur, fmtLive, wordsN } from '../core/i18n.js?v=e57aedc624';
import { dlgState, currentIndex, daySec, DAY_GOAL_SEC, streak, STREAK_MIN_SEC, easyStart, dlgTotal, lastTask, examOf } from '../core/path.js?v=e57aedc624';
import { TASK_LABEL } from './hub.js?v=e57aedc624';
import { ringSVG, setRing } from '../core/ring.js?v=e57aedc624';
import { GA_LOGO } from '../core/logo.js?v=e57aedc624';
import * as P from '../core/player.js?v=e57aedc624';
import { doneItem, nextItem, bindThread, nbTitle, ruTitle, numTitle, dnSpan } from './path.js?v=e57aedc624';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote, doneLabelHTML, doneNote, restHomeHTML, onBreak, openBreak } from './blocks.js?v=e57aedc624';
import { number, dayDone } from '../core/blocks.js?v=e57aedc624';
import { register, go, rerender } from '../core/router.js?v=e57aedc624';
import { toggleTheme } from '../core/theme.js?v=e57aedc624';
import { state, update } from '../core/store.js?v=e57aedc624';
import { BUILD, VERSION, PUBLISHED } from '../core/build.js?v=e57aedc624';
import { TG, inTelegram, buzz } from '../core/tg.js?v=e57aedc624';
import * as cards from '../features/cards.js?v=e57aedc624';
import { popup, popupOpen, closePopup } from '../features/popup.js?v=e57aedc624';
import { offerRemind } from '../features/remind.js?v=e57aedc624';
import { typo } from '../core/typo.js?v=e57aedc624';
import { icon } from '../core/icons.js?v=e57aedc624';

// Day indicator = ring 72, stroke 9, arc = day minutes / 3 h (RINGS.md, owner 1.12)
const ring = sec => ringSVG(72, 9, dayDone() ? 1 : Math.min(1, sec / DAY_GOAL_SEC), 'id="dring"');
// Day line (owner 30.11): goal 3 h, minimum 1.5 h; the streak still counts from 10 min.
// EASY-START 3.12: the first 14 days «день засчитан от 10 минут» → after 10 min «день засчитан · цель 3 ч»; no «минимум» at all.
const remain = sec => !dayDone() && sec < DAY_GOAL_SEC && easyStart() ? (sec < STREAK_MIN_SEC ? L('день засчитан от 10 минут', 'a day counts from 10 minutes') : L('день засчитан · цель 3 ч', 'day counted · goal 3 h'))
  : dayDone() ? L('цель дня выполнена', 'goal reached') : sec < 90 * 60 ? L('цель 3 ч, минимум 1,5 ч', 'goal 3 h, minimum 1.5 h')
  : sec >= DAY_GOAL_SEC ? L('цель дня выполнена', 'goal reached') : L('минимум есть · до цели ещё ', 'minimum done · to the goal: ') + fmtDur(DAY_GOAL_SEC - sec);
const dayWord = n => { const k = n % 10, h = n % 100; return L(h >= 11 && h <= 14 ? 'дней' : k === 1 ? 'день' : k >= 2 && k <= 4 ? 'дня' : 'дней', n === 1 ? 'day' : 'days'); };
function streakHTML(){
  const n = streak();
  if(!n) return '';
  const today = daySec() >= STREAK_MIN_SEC;
  return '<span class="streak' + (today ? ' today' : '') + '" aria-label="' + L('Серия: ', 'Streak: ') + n + ' ' + dayWord(n) + (today ? '' : L(' — сегодня ещё нет', ' — not yet today')) + '">' +
    icon('flame', 16, '', today) + '<b>' + n + '</b> ' + dayWord(n) + '</span>';
}
function noteHTML(){
  const n = state.importNote;
  if(!n || !n.dialogs) return '';
  return '<button class="import-note" id="imp">' + L('Перенесено из старого приложения: ', 'Imported from the old app: ') + fmtDur(n.sec) + L(' слушания, диалогов: ', ' of listening, dialogues: ') + n.dialogs + (n.cards ? L(', слов в карточках: ', ', cards: ') + n.cards : '') + ' ' + icon('x', 16) + '</button>';
}
function curCard(i){
  const d = DIALOGS[i], s = dlgState(d.id), tot = dlgTotal(d.id);
  const lt = lastTask(d.id), verb = tot || lt ? L('Продолжить', 'Continue') : L('Начать', 'Start');   // opens the hub (SPEC §1), no autoplay
  return '<div class="ti cur"><span class="nd ring"></span><div class="ccard"><img class="cv" src="' + cover(d.id) + '" alt="" width="309" height="193">' +
    '<div class="cbody"><p class="lab">' + dnSpan(i) + ((t => t ? ' · ' + t : '')(examOf(d.id).passed ? L('Экзамен сдан', 'Exam passed') : lt ? L(...TASK_LABEL[lt]) : '')) + '</p><h2 class="ct" lang="nb">' + nbTitle(d) + '</h2>' +
    (onBreak() ? '<p class="cap">' + L('слушать после перерыва', 'listen after the break') + '</p></div></div></div>'   // BREAK-COLLAPSE.md: no Play during a break
    : '<p class="cap">' + ruTitle(d) + '</p>' +   // no «k из 3 заданий»: tasks have no done state (EXAM-SPEC §0)
    '<button class="btn" id="go">' + verb + '</button></div></div></div>');
}
// Version + contact (VERSION-FOOTER SPEC 1.12): «Версия 2.N · 1 дек», link to the author's Telegram. Build hash only in title / a11y label.
const AUTHOR = 'https://t.me/nikolaiholub';
const MON = { ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
function aboutHTML(){
  const [y, m, d] = PUBLISHED.split('-').map(Number), yr = y !== new Date().getFullYear() ? '\u00a0' + y : '';
  const date = L(d + '\u00a0' + MON.ru[m - 1] + (m === 5 ? '' : '.') + yr, MON.en[m - 1] + '\u00a0' + d + yr);
  const v = L('Версия', 'Version') + '\u00a0' + VERSION;
  return '<div class="about"><button class="ab-l" id="how">' + L('Как это работает', 'How it works') + '</button><button class="ab-l" id="guide">' + L('Как пользоваться', 'How to use') + '</button>' +
    '<a class="ab-l" id="author" href="' + AUTHOR + '" target="_blank" rel="noopener">' + L('Связаться с автором', 'Contact the author') + '</a>' +
    '<button class="ab-v" id="abv" title="' + BUILD + '" aria-label="' + v + ', ' + date + ', ' + L('сборка', 'build') + ' ' + BUILD + '. ' + L('Что нового', 'What\'s new') + '">' + v + '\u00a0·\u00a0' + date + '</button></div>';   // AD 2.12: reopens «Что нового»; footer order how → guide → author → version (HOME-FOOT SPEC)
}
// «Что нового» (HOW-TO SPEC §2): once per key for existing users; new users get w1 marked at the end of the method intro.
// Next release = a new key + new rows (max 3). «Как пользоваться ›» under the button opens the guide (§3).
const NEWS = 'w1';
const newsRow = (ic, t, b) => '<div class="wn-r"><span class="wn-i" aria-hidden="true">' + ic + '</span><span class="wn-t"><b>' + t + '</b><small>' + b + '</small></span></div>';
function whatsNew(force){
  if(!force && !state.onboarded || (!force && state.news && state.news[NEWS]) || popupOpen() || document.querySelector('.modal') || document.documentElement.classList.contains('is-ob')) return;
  const seen = () => update(s => { (s.news || (s.news = {}))[NEWS] = true; });
  const p = popup({ k: 'wn', title: L('Что нового', 'What\'s new'),
    extra: '<div class="wn">' +
      newsRow(icon('smile-plus', 16), L('Значок к слову', 'Icon for a word'), L('Картинка-напоминалка в карточке слова: видна в тексте и в карточках.', 'A reminder picture in the word card: you see it in the text and in cards.')) +
      newsRow(icon('volume-2', 16), L('Слово голосом', 'Hear the word'), L('В карточке слова — динамик: слово или вся фраза голосом диктора.', 'The speaker in the word card plays the word or the whole phrase.')) +
      newsRow(icon('languages', 16), L('Перевод внизу', 'Translation moved'), L('Кнопка перевода теперь слева на панели плеера.', 'The translate button has moved to the left side of the player bar.')) + '</div>',
    primary: { label: L('Понятно', 'Got it'), on: () => { seen(); closePopup(); } },
    link: { label: L('Как пользоваться ›', 'How to use ›'), on: () => { seen(); closePopup(); go('guide'); } },
    onClose: () => { seen(); closePopup(); } });
  typo(p.el);
  seen();   // shown once: closing the app with it open still counts
}
register('home', app => {
  if(dayDone()){                                   // DAY-DONE-SCREEN.md: day finished → rest view; back to normal at local midnight
    app.innerHTML = restHomeHTML();
    const iv = setInterval(() => { if(!dayDone()) rerender(); }, 30000);
    return () => clearInterval(iv);
  }
  const cur = currentIndex(), sec = P.liveDaySec();
  const lastDone = DIALOGS.map((d, i) => dlgState(d.id).stage === 'done' ? i : -1).filter(i => i >= 0).pop();
  const nexts = [cur + 1, cur + 2].filter(k => k < DIALOGS.length);
  app.innerHTML =
    noteHTML() +
    '<div class="day">' + ring(sec) + '<div class="dtx"><b id="rnow" class="num">' + (dayDone() ? L('3 ч', '3 h') : fmtLive(sec)) + '</b><span id="sline">' + remain(sec) + '</span></div></div>' +
    '<div class="bblock"><p class="bl"><b id="bhl">' + (dayDone() ? doneLabelHTML() : '') + '</b><span id="bleft">' + (dayDone() ? doneNote() : onBreak() ? breakNote() : leftText(P.pending()) + L(' до перерыва', ' until the break')) + '</span></p>' + stripHTML(P.pending(), true) + '</div>' +
    '<div class="thread">' + (lastDone !== undefined ? doneItem(lastDone) : '') + curCard(cur) + nexts.map(i => nextItem(i)).join('') + '</div>' +
    aboutHTML();
  const imp = app.querySelector('#imp'); if(imp) imp.onclick = () => { update(st => { delete st.importNote; }); rerender(); };
  app.querySelector('#how').onclick = () => go('onboarding');
  app.querySelector('#guide').onclick = () => go('guide');
  app.querySelector('#abv').onclick = () => { buzz('tap'); whatsNew(true); };
  app.querySelector('#author').onclick = e => { buzz('tap'); if(inTelegram && TG.openTelegramLink){ e.preventDefault(); try{ TG.openTelegramLink(AUTHOR); }catch(x){ location.href = AUTHOR; } } };
  const gob = app.querySelector('#go');
  app.querySelector('.ccard').onclick = () => gob ? go('hub', { i: cur }) : openBreak();   // the whole card (and its button) opens the hub (AD live check 1.12)     // the button starts the sound right away
  bindThread(app);
  const live = () => {
    const s = P.liveDaySec(), f = Math.min(1, s / DAY_GOAL_SEC);
    setRing(app.querySelector('#dring'), dayDone() ? 1 : f);
    const n = app.querySelector('#rnow'); if(n) n.textContent = dayDone() ? L('3 ч', '3 h') : fmtLive(s);
    const bh = app.querySelector('#bhl'); if(bh && dayDone()){ if(!bh.querySelector('.dchk')){ bh.innerHTML = doneLabelHTML(); app.querySelector('#bleft').textContent = doneNote(); } updateStrip(app, 0); } else if(bh){ app.querySelector('#bleft').textContent = onBreak() ? breakNote() : leftText(P.pending()) + L(' до перерыва', ' until the break'); updateStrip(app, P.pending()); }
    const l = app.querySelector('#sline'); if(l) l.textContent = remain(s);
  };
  const iv = setInterval(() => { if(dayDone() && !app.querySelector('.rest')) return rerender(); live(); }, 1000);
  const wn = setTimeout(() => { whatsNew(); offerRemind(); }, 800);   // offerRemind skips itself while «Что нового» is open
  return () => { clearInterval(iv); clearTimeout(wn); };
});
