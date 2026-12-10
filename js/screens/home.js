// Home, direction C: day block (ring 72 + minutes), path as a vertical thread with the current dialog expanded.
import { DIALOGS } from '../data/dialogs.js?v=d8145ecb8b';
import { cover } from '../data/covers.js?v=d8145ecb8b';
import { L, fmtDur, fmtLive, wordsN } from '../core/i18n.js?v=d8145ecb8b';
import { dlgState, currentIndex, daySec, DAY_GOAL_SEC, streak, STREAK_MIN_SEC, easyStart, dlgTotal, lastTask, examOf } from '../core/path.js?v=d8145ecb8b';
import { TASK_LABEL } from './hub.js?v=d8145ecb8b';
import { ringSVG, setRing } from '../core/ring.js?v=d8145ecb8b';
import { GA_LOGO } from '../core/logo.js?v=d8145ecb8b';
import * as P from '../core/player.js?v=d8145ecb8b';
import { doneItem, nextItem, bindThread, nbTitle, ruTitle, numTitle, dnSpan } from './path.js?v=d8145ecb8b';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote, doneLabelHTML, doneNote, restHomeHTML, onBreak, openBreak } from './blocks.js?v=d8145ecb8b';
import { number, dayDone, fracCur } from '../core/blocks.js?v=d8145ecb8b';
import { register, go, rerender } from '../core/router.js?v=d8145ecb8b';
import { toggleTheme } from '../core/theme.js?v=d8145ecb8b';
import { state, update } from '../core/store.js?v=d8145ecb8b';
import { BUILD, VERSION, PUBLISHED } from '../core/build.js?v=d8145ecb8b';
import { TG, inTelegram, buzz } from '../core/tg.js?v=d8145ecb8b';
import * as cards from '../features/cards.js?v=d8145ecb8b';
import { popup, popupOpen, closePopup } from '../features/popup.js?v=d8145ecb8b';
import { offerRemind } from '../features/remind.js?v=d8145ecb8b';
import { typo } from '../core/typo.js?v=d8145ecb8b';
import { icon } from '../core/icons.js?v=d8145ecb8b';

