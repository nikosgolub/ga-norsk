// Statistics (AD STATS.md, 30.11): Сегодня / Неделя / Месяц / Год. Active play seconds only (same seconds as the day ring).
import { register } from '../core/router.js?v=fbe32c0acb';
import { state } from '../core/store.js?v=fbe32c0acb';
import { L } from '../core/i18n.js?v=fbe32c0acb';
import { dstr, streak, DAY_GOAL_SEC } from '../core/path.js?v=fbe32c0acb';
import { DIALOGS } from '../data/dialogs.js?v=fbe32c0acb';
import { nbTitle, numTitle } from './path.js?v=fbe32c0acb';
import { rerender } from '../core/router.js?v=fbe32c0acb';
import { enable, disable, setTime, remindAvailable, DEFAULT_T } from '../features/remind.js?v=fbe32c0acb';
import { buzz } from '../core/tg.js?v=fbe32c0acb';

let per = 'week';                     // kept for the session; the footer tab opens «Неделя» by default
const PERIODS = [['day', 'Сегодня', 'Today'], ['week', 'Неделя', 'Week'], ['month', 'Месяц', 'Month'], ['year', 'Год', 'Year']];
const WD = L => [L('вс', 'Su'), L('пн', 'Mo'), L('вт', 'Tu'), L('ср', 'We'), L('чт', 'Th'), L('пт', 'Fr'), L('сб', 'Sa')];
const MON = [['января', 'Jan'], ['февраля', 'Feb'], ['марта', 'Mar'], ['апреля', 'Apr'], ['мая', 'May'], ['июня', 'Jun'], ['июля', 'Jul'], ['августа', 'Aug'], ['сентября', 'Sep'], ['октября', 'Oct'], ['ноября', 'Nov'], ['декабря', 'Dec']];
const MON_I = ['Я', 'Ф', 'М', 'А', 'М', 'И', 'И', 'А', 'С', 'О', 'Н', 'Д'], MON_E = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const rec = k => state.days[k];
const sum = r => r ? (r.l || 0) + (r.f || 0) + (r.s || 0) : 0;
const sumDays = (from, n) => { let t = 0; for(let i = 0; i < n; i++) t += sum(rec(dstr(from - i))); return t; };
const dur = sec => {
  const m = Math.round(sec / 60), h = Math.floor(m / 60), mm = m % 60;
  if(!m) return L('0 мин', '0 min');
  return h ? h + L(' ч', ' h') + (mm ? ' ' + mm + L(' мин', ' min') : '') : mm + L(' мин', ' min');
};
const dateOf = off => { const d = new Date(); d.setDate(d.getDate() + off); return d; };
const mkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
// month total = folded part (months[]) + days still stored for that month
function monthData(key){
  const f = (state.months || {})[key] || [0, 0, 0, 0], r = { l: f[0], f: f[1], s: f[2], act: f[3] };
  for(const k in state.days) if(k.slice(0, 7) === key){ const d = state.days[k]; r.l += d.l || 0; r.f += d.f || 0; r.s += d.s || 0; if(sum(d) > 0) r.act++; }
  return r;
}
const modes = rs => rs.reduce((a, r) => { a.l += r.l || 0; a.f += r.f || 0; a.s += r.s || 0; return a; }, { l: 0, f: 0, s: 0 });

