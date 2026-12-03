// Модель пути: этап диалога, секунды по этапам. Этапы переключает человек, не таймер.
import { state, update } from './store.js?v=bc559e4e3d';
import { ensureBlocks } from './blocks.js?v=bc559e4e3d';
import { DIALOGS } from '../data/dialogs.js?v=bc559e4e3d';

export const STAGES = ['listen', 'follow', 'speak', 'exam', 'done'];
export const DAY_GOAL_SEC = 3 * 3600;
export const dstr = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

export const dlgState = id => state.path[id] || { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} };
export const daySec = (d = dstr()) => { const r = state.days[d]; return r ? (r.l || 0) + (r.f || 0) + (r.s || 0) : 0; };

// Текущий диалог: первый, не доведённый до «done»; дальше по пути, если человек уже занимался более поздним диалогом (EXAM-SPEC §0:
// без экзамена диалог не закрывается, а Home ведёт туда, где человек занимался последним). Иначе последний.
export function currentIndex(){
  const i = DIALOGS.findIndex(d => dlgState(d.id).stage !== 'done');
  if(i < 0) return DIALOGS.length - 1;
  let r = -1, at = 0; DIALOGS.forEach((d, k) => { const a = dlgState(d.id).at || 0; if(a > at){ at = a; r = k; } });
  return r > i && dlgState(DIALOGS[r].id).stage !== 'done' ? r : i;
}
// Добавить секунды активного времени (кольцо считает только Play: слушать/следить/говорить).
export function addTime(id, kind, sec){
  if(!(sec > 0)) return;
  update(s => {
    const p = s.path[id] || (s.path[id] = { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} });
    p.sec[kind] = (p.sec[kind] || 0) + sec;
    const day = s.days[dstr()] || (s.days[dstr()] = { l: 0, f: 0, s: 0 });
    day[kind] = (day[kind] || 0) + sec;
    { const b = ensureBlocks(s); if(b.done < 6) b.cur += sec; }   // study block progress (same active seconds); nothing after the day goal
    // statistics data (STATS.md): seconds per hour (last 14 days), seconds per dialog (today), old days folded into months
    const dk = dstr(), h = new Date().getHours();
    const hrs = s.hours || (s.hours = {}); (hrs[dk] || (hrs[dk] = {}))[h] = (hrs[dk][h] || 0) + sec;
    const td = s.today && s.today.d === dk ? s.today : (s.today = { d: dk, dlg: {} });
    td.dlg[id] = (td.dlg[id] || 0) + sec;
    compact(s);
  });
}
// Keep the last 90 days in full; older days are folded into months[YYYY-MM] = [l, f, s, activeDays] (cloud limit 4 KB per key, 8 keys).
const KEEP_DAYS = 90, KEEP_HOURS = 14;
export function compact(s){
  const keys = Object.keys(s.days).sort();
  if(keys.length > KEEP_DAYS){
    const m = s.months || (s.months = {});
    keys.slice(0, keys.length - KEEP_DAYS).forEach(k => {
      const r = s.days[k], a = m[k.slice(0, 7)] || (m[k.slice(0, 7)] = [0, 0, 0, 0]);
      a[0] += r.l || 0; a[1] += r.f || 0; a[2] += r.s || 0; if((r.l || 0) + (r.f || 0) + (r.s || 0) > 0) a[3]++;
      delete s.days[k];
    });
  }
  if(s.hours){ const hk = Object.keys(s.hours).sort(); while(hk.length > KEEP_HOURS) delete s.hours[hk.shift()]; }
}

// Самооценка: отметка «слышу эту реплику целиком» (по номеру реплики).
export function toggleHeard(id, k){
  update(s => {
    const p = s.path[id] || (s.path[id] = { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} });
    const i = p.heard.indexOf(k);
    if(i >= 0) p.heard.splice(i, 1); else p.heard.push(k);
  });
}

// Серия: дни подряд, в каждом из которых активного времени ≥ STREAK_MIN_SEC. Сегодняшний день ещё может «догнать» — серия не рвётся до конца дня.
export const STREAK_MIN_SEC = 10 * 60;
// EASY-START SPEC §1 (owner 3.12): the first 14 days (day 1 = state.startedAt) a day counts from 10 min; «минимум 1,5 ч» is not shown.
export const EASY_DAYS = 14;
export const startDay = () => { const s = state.startedAt; if(!s) return 1; const [y, m, d] = s.split('-').map(Number), t = new Date(); return Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(y, m - 1, d)) / 864e5) + 1; };
export const easyStart = () => startDay() <= EASY_DAYS;
export function streak(){
  let n = 0, off = 0;
  if(daySec(dstr(0)) < STREAK_MIN_SEC) off = -1;          // сегодня пока мало — считаем от вчера
  for(;; off--){ if(daySec(dstr(off)) >= STREAK_MIN_SEC) n++; else break; }
  return n;
}