// Day indicator = ring 72, stroke 9, arc = day minutes / 3 h (RINGS.md, owner 1.12)
// HOME-CRITIQUE B3 (AD 3.12): the ring is the current half-hour (fills toward the next break, then resets); the strip keeps the whole day
const ringFrac = () => dayDone() ? 1 : onBreak() ? 0 : fracCur(P.pending());
const ring = () => ringSVG(72, 9, ringFrac(), 'id="dring"');
// Day line (owner 30.11): goal 3 h, minimum 1.5 h; the streak still counts from 10 min.
// EASY-START 3.12: the first 14 days «день засчитан от 10 минут» → after 10 min «день засчитан · цель 3 ч»; no «минимум» at all.
const remain = sec => !dayDone() && sec < DAY_GOAL_SEC && easyStart() ? (sec < STREAK_MIN_SEC ? L('день засчитан от 10 минут', 'a day counts from 10 minutes') : L('день засчитан · цель 3 ч', 'day counted · goal 3 h'))
  : dayDone() || sec >= DAY_GOAL_SEC ? L('цель дня выполнена', 'goal reached') : L('цель 3 ч', 'goal 3 h');   // B4: after day 14 only «цель 3 ч», no «минимум» anywhere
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
  const lt = lastTask(d.id), verb = lt ? L('Продолжить', 'Continue') : L('Начать', 'Start');   // B1: «Продолжить» resumes the last task with sound; «Начать» (no task yet) opens the hub
  return '<div class="ti cur"><span class="nd ring"></span><div class="ccard"><img class="cv" src="' + cover(d.id) + '" alt="" width="309" height="135">' +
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
  return '<div class="about"><button class="ab-l" id="how">' + L('Про метод', 'About the method') + '</button><button class="ab-l" id="guide">' + L('Как пользоваться', 'How to use') + '</button>' +
    '<a class="ab-l" id="author" href="' + AUTHOR + '" target="_blank" rel="noopener">' + L('Связаться с автором', 'Contact the author') + '</a>' +
    '<button class="ab-v" id="abv" title="' + BUILD + '" aria-label="' + v + ', ' + date + ', ' + L('сборка', 'build') + ' ' + BUILD + '. ' + L('Что нового', 'What\'s new') + '">' + v + '\u00a0·\u00a0' + date + '<span class="ab-ch" aria-hidden="true">\u00a0›</span></button></div>';   // AD 2.12: reopens «Что нового»; footer order how → guide → author → version (HOME-FOOT SPEC)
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
      newsRow(icon('languages', 16), L('Перевод на\u00a0панели плеера', 'Translation on the player bar'), L('Кнопка перевода теперь слева на панели плеера.', 'The translate button has moved to the left side of the player bar.')) + '</div>',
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
    '<div class="day">' + ring() + '<div class="dtx"><b id="rnow" class="num">' + (dayDone() ? L('3 ч', '3 h') : fmtDur(sec)) + '</b><span id="sline">' + remain(sec) + '</span></div></div>' +
    '<div class="bblock"><p class="bl"><b id="bhl">' + (dayDone() ? doneLabelHTML() : '') + '</b><span id="bleft">' + (dayDone() ? doneNote() : onBreak() ? breakNote() : leftText(P.pending()) + L(' до перерыва', ' until the break')) + '</span></p>' + stripHTML(P.pending(), true) + '</div>' +
    '<div class="thread">' + (lastDone !== undefined ? doneItem(lastDone) : '') + curCard(cur) + nexts.map(i => nextItem(i)).join('') + '</div>' +
    aboutHTML();
  const imp = app.querySelector('#imp'); if(imp) imp.onclick = () => { update(st => { delete st.importNote; }); rerender(); };
  app.querySelector('#how').onclick = () => go('onboarding');
  app.querySelector('#guide').onclick = () => go('guide');
  app.querySelector('#abv').onclick = () => { buzz('tap'); whatsNew(true); };
  app.querySelector('#author').onclick = e => { buzz('tap'); if(inTelegram && TG.openTelegramLink){ e.preventDefault(); try{ TG.openTelegramLink(AUTHOR); }catch(x){ location.href = AUTHOR; } } };
  const gob = app.querySelector('#go');
  const resume = () => { const lt = lastTask(DIALOGS[cur].id); lt ? go('dialog', { i: cur, task: lt, autoplay: true }) : go('hub', { i: cur }); };   // B1: same path as «Продолжить» after a break
  if(gob) gob.onclick = e => { e.stopPropagation(); buzz('tap'); resume(); };
  app.querySelector('.ccard').onclick = () => gob ? go('hub', { i: cur }) : openBreak();   // cover / title / caption → the hub   // the whole card (and its button) opens the hub (AD live check 1.12)     // the button starts the sound right away
  bindThread(app);
  // AD 3.12 (stage C): a wrapped nb title takes a second line, so the cover drops to 8:3 to keep «Продолжить» above the tab bar at 375×667
  const fitCv = () => { const c = app.querySelector('.ccard'), h = c && c.querySelector('.ct'); if(!h) return; c.classList.remove('wrap'); c.classList.toggle('wrap', h.getBoundingClientRect().height > parseFloat(getComputedStyle(h).lineHeight) * 1.5); };
  fitCv(); if(document.fonts) document.fonts.ready.then(fitCv); addEventListener('resize', fitCv);
  const live = () => {
    const s = P.liveDaySec();
    setRing(app.querySelector('#dring'), ringFrac());
    const n = app.querySelector('#rnow'); if(n) n.textContent = dayDone() ? L('3 ч', '3 h') : fmtDur(s);   // B5: «0 мин» from the start; m:ss only in the player and the break timer
    const bh = app.querySelector('#bhl'); if(bh && dayDone()){ if(!bh.querySelector('.dchk')){ bh.innerHTML = doneLabelHTML(); app.querySelector('#bleft').textContent = doneNote(); } updateStrip(app, 0); } else if(bh){ app.querySelector('#bleft').textContent = onBreak() ? breakNote() : leftText(P.pending()) + L(' до перерыва', ' until the break'); updateStrip(app, P.pending()); }
    const l = app.querySelector('#sline'); if(l) l.textContent = remain(s);
  };
  const iv = setInterval(() => { if(dayDone() && !app.querySelector('.rest')) return rerender(); live(); }, 1000);
  const wn = setTimeout(() => { whatsNew(); offerRemind(); }, 800);   // offerRemind skips itself while «Что нового» is open
  return () => { clearInterval(iv); clearTimeout(wn); removeEventListener('resize', fitCv); };
});