function build(p){
  const goal = DAY_GOAL_SEC, wd = WD(L);
  if(p === 'day'){
    const hrs = (state.hours || {})[dstr()] || {}, nowH = new Date().getHours();
    const bars = []; for(let h = 5; h <= 22; h++) bars.push({ v: hrs[h] || 0, cur: h === nowH, lab: [6, 12, 18].includes(h) ? String(h) : '' });
    const total = sum(rec(dstr())), prev = sum(rec(dstr(-1)));
    const td = state.today && state.today.d === dstr() ? state.today.dlg : {};
    return {
      label: L('Прослушано сегодня', 'Listened today'), total, bars, goalLine: false, hourly: true,
      cmp: prev ? L('Вчера было ', 'Yesterday: ') + dur(prev) : L('Вчера занятий не было', 'No sessions yesterday'),
      rows: [[L('Дней подряд', 'Day streak'), String(streak())], [L('До цели дня', 'To the day goal'), total >= goal ? L('цель достигнута', 'goal reached') : dur(goal - total)]],
      below: { title: L('По диалогам', 'By dialogue'), list: Object.keys(td).sort((a, b) => td[b] - td[a]).map(id => { const d = DIALOGS.find(x => x.id === id); return d ? [numTitle(DIALOGS.indexOf(d)), dur(td[id])] : null; }).filter(Boolean) }
    };
  }
  if(p === 'week' || p === 'month'){
    const n = p === 'week' ? 7 : 30, bars = [], days = [];
    for(let i = n - 1; i >= 0; i--){
      const d = dateOf(-i), k = dstr(-i), v = sum(rec(k)); days.push({ k, v, d, r: rec(k) });
      const idx = n - 1 - i;
      bars.push({ v, cur: i === 0, lab: p === 'week' ? wd[d.getDay()] : ([0, 7, 14, 21, 29].includes(idx) ? String(d.getDate()) : '') });
    }
    const total = days.reduce((a, x) => a + x.v, 0), prev = sumDays(-n, n), act = days.filter(x => x.v > 0).length;
    const best = days.reduce((a, x) => x.v > a.v ? x : a, days[0]);
    const diff = total - prev;
    const cmp = prev ? (diff >= 0 ? L('На ', 'Up ') + dur(diff) + L(' больше, чем ', ' vs the ') + (p === 'week' ? L('неделей раньше', 'week before') : L('месяцем раньше', 'month before')) : L('На ', 'Down ') + dur(-diff) + L(' меньше, чем ', ' vs the ') + (p === 'week' ? L('неделей раньше', 'week before') : L('месяцем раньше', 'month before'))) : (p === 'week' ? L('Последние 7 дней', 'Last 7 days') : L('Последние 30 дней', 'Last 30 days'));
    const rows = p === 'week'
      ? [[L('В среднем в день', 'Daily average'), dur(total / 7)], [L('Лучший день', 'Best day'), best.v ? dur(best.v) + ' · ' + wd[best.d.getDay()] : '—'], [L('Дней подряд', 'Day streak'), String(streak())]]
      : [[L('Дней с занятиями', 'Days with study'), act + L(' из 30', ' of 30')], [L('В среднем в день', 'Daily average'), dur(total / 30)], [L('Лучший день', 'Best day'), best.v ? dur(best.v) + ' · ' + best.d.getDate() : '—']];
    return { label: p === 'week' ? L('Прослушано за неделю', 'Listened this week') : L('Прослушано за месяц', 'Listened this month'), total, bars, goalLine: true, cmp, rows, modes: modes(days.map(x => x.r || {})), wide: p === 'month' };
  }
  const bars = [], ms = [];
  for(let i = 11; i >= 0; i--){
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const m = monthData(mkey(d)), v = m.l + m.f + m.s; ms.push({ v, m, d });
    bars.push({ v, cur: i === 0, lab: (L(MON_I, MON_E))[d.getMonth()] });
  }
  const total = ms.reduce((a, x) => a + x.v, 0), act = ms.filter(x => x.v > 0).length, best = ms.reduce((a, x) => x.v > a.v ? x : a, ms[0]);
  return { label: L('Прослушано за год', 'Listened this year'), total, bars, goalLine: false, cmp: L('Последние 12 месяцев', 'Last 12 months'), wide: true,
    rows: [[L('Месяцев с занятиями', 'Months with study'), String(act)], [L('В среднем в месяц', 'Monthly average'), dur(total / 12)], [L('Лучший месяц', 'Best month'), best.v ? dur(best.v) + ' · ' + MON[best.d.getMonth()][L(0, 1)] : '—']],
    modes: modes(ms.map(x => ({ l: x.m.l, f: x.m.f, s: x.m.s }))) };
}