// stage = последний выбранный режим (решение по ревью 28.11; «Следить» — режим, а не заперт). done/speak/exam не трогаем.
export function setStage(id, stage){
  update(s => {
    const p = s.path[id] || (s.path[id] = { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} });
    const MODES = ['listen', 'follow', 'speak'];   // the three dialog modes (three-modes SPEC 1.12); «done» is set by «Диалог освоен»
    if(MODES.includes(p.stage) || stage === 'done' || MODES.includes(stage)) p.stage = stage;
  });
}
// Dialog hub (design-review/2026-12-01-hub/SPEC.md): three mandatory tasks per dialog, closed by the person with «Готово».
// path[id].tasks = {listen, follow, speak}; all three → stage 'done' (the next dialog opens). A done task stays done.
export const TASKS = ['listen', 'follow', 'speak'];
export const tasksOf = id => Object.assign({ listen: false, follow: false, speak: false }, dlgState(id).tasks || tasksFromStage(dlgState(id).stage));
export const tasksDone = id => { const t = tasksOf(id); return TASKS.filter(k => t[k]).length; };
export const nextTask = id => { const t = tasksOf(id); return TASKS.find(k => !t[k]) || 'listen'; };   // (old hub, kept for the cloud merge only)
// EXAM-SPEC §0 (owner 1.12, option Б): tasks have no done state. The hub recommends the task after the one used last
// (Слушать → Следить → Говорить → Слушать); first visit = Слушать. path[id].last = last task opened, path[id].at = when.
export const lastTask = id => dlgState(id).last || null;
export const recTask = id => { const l = lastTask(id); return l ? TASKS[(TASKS.indexOf(l) + 1) % 3] : 'listen'; };
export function setLast(id, task){
  update(s => { const p = s.path[id] || (s.path[id] = { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} }); p.last = task; p.at = Date.now(); });
}
export function tasksFromStage(stage){                      // one-time migration of the old stage (store.migrate)
  const i = ['listen', 'follow', 'speak', 'exam', 'done'].indexOf(stage);
  return { listen: i >= 1, follow: i >= 2, speak: i >= 3 };
}
// returns true when this closed the dialog (3/3)
export function setTask(id, task){
  let closed = false;
  update(s => {
    const p = s.path[id] || (s.path[id] = { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} });
    p.tasks = Object.assign({ listen: false, follow: false, speak: false }, p.tasks || tasksFromStage(p.stage));
    p.tasks[task] = true;
    if(TASKS.every(k => p.tasks[k]) && p.stage !== 'done'){ p.stage = 'done'; closed = true; }
  });
  return closed;
}
export const dlgTotal = id => { const s = dlgState(id).sec; return s.l + s.f + s.s; };

// Exam «Сдай диалог» (EXAM-SPEC): path[id].exam = { passed, lines: { idx: true }, miss: { idx: [token idx] }, n: line count }.
// Passed lines are kept between attempts; all lines passed → exam passed + stage 'done' (the dialog is «пройден», the next one opens).
export const examOf = id => Object.assign({ passed: false, lines: {}, miss: {} }, dlgState(id).exam || {});
export const examLeft = id => { const e = examOf(id); return e.passed || !e.n ? 0 : e.n - Object.keys(e.lines).length; };   // 0 before the first take
// res: { idx: { pass, miss } } for the lines checked now; returns true when this passed the whole exam
export function saveExam(id, n, res){
  let won = false;
  update(s => {
    const p = s.path[id] || (s.path[id] = { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} });
    const e = p.exam || (p.exam = { passed: false, lines: {}, miss: {} });
    e.n = n; e.lines = e.lines || {}; e.miss = e.miss || {};
    for(const k in res){ if(res[k].pass){ e.lines[k] = true; delete e.miss[k]; } else if(!e.lines[k]) e.miss[k] = res[k].miss; }
    if(!e.passed && Object.keys(e.lines).length >= n){ e.passed = true; e.miss = {}; won = true; }
    if(e.passed) p.stage = 'done';
  });
  return won;
}
