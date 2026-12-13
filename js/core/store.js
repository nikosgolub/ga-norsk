// Единое состояние приложения: localStorage + облако Telegram (с разбиением на куски по 4096 байт).
// Ключи ga2_*. Старые ro_* не пишем и не удаляем (откат на старое приложение безопасен).
import { TG, hasCloud } from './tg.js?v=bb2d237af6';

const KEY = 'ga2_state';
const CHUNK = 3800, MAX_CHUNKS = 40;       // Telegram allows 1024 keys per bot user; 40 × 3.8 KB is plenty even with all 662 words graded
const DEFAULT = () => ({ v: 1, name: '', lang: 'ru', theme: 'auto', rate: 1, loop: 1, path: {}, days: {}, hours: {}, months: {}, today: null, cards: { list: [], sets: [] }, imported: false, onboarded: false, knownWords: [], blocks: null, hints: {}, news: {} });

export let state = DEFAULT();
const listeners = new Set();
let saveTimer = null, sent = {}, nChunks = 0;

function migrate(s){
  const d = Object.assign(DEFAULT(), s || {});
  if(!d.cards || !Array.isArray(d.cards.list)) d.cards = { list: [], sets: [] };
  for(const id in d.path || {}){                 // dialog hub (1.12): old stage → task flags, once
    const p = d.path[id]; if(!p || p.tasks) continue;
    const i = ['listen', 'follow', 'speak', 'exam', 'done'].indexOf(p.stage);
    p.tasks = { listen: i >= 1, follow: i >= 2, speak: i >= 3 };
  }
  if(!d.startedAt){ const t = new Date(); d.startedAt = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }   // EASY-START 3.12: first open (existing users: from the update day)
  if(d.rate !== 1) d.rate = 1;   // owner 2.12: speed removed — users left on 0.75 return to normal
  d.v = 1;          // здесь — будущие миграции по номеру версии
  return d;
}
try{ state = migrate(JSON.parse(localStorage.getItem(KEY) || '{}')); }catch(e){ state = DEFAULT(); }

export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export function update(fn){ fn(state); save(); listeners.forEach(f => f(state)); }

function chunks(str){
  const b = new TextEncoder().encode(str), dec = new TextDecoder(), out = [];
  let i = 0;
  while(i < b.length){
    let end = Math.min(i + CHUNK, b.length);
    while(end > i && end < b.length && (b[end] & 0xC0) === 0x80) end--;     // не режем символ пополам
    out.push(dec.decode(b.subarray(i, end))); i = end;
  }
  return out.length ? out : [''];
}
function cloudSet(k, v){ if(sent[k] === v) return; try{ TG.CloudStorage.setItem(k, v, () => {}); sent[k] = v; }catch(e){} }
function cloudPush(){
  if(!hasCloud) return;
  const parts = chunks(JSON.stringify(state));
  if(parts.length > MAX_CHUNKS) return;                                      // не влезло — не портим облако
  parts.forEach((p, i) => cloudSet('ga2_s' + i, p));
  for(let i = parts.length; i < nChunks; i++){ try{ TG.CloudStorage.removeItem('ga2_s' + i, () => {}); }catch(e){} delete sent['ga2_s' + i]; }
  nChunks = parts.length;
  cloudSet('ga2_i', String(nChunks));
}
function save(){
  state.ts = Date.now();
  try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){}
  clearTimeout(saveTimer); saveTimer = setTimeout(cloudPush, 1200);
}
export function flush(){ clearTimeout(saveTimer); try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} cloudPush(); }
document.addEventListener('visibilitychange', () => { if(document.hidden) flush(); });
addEventListener('pagehide', flush);

