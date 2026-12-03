import { state } from './store.js?v=d3527a34f8';
// RU — основной, EN — вторая локаль (остальные языки позже). L('русский','english').
export const L = (ru, en) => (state.lang === 'en' ? en : ru);
export const tx = (o, k) => (state.lang === 'en' && o[k + 'En']) || o[k + 'Ru'] || o[k];
export const fmtDur = sec => {            // «1 ч 12 мин» (м:сс — только в плеере)
  const m = Math.floor(sec / 60), h = Math.floor(m / 60);
  return h ? h + (m % 60 ? L('\u00a0ч\u00a0', '\u00a0h\u00a0') + (m % 60) + L('\u00a0мин', '\u00a0min') : L('\u00a0ч', '\u00a0h')) : m + L('\u00a0мин', '\u00a0min');   // never split «5 ч 12 / мин»
};

export const fmtLive = sec => (sec < 60 ? Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0') : fmtDur(sec));   // «0:42» до первой минуты
export const cardsDueN = n => { const k = n % 10, h = n % 100; return n + ' ' + L((h >= 11 && h <= 14 ? 'карточек' : k === 1 ? 'карточка' : k >= 2 && k <= 4 ? 'карточки' : 'карточек') + ' на\u00a0повтор', (n === 1 ? 'card' : 'cards') + ' due'); };   // stage C1: Cards tab badge label
export const wordsN = n => { const k = n % 10, h = n % 100; return n + ' ' + L(h >= 11 && h <= 14 ? 'слов' : k === 1 ? 'слово' : k >= 2 && k <= 4 ? 'слова' : 'слов', n === 1 ? 'word' : 'words'); };
