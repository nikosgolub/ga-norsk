// Persistent shell: header strip (wordmark, streak chip, theme) and footer strip (tabs). Plain full-width strips (AD HEADER-FOOTER.md, 30.11).
// Header on root screens; footer on root screens and Review. Hidden on Listen/Follow/Chips/Onboarding (focus modes).
import { L, wordsN, cardsDueN } from './i18n.js?v=5a61a6201c';
import { daySec, streak, STREAK_MIN_SEC } from './path.js?v=5a61a6201c';
import { GA_LOGO } from './logo.js?v=5a61a6201c';
import { toggleTheme } from './theme.js?v=5a61a6201c';
import { goRoot, rerender } from './router.js?v=5a61a6201c';
import { buzz } from './tg.js?v=5a61a6201c';
import { openSheet, closeSheet } from '../features/wordcard.js?v=5a61a6201c';
import * as cards from '../features/cards.js?v=5a61a6201c';
import { icon } from './icons.js?v=5a61a6201c';

export const STATS_READY = true;
const HEADER = new Set(['home', 'path', 'cards', 'stats']);
const FOOTER = new Set(['home', 'path', 'cards', 'stats', 'review', 'cdlg']);
// One icon set (FOOTER-C.md): viewBox 24, stroke currentColor 2, round caps/joins
const ICON = {
  home: icon('house'),
  path: icon('route'),
  cards: icon('gallery-vertical-end'),
  stats: icon('chart-column')
};
const TABS = () => [['home', L('Главная', 'Home')], ['path', L('Путь', 'Path')], ['cards', L('Карточки', 'Cards')]].concat(STATS_READY ? [['stats', L('Статистика', 'Stats')]] : []);
const dayWord = n => { const k = n % 10, h = n % 100; return L(h >= 11 && h <= 14 ? 'дней' : k === 1 ? 'день' : k >= 2 && k <= 4 ? 'дня' : 'дней', n === 1 ? 'day' : 'days'); };
let hdr = null, ftr = null, curName = '';