// CHART-GOAL.md (A): with a goal line the plot gets a 44 px label zone above the line; bars scale against the line (3 h = full plot
// below it), over-goal bars may rise into the zone but never above it. PLOT = height below the line, ZONE = label zone.
const PLOT = 180, ZONE = 44;
function chart(c){
  const goal = DAY_GOAL_SEC;
  const max = Math.max(1, ...c.bars.map(b => b.v), c.hourly ? 1800 : 0);
  const pct = v => c.goalLine ? Math.min(v / goal * PLOT, PLOT + ZONE) / (PLOT + ZONE) * 100 : v / max * 100;
  return '<div class="schart' + (c.wide ? ' wide' : '') + (c.hourly ? ' hourly' : '') + (c.goalLine ? ' goal' : '') + '" role="img" aria-label="' + c.label + ' ' + dur(c.total) + '"><div class="sbars">' +
    (c.goalLine ? '<div class="sgoal" style="bottom:' + (PLOT / (PLOT + ZONE) * 100).toFixed(3) + '%"><span>' + L('цель 3 ч', 'goal 3 h') + '</span></div>' : '') +
    c.bars.map(b => '<div class="sbar' + (b.cur ? ' cur' : '') + (b.v ? '' : ' z') + '"><i style="' + (b.v ? 'height:max(4px,' + pct(b.v).toFixed(2) + '%)' : '') + '"></i></div>').join('') +
    '</div><div class="slabs">' + c.bars.map(b => '<span>' + b.lab + '</span>').join('') + '</div></div>';
}

// EASY-START §3: morning reminder setting (bot message), only inside Telegram
const rm = () => state.remind || {};
const remindHTML = () => !remindAvailable() ? '' :
  '<h2 class="sh2">' + L('Напоминание', 'Reminder') + '</h2>' +
  '<div class="srow"><span>' + L('Напоминать о занятиях', 'Practice reminder') + '</span><button class="sw" id="rm-sw" role="switch" aria-checked="' + !!rm().on + '" aria-label="' + L('Напоминать о занятиях', 'Practice reminder') + '"><i></i></button></div>' +
  (rm().on ? '<div class="srow"><span>' + L('Время', 'Time') + '</span><input class="rm-t" id="rm-t" type="time" value="' + (rm().t || DEFAULT_T) + '" aria-label="' + L('Время напоминания', 'Reminder time') + '"></div>' : '');
function bindRemind(app){
  const sw = app.querySelector('#rm-sw'); if(!sw) return;
  sw.onclick = async () => { buzz('select'); const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); sw.disabled = true;
    if(on) await enable(); else await disable(); sw.disabled = false; rerender(); };   // declined write access → enable() leaves it off, the switch flips back
  const t = app.querySelector('#rm-t'); if(t) t.onchange = () => { if(/^\d\d:\d\d$/.test(t.value)) setTime(t.value); };
}
register('stats', app => {
  const c = build(per);
  const rows = c.rows.map(r => '<div class="srow"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('');
  let below = '';
  if(c.below){
    below = '<h2 class="sh2">' + c.below.title + '</h2>' + (c.below.list.length ? c.below.list.map(r => '<div class="srow"><span class="nbt">' + r[0] + '</span><b>' + r[1] + '</b></div>').join('') : '<p class="mut">' + L('Сегодня ещё ничего не слушали', 'Nothing yet today') + '</p>');
  } else if(c.modes){
    const mx = Math.max(1, c.modes.l, c.modes.f, c.modes.s);
    const line = (name, v, col) => '<div class="smode"><div class="smt"><span>' + name + '</span><b>' + dur(v) + '</b></div><div class="smbar"><i style="width:' + (v / mx * 100) + '%;background:var(' + col + ')"></i></div></div>';
    below = '<h2 class="sh2">' + L('По режимам', 'By mode') + '</h2>' + line(L('Слушать', 'Listen'), c.modes.l, '--ring-phrases') + line(L('Следить', 'Follow'), c.modes.f, '--ring-words') + line(L('Говорить', 'Speak'), c.modes.s, '--ring-audio');
  }
  app.innerHTML = '<h1 class="h1 pg-t">' + L('Статистика', 'Statistics') + '</h1>' +
    '<div class="sseg" role="tablist">' + PERIODS.map(p => '<button role="tab" data-p="' + p[0] + '" aria-selected="' + (per === p[0]) + '">' + L(p[1], p[2]) + '</button>').join('') + '</div>' +
    '<p class="slab">' + c.label + '</p><p class="stot">' + dur(c.total) + '</p><p class="scmp">' + c.cmp + '</p>' + chart(c) + '<div class="srows">' + rows + '</div>' + below + remindHTML();
  app.querySelectorAll('.sseg [data-p]').forEach(b => { b.onclick = () => { per = b.dataset.p; rerender(); }; });
  bindRemind(app);
  return null;
});
