// «Мои карточки»: список слов с интервальным повторением. Формат записи как в старом приложении: {n, r, s: уровень 0–5, d: день повтора, set?}.
import { state, update } from '../core/store.js?v=e4265fc2c3';
import { base } from './lookup.js?v=e4265fc2c3';

export const SRS_INT = [1, 3, 7, 14, 30];
export const dnum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
export const list = () => state.cards.list;
export const isIn = n => { const k = String(n).toLowerCase(), b = base(k); return list().some(w => { const x = String(w.n).toLowerCase(); return x === k || base(x) === b; }); };
export const learning = () => list().filter(w => !w.known);
export const knownCards = () => list().filter(w => w.known);
export const due = () => learning().filter(w => w.d === undefined || w.d <= dnum());   // known words never enter review
const kn = n => String(n).toLowerCase();
export const isKnownWord = n => { const k = kn(n), b = base(k); return knownCards().some(w => { const x = kn(w.n); return x === k || base(x) === b; }) || (state.knownWords || []).some(x => x === k || base(x) === b); };
export function setKnown(w, on){ update(s => { const c = s.cards.list.indexOf(w) >= 0 ? w : s.cards.list.find(x => x.n === w.n); if(!c) return; if(on) c.known = true; else delete c.known; }); }
export function addKnownWord(n){ if(isKnownWord(n)) return; update(s => { (s.knownWords = s.knownWords || []).push(kn(n)); }); }
const cleanCtx = s => String(s || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,24}:\s*/, '');
export function add(n, r, ctx){
  n = String(n).replace(/[<>&"]/g, '').trim().slice(0, 60); r = String(r).replace(/[<>&"]/g, '').trim().slice(0, 60);
  if(!n || !r || isIn(n)) return false;
  update(s => { s.cards.list.unshift(Object.assign({ n, r, s: 0, d: dnum() }, ctx ? { ctx: cleanCtx(ctx).slice(0, 160) } : {})); });
  return true;
}
export function remove(w){ update(s => { const i = s.cards.list.indexOf(w); if(i >= 0) s.cards.list.splice(i, 1); }); }
export function removeAt(i){ update(s => { s.cards.list.splice(i, 1); }); }
export function grade(i, ok){
  update(s => {
    const w = s.cards.list[i]; if(!w) return;
    if(ok){ w.s = Math.min((w.s || 0) + 1, SRS_INT.length); w.d = dnum() + SRS_INT[w.s - 1]; }
    else { w.s = 0; w.d = dnum(); }
  });
}
export function removeByName(n){ update(s => { const k = String(n).toLowerCase(); const i = s.cards.list.findIndex(w => String(w.n).toLowerCase() === k); if(i >= 0) s.cards.list.splice(i, 1); }); }
export const nextDue = () => { const t = dnum(), ds = list().map(w => w.d).filter(d => d !== undefined && d > t); return ds.length ? Math.min(...ds) - t : 0; };