function chip(){
  const n = streak();
  if(!n) return '';
  const today = daySec() >= STREAK_MIN_SEC;
  return '<button class="streak' + (today ? ' today' : '') + '" id="skpill" aria-label="' + L('Серия: ', 'Streak: ') + n + ' ' + dayWord(n) + (today ? '' : L(' — сегодня ещё нет', ' — not yet today')) + '">' +
    icon('flame', 16, '', today) + '<span class="sn"><b>' + n + '</b><span class="dw">' + nbsp + dayWord(n) + '</span></span></button>';
}
// Learned-word pill + sheet (WORD-COUNT SPEC 1.12): «334 слова», hidden at 0; tap → sheet with the breakdown and «Мои слова».
const wordWord = n => { const k = n % 10, h = n % 100; return L(h >= 11 && h <= 14 ? 'слов' : k === 1 ? 'слово' : k >= 2 && k <= 4 ? 'слова' : 'слов', n === 1 ? 'word' : 'words'); };
const nbsp = '\u00a0';
function wordPill(){
  const { n } = cards.learned();
  return n ? '<button class="streak wpill" id="wpill" aria-label="' + L('Выучено: ', 'Learned: ') + n + ' ' + wordWord(n) + '"><span class="sn"><b>' + n + '</b>' + nbsp + wordWord(n) + '</span></button>' : '';
}
function wordSheet(){
  const w = cards.learned(), wk = cards.weekDelta();
  const row = (t, v, c) => '<div class="ws-r"><span>' + t + '</span><b' + (c ? ' class="' + c + '"' : '') + '>' + v + '</b></div>';
  const sh = openSheet('<div class="ws"><p class="ws-n"><b>' + w.n + '</b>' + nbsp + wordWord(w.n) + '</p><p class="ws-s">' + L('ты уже знаешь по-норвежски', 'you already know in Norwegian') + '</p>' +
    '<div class="ws-rows">' + row(L('Из сданных диалогов', 'From passed dialogs'), w.exam) + row(L('Отмечено «Знаю»', 'Marked «Known»'), w.known) + (wk ? row(L('За эту неделю', 'This week'), '+' + wk, 'up') : '') + '</div>' +
    '<button class="btn ws-go" id="ws-go">' + L('Мои слова', 'My words') + '</button>' +
    '<p class="ws-f">' + L('Слово попадает сюда после экзамена по' + nbsp + 'диалогу или когда ты отмечаешь его «Знаю».', 'A word lands here once you pass the dialog exam or mark it «Known».') + '</p></div>');
  sh.querySelector('#ws-go').onclick = () => { closeSheet(); cards.setWantTab('known'); goRoot('cards'); };
}
// B4 (AD 3.12): the 10-minute rule left Home after day 14 — it lives here, behind the streak chip
function streakSheet(){
  const n = streak(), today = daySec() >= STREAK_MIN_SEC;
  openSheet('<div class="ws"><p class="ws-n"><b>' + n + '</b>' + nbsp + dayWord(n) + '</p><p class="ws-s">' + L('подряд с\u00a0занятиями', 'in a row with practice') + '</p>' +
    '<p class="ws-f">' + (today ? L('Сегодня уже засчитан.', 'Today already counts.') + ' ' : '') + L('День засчитывается от\u00a010\u00a0минут занятий. Цель дня\u00a0— 3\u00a0часа.', 'A day counts from 10\u00a0minutes of practice. The daily goal is 3\u00a0hours.') + '</p></div>');
}
function ensure(){
  if(hdr) return;
  hdr = document.createElement('header'); hdr.className = 'hdr';
  ftr = document.createElement('nav'); ftr.className = 'ftr'; ftr.setAttribute('aria-label', L('Разделы', 'Sections'));
  document.body.append(hdr, ftr);
}
export function mountShell(name){
  ensure();
  try{ cards.logWords(); }catch(e){}
  const sh = HEADER.has(name), sf = FOOTER.has(name), root = document.documentElement;
  hdr.hidden = !sh; ftr.hidden = !sf;
  root.classList.toggle('has-hdr', sh); root.classList.toggle('has-ftr', sf);
  if(sh){
    hdr.innerHTML = '<span class="logo" role="img" aria-label="Gå!">' + GA_LOGO + '</span><span class="sp"></span>' + wordPill() + chip() + '<button class="hb round" id="th" aria-label="' + L('Тема', 'Theme') + '">' + icon('contrast', 20) + '</button>';
    hdr.querySelector('#th').onclick = () => { toggleTheme(); rerender(); };
    const wp = hdr.querySelector('#wpill'); if(wp) wp.onclick = () => { buzz('select'); wordSheet(); };
    const sk = hdr.querySelector('#skpill'); if(sk) sk.onclick = () => { buzz('select'); streakSheet(); };
  }
  if(sf){
    const active = name === 'review' || name === 'cdlg' ? 'cards' : name, due = cards.due().length, tabs = TABS();
    const badge = '<i class="badge" aria-label="' + cardsDueN(due) + '">' + due + '</i>';
    if(ftr.children.length !== tabs.length){        // built once: later calls only move the capsule (width animation)
      ftr.innerHTML = tabs.map(([id, label]) => '<button class="tab" data-tab="' + id + '" aria-label="' + label + '"><span class="ti-ic">' + ICON[id] + '</span><span class="ti-l"><span>' + label + '</span></span></button>').join('');
      ftr.querySelectorAll('.tab').forEach(b => { b.onclick = () => { if(b.dataset.tab === curName){ scrollTo({ top: 0, behavior: 'smooth' }); } else goRoot(b.dataset.tab); }; });
    }
    curName = name;
    ftr.querySelectorAll('.tab').forEach(b => {
      const on = b.dataset.tab === active;
      if(on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      const old = b.querySelector('.badge'); if(old) old.remove();
      if(b.dataset.tab === 'cards' && due) b.insertAdjacentHTML('beforeend', badge);
      if(b.dataset.tab === 'cards'){ const lab = (tabs.find(t => t[0] === 'cards') || [])[1]; b.setAttribute('aria-label', lab + (due ? ', ' + cardsDueN(due) : '')); }   // C1: the button label overrides its content, so the count goes here
    });
  }
  return null;
}