// ── Cloud sync (Telegram CloudStorage) ──
// The state carries `ts` (time of the last local change). On start and whenever the app returns to the foreground the cloud copy is read
// and MERGED with the local one: the newer copy wins for settings, counters take the larger value, sets are united — so progress made on
// the phone shows up on the laptop and vice versa (the old code only restored into an EMPTY device).
const mx = (a, b) => Math.max(a || 0, b || 0);
function mergeStates(a, b){                       // a, b: whole states; returns a new state
  const [newer, older] = (a.ts || 0) >= (b.ts || 0) ? [a, b] : [b, a];
  const m = migrate(JSON.parse(JSON.stringify(newer)));
  m.ts = mx(a.ts, b.ts);
  m.onboarded = !!(a.onboarded || b.onboarded);
  m.hints = Object.assign({}, older.hints, m.hints); m.news = Object.assign({}, older.news, m.news);   // hints / «Что нового» seen on either device stay seen
  if(older.startedAt && (!m.startedAt || older.startedAt < m.startedAt)) m.startedAt = older.startedAt;   // the earliest start on any device
  if(older.hints && older.hints.wo) m.hints.wo = mx(m.hints.wo, older.hints.wo);
  for(const k in older.days || {}){ const o = older.days[k], n = m.days[k] || (m.days[k] = { l: 0, f: 0, s: 0 }); n.l = mx(n.l, o.l); n.f = mx(n.f, o.f); n.s = mx(n.s, o.s); }
  for(const k in older.hours || {}){ const o = older.hours[k], n = (m.hours || (m.hours = {}))[k] || (m.hours[k] = {}); for(const h in o) n[h] = mx(n[h], o[h]); }
  for(const k in older.months || {}){ const o = older.months[k], n = (m.months || (m.months = {}))[k] || (m.months[k] = [0, 0, 0, 0]); for(let i = 0; i < 4; i++) n[i] = mx(n[i], o[i]); }
  for(const id in older.path || {}){                  // per dialogue: the copy with more listened time wins, seconds take the max per mode
    const o = older.path[id], n = m.path[id];
    if(!n){ m.path[id] = JSON.parse(JSON.stringify(o)); continue; }
    const tot = x => (x.sec ? (x.sec.l || 0) + (x.sec.f || 0) + (x.sec.s || 0) : 0);
    const base = tot(o) > tot(n) ? JSON.parse(JSON.stringify(o)) : n;
    base.sec = { l: mx(n.sec && n.sec.l, o.sec && o.sec.l), f: mx(n.sec && n.sec.f, o.sec && o.sec.f), s: mx(n.sec && n.sec.s, o.sec && o.sec.s) };
    if(o.stage === 'done' || n.stage === 'done') base.stage = 'done';
    const ta = o.tasks || {}, tb = n.tasks || {};               // hub tasks: done on either device = done
    base.tasks = { listen: !!(ta.listen || tb.listen), follow: !!(ta.follow || tb.follow), speak: !!(ta.speak || tb.speak) };
    if(base.stage === 'done') base.tasks = { listen: true, follow: true, speak: true };
    if(o.exam || n.exam){                                         // exam: a line passed on either device stays passed
      const ea = o.exam || {}, eb = n.exam || {}, lines = Object.assign({}, ea.lines, eb.lines), miss = Object.assign({}, ea.miss, eb.miss);
      for(const k in lines) delete miss[k];
      base.exam = { passed: !!(ea.passed || eb.passed), n: ea.n || eb.n, lines, miss: ea.passed || eb.passed ? {} : miss };
    }
    m.path[id] = base;
  }
  if(older.pg){                                       // Polyglot (temporary): solved phrases united, minutes max per day
    const g = m.pg || (m.pg = { d: {}, t: {} }); g.d = g.d || {}; g.t = g.t || {};
    for(const k in older.pg.d || {}) g.d[k] = Array.from(new Set([].concat(g.d[k] || [], older.pg.d[k])));
    for(const k in older.pg.t || {}) g.t[k] = mx(g.t[k], older.pg.t[k]);
    if(!g.last) g.last = older.pg.last;
  }
  const key = w => String(w.n).toLowerCase();
  const by = new Map((m.cards.list || []).map(w => [key(w), w]));
  for(const w of (older.cards && older.cards.list) || []){
    const n = by.get(key(w));
    if(!n){ m.cards.list.push(w); continue; }
    n.s = mx(n.s, w.s); if(w.d !== undefined) n.d = n.d === undefined ? w.d : Math.max(n.d, w.d);
    if(w.known) n.known = true; if(w.hid) n.hid = true;
  }
  m.knownWords = Array.from(new Set([].concat(a.knownWords || [], b.knownWords || [])));
  const wl = m.wordsLog = Object.assign({}, a.wordsLog);   // learned-word snapshots: max per day
  for(const d in b.wordsLog || {}) wl[d] = mx(wl[d], b.wordsLog[d]);
  return m;
}
function cloudRead(){
  return new Promise(resolve => {
    TG.CloudStorage.getItem('ga2_i', (e, n) => {
      const cnt = parseInt(n, 10);
      if(e || !cnt) return resolve(null);
      const keys = Array.from({ length: cnt }, (_, i) => 'ga2_s' + i);
      TG.CloudStorage.getItems(keys, (e2, res) => {
        if(e2 || !res) return resolve(null);
        try{ resolve({ st: JSON.parse(keys.map(k => res[k] || '').join('')), cnt }); }catch(err){ resolve(null); }
      });
    });
  });
}
let syncing = null;
// Resolves true when the local state changed because of the cloud copy.
export function cloudRestore(){
  if(!hasCloud) return Promise.resolve(false);
  if(syncing) return syncing;
  syncing = cloudRead().then(c => {
    syncing = null;
    if(!c) { if(localStorage.getItem(KEY)) cloudPush(); return false; }
    const before = JSON.stringify(state);
    const had = !!localStorage.getItem(KEY);
    state = had ? mergeStates(state, migrate(c.st)) : migrate(c.st);
    nChunks = c.cnt;
    const changed = JSON.stringify(state) !== before;
    try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){}
    if(changed) cloudPush();                       // push the merged result back so the other device converges
    return changed;
  }).catch(() => { syncing = null; return false; });
  return syncing;
}
