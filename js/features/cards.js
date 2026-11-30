// «Мои карточки» (R9): слова всех диалогов добавляются сами и лежат в папке своего диалога (первое вхождение).
// Сгенерированные слова виртуальные (js/data/dialog-words.js); в state.cards.list хранятся только изменённые: {n, s: уровень 0–5, d: день повтора, known?, hid?}
// и собственные слова человека (с r/ctx). Повторение — только слова начатых диалогов.
import { state, update } from '../core/store.js?v=c1f9da6b74';
import { base } from './lookup.js?v=c1f9da6b74';
import { DIALOG_WORDS } from '../data/dialog-words.js?v=c1f9da6b74';
import { DIALOGS } from '../data/dialogs.js?v=c1f9da6b74';
import { dlgState, dlgTotal } from '../core/path.js?v=c1f9da6b74';

export const SRS_INT = [1, 3, 7, 14, 30];
export const dnum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
export const list = () => state.cards.list;
const key = n => base(String(n)).toLowerCase();

let GEN = null;
const gen = () => GEN || (GEN = [].concat(...DIALOG_WORDS.map((ws, di) => ws.map(w => ({ n: w[0], r: w[1], en: w[2], ctx: DIALOGS[di].lines[w[3]].no, dlg: di, key: key(w[0]) })))));
const GEN_KEYS = () => { if(!GEN_KEYS.s) GEN_KEYS.s = new Set(gen().map(g => g.key)); return GEN_KEYS.s; };

// All visible words: generated (merged with saved progress) + the person's own words (dlg = -1).
export function words(){
  const by = new Map(); list().forEach(x => by.set(key(x.n), x));
  const out = [];
  gen().forEach(g => { const o = by.get(g.key); if(o && o.hid) return; out.push(o ? Object.assign({}, g, { s: o.s || 0, d: o.d, known: !!o.known }) : Object.assign({ s: 0 }, g)); });
  const gk = GEN_KEYS();
  list().forEach(x => { if(!gk.has(key(x.n)) && !x.hid) out.push(Object.assign({ dlg: -1, key: key(x.n), s: 0 }, x)); });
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

export const isIn = n => { const k = key(n); return GEN_KEYS().has(k) || list().some(x => key(x.n) === k && !x.hid); };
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
const cleanCtx = s => String(s || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,24}:\s*/, '');
export function add(n, r, ctx){                     // own word (not found in the dialogs, e.g. AI translation)
  n = String(n).replace(/[<>&"]/g, '').trim().slice(0, 60); r = String(r).replace(/[<>&"]/g, '').trim().slice(0, 60);
  if(!n || !r || isIn(n)) return false;
  update(s => { s.cards.list.unshift(Object.assign({ n, r, s: 0, d: dnum() }, ctx ? { ctx: cleanCtx(ctx).slice(0, 160) } : {})); });
  return true;
}
export function removeByName(n){ update(s => { const k = key(n); const i = s.cards.list.findIndex(w => key(w.n) === k); if(i >= 0) s.cards.list.splice(i, 1); }); }
export const nextDue = () => { const t = dnum(), ds = list().map(w => w.d).filter(d => d !== undefined && d > t); return ds.length ? Math.min(...ds) - t : 0; };
