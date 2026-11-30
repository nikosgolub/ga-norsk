// Persistent shell: header strip (wordmark, streak chip, theme) and footer strip (tabs). Plain full-width strips (AD HEADER-FOOTER.md, 30.11).
// Header on root screens; footer on root screens and Review. Hidden on Listen/Follow/Chips/Onboarding (focus modes).
import { L, wordsN } from './i18n.js?v=e4265fc2c3';
import { daySec, streak, STREAK_MIN_SEC } from './path.js?v=e4265fc2c3';
import { GA_LOGO } from './logo.js?v=e4265fc2c3';
import { toggleTheme } from './theme.js?v=e4265fc2c3';
import { goRoot, rerender } from './router.js?v=e4265fc2c3';
import * as cards from '../features/cards.js?v=e4265fc2c3';

export const STATS_READY = false;     // flipped on in step 3 (statistics screen)
const HEADER = new Set(['home', 'path', 'cards', 'stats']);
const FOOTER = new Set(['home', 'path', 'cards', 'stats', 'review']);
const SW = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ICON = {
  home: '<svg width="24" height="24" viewBox="0 0 24 24" ' + SW + '><path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9.5 21v-6h5v6"/></svg>',
  path: '<svg width="24" height="24" viewBox="0 0 24 24" ' + SW + '><circle cx="6" cy="19" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/><circle cx="18" cy="5" r="2.5"/></svg>',
  cards: '<svg width="24" height="24" viewBox="0 0 24 24" ' + SW + '><rect x="3" y="8" width="14" height="12" rx="3"/><path d="M7 4.5h11a3 3 0 0 1 3 3V16"/></svg>',
  stats: '<svg width="24" height="24" viewBox="0 0 24 24" ' + SW + '><path d="M5 20V11M12 20V4M19 20v-6"/></svg>'
};
const TABS = () => [['home', L('Главная', 'Home')], ['path', L('Путь', 'Path')], ['cards', L('Карточки', 'Cards')]].concat(STATS_READY ? [['stats', L('Статистика', 'Stats')]] : []);
const dayWord = n => { const k = n % 10, h = n % 100; return L(h >= 11 && h <= 14 ? 'дней' : k === 1 ? 'день' : k >= 2 && k <= 4 ? 'дня' : 'дней', n === 1 ? 'day' : 'days'); };
let hdr = null, ftr = null;

function chip(){
  const n = streak();
  if(!n) return '';
  const today = daySec() >= STREAK_MIN_SEC;
  return '<span class="streak' + (today ? ' today' : '') + '" aria-label="' + L('Серия: ', 'Streak: ') + n + ' ' + dayWord(n) + (today ? '' : L(' — сегодня ещё нет', ' — not yet today')) + '">' +
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="' + (today ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg><b>' + n + '</b> ' + dayWord(n) + '</span>';
}
function ensure(){
  if(hdr) return;
  hdr = document.createElement('header'); hdr.className = 'hdr';
  ftr = document.createElement('nav'); ftr.className = 'ftr'; ftr.setAttribute('aria-label', L('Разделы', 'Sections'));
  document.body.append(hdr, ftr);
}
export function mountShell(name){
  ensure();
  const sh = HEADER.has(name), sf = FOOTER.has(name), root = document.documentElement;
  hdr.hidden = !sh; ftr.hidden = !sf;
  root.classList.toggle('has-hdr', sh); root.classList.toggle('has-ftr', sf);
  if(sh){
    hdr.innerHTML = '<span class="logo" role="img" aria-label="Gå!">' + GA_LOGO + '</span><span class="sp"></span>' + chip() + '<button class="hb round" id="th" aria-label="' + L('Тема', 'Theme') + '">◐</button>';
    hdr.querySelector('#th').onclick = () => { toggleTheme(); rerender(); };
  }
  if(sf){
    const active = name === 'review' ? 'cards' : name, due = cards.due().length;
    ftr.innerHTML = TABS().map(([id, label]) => '<button class="tab" data-tab="' + id + '"' + (id === active ? ' aria-current="page"' : '') + '><span class="ti-ic">' + ICON[id] + (id === 'cards' && due ? '<i class="badge" aria-label="' + wordsN(due) + '">' + due + '</i>' : '') + '</span><span class="ti-l">' + label + '</span></button>').join('');
    ftr.querySelectorAll('.tab').forEach(b => { b.onclick = () => { if(b.dataset.tab === name){ scrollTo({ top: 0, behavior: 'smooth' }); } else goRoot(b.dataset.tab); }; });
  }
  return null;
}
