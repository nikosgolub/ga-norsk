// «Мои карточки» (R9): слова всех диалогов добавляются сами и лежат в папке своего диалога (первое вхождение).
// Сгенерированные слова виртуальные (js/data/dialog-words.js); в state.cards.list хранятся только изменённые: {n, s: уровень 0–5, d: день повтора, known?, hid?}
// и собственные слова человека (с r/ctx). Повторение — только слова начатых диалогов.
import { state, update } from '../core/store.js?v=04afe3c701';
import { base } from './lookup.js?v=04afe3c701';
import { DIALOG_WORDS } from '../data/dialog-words.js?v=04afe3c701';
import { DIALOGS } from '../data/dialogs.js?v=04afe3c701';
import { dlgState, dlgTotal, examOf } from '../core/path.js?v=04afe3c701';

export const SRS_INT = [1, 3, 7, 14, 30];
export const dnum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
export const list = () => state.cards.list;
const key = n => base(String(n)).toLowerCase();

let GEN = null;
const gen = () => GEN || (GEN = [].concat(...DIALOG_WORDS.map((ws, di) => ws.map(w => ({ n: w[0], r: w[1], en: w[2], ctx: DIALOGS[di].lines[w[3]].no, dlg: di, key: key(w[0]) })))));
const GEN_KEYS = () => { if(!GEN_KEYS.s) GEN_KEYS.s = new Set(gen().map(g => g.key)); return GEN_KEYS.s; };

// All visible words: generated from the dialogs, merged with saved progress (own words are no longer supported, R9 owner decision).
export function words(){
  const by = new Map(); list().forEach(x => by.set(key(x.n), x));
  const out = [];
  gen().forEach(g => { const o = by.get(g.key); if(o && o.hid) return; out.push(o ? Object.assign({}, g, { s: o.s || 0, d: o.d, known: !!o.known }) : Object.assign({ s: 0 }, g)); });
  return out;
}
export const forDialog = di => words().filter(w => w.dlg === di);
export const started = di => di < 0 || (DIALOGS[di] && (dlgTotal(DIALOGS[di].id) > 0 || dlgState(DIALOGS[di].id).stage === 'done'));
const isDue = w => !w.known && (w.d === undefined || w.d <= dnum());
export const learning = ws => (ws || words()).filter(w => !w.known);
export const knownCards = ws => (ws || words()).filter(w => w.known);
// review queue: started dialogs only; di → just that dialog
export const due = di => words().filter(w => (di === undefined || w.dlg === di) && started(w.dlg) && isDue(w));
export const dialogStats = di => { const ws = forDialog(di); return { total: ws.length, due: ws.filter(w => started(w.dlg) && isDue(w)).length, known: ws.filter(w => w.known).length }; };

export const isIn = n => GEN_KEYS().has(key(n));
export const isKnownWord = n => { const k = key(n); return knownCards().some(w => w.key === k) || (state.knownWords || []).some(x => key(x) === k); };
export function addKnownWord(n){
  if(isKnownWord(n)) return;
  if(GEN_KEYS().has(key(n))){ touch({ n, key: key(n) }, x => { x.known = true; }); return; }
  update(s => { (s.knownWords = s.knownWords || []).push(String(n).toLowerCase()); });
}
function touch(w, fn){
  update(s => {
    let x = s.cards.list.find(y => key(y.n) === w.key);
    if(!x){ x = { n: w.n, s: 0 }; s.cards.list.push(x); }
    fn(x);
  });
}
export const setKnown = (w, on) => touch(w, x => { if(on) x.known = true; else delete x.known; });
export const hide = (w, on = true) => touch(w, x => { if(on) x.hid = true; else delete x.hid; });
export function grade(w, ok){
  touch(w, x => {
    if(ok){ x.s = Math.min((x.s || 0) + 1, SRS_INT.length); x.d = dnum() + SRS_INT[x.s - 1]; }
    else { x.s = 0; x.d = dnum(); }
  });
}
export const nextDue = () => { const t = dnum(), ds = list().map(w => w.d).filter(d => d !== undefined && d > t); return ds.length ? Math.min(...ds) - t : 0; };

// Learned words (WORD-COUNT SPEC 1.12, no CEFR levels): unique lemma keys from dialogs whose exam is passed (hidden cards still count)
// plus words marked «Знаю» (generated cards with known, state.knownWords). Returns { n, exam, known } — known = only via «Знаю».
export function learned(){
  const passed = new Set(DIALOGS.map((d, i) => examOf(d.id).passed || dlgState(d.id).stage === 'done' ? i : -1).filter(i => i >= 0));
  const ex = new Set(), kn = new Set();
  gen().forEach(g => { if(passed.has(g.dlg)) ex.add(g.key); });
  list().forEach(o => { if(o.known && !o.hid) kn.add(key(o.n)); });
  (state.knownWords || []).forEach(x => kn.add(key(x)));
  let only = 0; kn.forEach(k => { if(!ex.has(k)) only++; });
  return { n: ex.size + only, exam: ex.size, known: only };
}
// Daily snapshot for «За эту неделю»: state.wordsLog[dnum] = count, last 14 days; written only when the value changes.
export function logWords(){
  const n = learned().n, t = dnum(), lg = state.wordsLog || {};
  if(lg[t] === n) return;
  update(s => { const w = s.wordsLog = s.wordsLog || {}; w[t] = n; for(const d in w) if(+d < t - 13) delete w[d]; });
}
export function weekDelta(){
  const lg = state.wordsLog || {}, t = dnum(), days = Object.keys(lg).map(Number).sort((a, b) => a - b);
  if(!days.length) return 0;
  const old = days.filter(d => d <= t - 7), ref = old.length ? old[old.length - 1] : days[0];
  return Math.max(0, learned().n - lg[ref]);
}
let wantTab = null;   // «Мои слова» in the word sheet opens the Cards folders on «Знаю»
export const setWantTab = t => { wantTab = t; };
export const takeWantTab = () => { const t = wantTab; wantTab = null; return t; };
