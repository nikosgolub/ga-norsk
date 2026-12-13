// Polyglot screens (owner-only, temporary). AD SPEC design-review/2026-12-13-polyglot/SPEC.md, mechanics = Product (plans/2026-12-13-polyglot.md).
// Removal: delete js/poly/, the import in main.js, polyCard() in home.js, polyStatsHTML() in stats.js, the #abv long-press, state.poly/state.pg.
import { register, back, go } from '../core/router.js?v=86500d8477';
import { state, update } from '../core/store.js?v=86500d8477';
import { L } from '../core/i18n.js?v=86500d8477';
import { buzz } from '../core/tg.js?v=86500d8477';
import { icon } from '../core/icons.js?v=86500d8477';
import { toast } from '../features/toast.js?v=86500d8477';
import { LESSONS, shuffle, doneOf, partN, partDone, lessonPct, lessonsComplete, nextPart, curLesson, markDone, setLast, addSec, secSince,
  partShort, coverOf, makePool, isCorrect, closest, v2Hint, normalize, playPhrase, stopPhrase } from './engine.js?v=86500d8477';
import { dstr } from '../core/path.js?v=86500d8477';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BACK = icon('chevron-left'), SPK = icon('volume-2'), CK = icon('check', 14);
const PK = '<i class="pk" aria-hidden="true"></i>';
const lt = l => L(LESSONS[l].t, LESSONS[l].te || LESSONS[l].t), ls = l => L(LESSONS[l].s, LESSONS[l].se || LESSONS[l].s);
const pt = (l, p) => L(LESSONS[l].parts[p].t, LESSONS[l].parts[p].te || LESSONS[l].parts[p].t);
const phr = n => n + ' ' + L((n % 100 >= 11 && n % 100 <= 14) ? 'фраз' : n % 10 === 1 ? 'фразы' : n % 10 >= 2 && n % 10 <= 4 ? 'фраз' : 'фраз', n === 1 ? 'phrase' : 'phrases');
const top = right => '<div class="top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button>' + (right || '') + '</div>';

// ── gate: long-press 1.5 s on the Home version line toggles state.poly (SPEC §0) ──
export function setPoly(on){ update(s => { s.poly = !!on; }); buzz('win'); toast(on ? L('Полиглот включён', 'Polyglot on') : L('Полиглот выключен', 'Polyglot off'), { ms: 2000 }); }
export function bindPolyGate(btn, rerender){
  let t = 0, fired = false;
  const clear = () => clearTimeout(t);
  btn.addEventListener('pointerdown', () => { fired = false; clear(); t = setTimeout(() => { fired = true; setPoly(!state.poly); rerender(); }, 1500); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => btn.addEventListener(e, clear));
  btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('click', e => { if(fired){ fired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

// ── Home card (SPEC §1) ──
export function polyCard(){
  if(!state.poly) return '';
  const l = curLesson(), p = Math.max(0, nextPart(l));
  return '<div class="pl-card"><div class="pl-row"><img src="' + coverOf(l) + '" alt="" width="64" height="48"><div class="pl-tx"><p class="lab">' + PK + L('Полиглот', 'Polyglot') + '</p>' +
    '<b>' + L('Урок ', 'Lesson ') + (l + 1) + ' · ' + esc(lt(l)) + '</b><small>' + L('Часть ', 'Part ') + (p + 1) + ' · ' + partDone(l, p) + L(' из ', ' of ') + phr(partN(l, p)) + '</small></div></div>' +
    '<button class="btn" id="pl-go">' + L('Собирать', 'Build') + '</button><button class="link pl-all" id="pl-all">' + L('Все уроки', 'All lessons') + '</button></div>';
}
export function bindPolyCard(app){
  const g = app.querySelector('#pl-go'); if(!g) return;
  g.onclick = () => { const l = curLesson(); go('poly-ex', { l, p: Math.max(0, nextPart(l)) }); };
  app.querySelector('#pl-all').onclick = () => go('poly');
}
// ── Stats row (SPEC §10): minutes, outside the ring and the streak ──
export function polyStatsHTML(per, dur){
  if(!state.poly) return '';
  const from = per === 'day' ? dstr() : per === 'week' ? dstr(-6) : per === 'month' ? dstr(-29) : dstr(-364);
  if(!secSince(from)) return '';   // AD build1: hidden while the period has no Polyglot time
  return '<div class="srows pl-st"><div class="srow"><span>' + PK + L('Полиглот', 'Polyglot') + '</span><b>' + dur(secSince(from)) + '</b></div></div>';
}

// ── lesson list (SPEC §2) ──
register('poly', app => {
  const cur = curLesson();
  app.innerHTML = '<div class="pl">' + top('<span class="t">' + L('Полиглот', 'Polyglot') + '</span><b class="rv-n">' + lessonsComplete() + L(' из ', ' of ') + LESSONS.length + '</b>') +
    '<div class="pl-list">' + LESSONS.map((x, l) => { const pc = lessonPct(l), full = pc >= 100;
      return '<button class="row pl-li' + (l === cur && !full ? ' cur' : '') + '" data-l="' + l + '"><img src="' + coverOf(l) + '" alt="" width="64" height="48" loading="lazy"><span class="tx"><b>' + (l + 1) + ' · ' + esc(lt(l)) + '</b><small lang="nb">' + esc(ls(l)) + '</small>' +
        (l === cur && pc > 0 && !full ? '<span class="pl-bar"><i style="width:' + pc + '%"></i></span>' : '') + '</span>' +
        (full ? '<span class="pl-ck" aria-label="' + L('пройден', 'done') + '">' + CK + '</span>' : '<span class="pl-pc">' + pc + '%</span>') + '</button>'; }).join('') + '</div></div>';
  app.querySelector('#bk').onclick = back;
  app.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => go('poly-lesson', { l: +b.dataset.l }); });
  const c = app.querySelector('.pl-li.cur'); if(c && c.offsetTop > innerHeight * .6) scrollTo(0, c.offsetTop - 140);
});

// ── lesson page (SPEC §3) ──
register('poly-lesson', (app, { l }) => {
  const parts = LESSONS[l].parts, np = nextPart(l);
  const dot = p => { const d = partDone(l, p), n = partN(l, p);
    return d >= n ? '<span class="pl-dot done">' + CK + '</span>' : d ? '<span class="pl-dot now" style="--a:' + Math.round(d / n * 360) + 'deg"></span>' : '<span class="pl-dot"></span>'; };
  app.innerHTML = '<div class="pl">' + top() + '<div class="pl-hero"><img src="' + coverOf(l) + '" alt="" width="640" height="360"></div>' +
    '<p class="lab pl-lab">' + PK + L('Урок ', 'Lesson ') + (l + 1) + '</p><h1 class="h1">' + esc(lt(l)) + '</h1><p class="pl-sub" lang="nb">' + esc(ls(l)) + '</p>' +
    '<div class="pl-parts">' + parts.map((x, p) => '<button class="pl-pt" data-p="' + p + '">' + dot(p) + '<span class="tx"><b>' + esc(pt(l, p)) + '</b><small>' + partDone(l, p) + L(' из ', ' of ') + partN(l, p) + '</small></span></button>').join('') + '</div>' +
    '<button class="btn pl-cta" id="pl-cta">' + (np >= 0 ? L('Собирать · часть ', 'Build · part ') + (np + 1) : L('Повторить урок', 'Repeat the lesson')) + '</button></div>';
  app.querySelector('#bk').onclick = back;
  app.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => go('poly-ex', { l, p: +b.dataset.p }); });
  app.querySelector('#pl-cta').onclick = () => go('poly-ex', { l, p: Math.max(0, np) });
});

// ── exercise (SPEC §4–6, §9) ──
let sayN = 0;   // «Скажи вслух» shows on the first 3 answers per app session
register('poly-ex', (app, { l, p }) => {
  const qs = LESSONS[l].parts[p].q, N = qs.length;
  setLast(l, p);
  const ds = doneOf(l, p), repeat = ds.size >= N;
  let queue = shuffle(qs.map((x, i) => i).filter(i => repeat || !ds.has(i)));
  let pos = 0, errs = 0, k = -1, cur = null, placed = [], res = null, fresh = -1, say = false, playing = false;
  let lastAct = Date.now();
  const tick = () => { const now = Date.now(); addSec(Math.min(60, Math.round((now - lastAct) / 1000))); lastAct = now; };   // active time, idle capped at 1 min
  const solvedN = () => repeat ? pos : doneOf(l, p).size;

  function setup(){ k = queue[pos]; cur = makePool(qs[k], l); placed = []; res = null; say = false; }
  const plateHTML = () => {
    if(!placed.length) return '<i></i><i></i>';
    const tw = res ? closest(placed.map(x => x.w), qs[k].no) : null;
    return placed.map((c, n) => '<button class="chip on-plate' + (res ? (res === 'ok' || normalize(c.w) === tw[n] ? ' ok' : ' bad') : '') + (n === fresh ? ' new' : '') + '" data-rm="' + n + '" lang="nb">' + esc(c.w) + '</button>').join('');
  };
  const bigHTML = () => { const q = qs[k]; let n = -1; return '<p class="pl-big" lang="nb">' + q.no.split(/(\s+)/).map(t => /^\s+$/.test(t) || !t ? esc(t) : (++n, cur.marked.has(n) ? '<u>' + esc(t.replace(/[?!,.]+$/, '')) + '</u>' + esc((t.match(/[?!,.]+$/) || [''])[0]) : esc(t))).join('') + '</p>'; };
  function refresh(){
    const plate = app.querySelector('.ch-plate'); if(!plate) return draw();
    plate.classList.toggle('empty', !placed.length); plate.innerHTML = plateHTML();
    app.querySelectorAll('[data-add]').forEach(b => { const u = placed.some(x => x.id === b.dataset.add); b.classList.toggle('used', u); b.disabled = u; });
    const ck = app.querySelector('#check'); if(ck) ck.disabled = placed.length !== cur.target.length;
    bindPlate();
  }
  function bindPlate(){ app.querySelectorAll('[data-rm]').forEach(b => { b.onclick = () => { if(res) return; placed.splice(+b.dataset.rm, 1); refresh(); }; }); }
  function draw(){
    if(pos >= queue.length){
      const nx = p + 1 < LESSONS[l].parts.length ? p + 1 : -1;
      app.innerHTML = '<div class="chips">' + top('<span class="t">' + esc(partShort(pt(l, p))) + '</span>') +
        '<div class="ch-done"><h1 class="h1">' + L('Часть пройдена', 'Part done') + '</h1><p class="mut">' + N + L(' из ', ' of ') + phr(N) + L(' · ошибок: ', ' · mistakes: ') + errs + '</p></div>' +
        '<div class="ch-cta pl-end"><button class="btn" id="nx">' + (nx >= 0 ? L('Следующая часть', 'Next part') : L('К урокам', 'To lessons')) + '</button><button class="link" id="tol">' + L('К уроку', 'To the lesson') + '</button></div></div>';
      app.querySelector('#bk').onclick = back;
      app.querySelector('#nx').onclick = () => nx >= 0 ? go('poly-ex', { l, p: nx }, { replace: true }) : go('poly', {}, { replace: true });
      app.querySelector('#tol').onclick = () => go('poly-lesson', { l }, { replace: true });
      return;
    }
    const q = qs[k], tw = cur.target, full = placed.length === tw.length;
    const head = top('<span class="t">' + esc(partShort(pt(l, p))) + '</span><b class="rv-n">' + Math.min(N, solvedN() + (res === 'ok' && !repeat ? 0 : 1)) + L(' из ', ' of ') + N + '</b>') +
      '<div class="rv-bar"><i style="width:' + Math.round(solvedN() / N * 100) + '%"></i></div>';
    const prompt = res ? '<div class="ch-prompt"><p class="ch-spk">' + esc(L(q.ru, q.en || q.ru)) + '</p><button class="hb ch-snd' + (playing ? ' on' : '') + '" id="snd" aria-label="' + L('Послушать', 'Listen') + '">' + SPK + '</button></div>'
      : '<div class="ch-prompt"><p class="ch-q">' + esc(L(q.ru, q.en || q.ru)) + '</p></div>';
    const v2 = res === 'bad' ? v2Hint(placed.map(x => x.w)) : '';
    const msg = res ? bigHTML() + (res === 'bad' ? '<p class="ch-msg pl-ret">' + (v2 ? L('После «' + v2 + '» глагол стоит вторым, подлежащее — после него. ', 'After «' + v2 + '» the verb comes second, then the subject. ') : '') + L('Эта фраза вернётся в конце части.', 'This phrase comes back at the end of the part.') + '</p>' : '') +
        (say ? '<p class="ch-msg pl-say">' + L('Скажи вслух, как в записи', 'Say it aloud, like the recording') + '</p>' : '')
      : (state.pgTip || 0) < 3 ? '<p class="tip">' + L('Собери фразу по-норвежски. Среди слов есть лишние формы.', 'Build the phrase in Norwegian. Some word forms are extra.') + '</p>' : '';
    const pool = res ? '' : '<div class="ch-pool">' + cur.pool.map(c => { const u = placed.some(x => x.id === c.id); return '<button class="chip' + (u ? ' used' : '') + '" data-add="' + c.id + '" lang="nb"' + (u ? ' disabled' : '') + '>' + esc(c.w) + '</button>'; }).join('') + '</div>';
    const btn = '<div class="pl-dock">' + (res ? '<button class="btn" id="next">' + L('Дальше', 'Next') + '</button>' : '<button class="btn" id="check"' + (full ? '' : ' disabled') + '>' + L('Проверить', 'Check') + '</button>') + '</div>';
    app.innerHTML = '<div class="chips pl-ex' + (res ? ' ans' : '') + '">' + head + prompt + '<div class="ch-plate' + (placed.length ? '' : ' empty') + '">' + plateHTML() + '</div>' + msg + pool + btn + '</div>';
    bind();
  }
  function voice(){
    playing = true; const b = app.querySelector('#snd'); if(b) b.classList.add('on');
    playPhrase(qs[k].no, () => { playing = false; const s = app.querySelector('#snd'); if(s) s.classList.remove('on');
      if(res && !say && sayN < 3){ sayN++; say = true; const m = app.querySelector('.pl-big'); if(m){ const last = app.querySelector('.ch-msg:not(.pl-say)') || m; last.insertAdjacentHTML('afterend', '<p class="ch-msg pl-say">' + L('Скажи вслух, как в записи', 'Say it aloud, like the recording') + '</p>'); } } });
  }
  function bind(){
    const q = s => app.querySelector(s);
    q('#bk').onclick = back;
    const sn = q('#snd'); if(sn) sn.onclick = () => voice();
    app.querySelectorAll('[data-add]').forEach(b => { b.onclick = () => { if(res) return; const c = cur.pool.find(x => x.id === b.dataset.add); if(c && !placed.some(x => x.id === c.id)){ placed.push(c); fresh = placed.length - 1; refresh(); fresh = -1; } }; });
    bindPlate();
    const ck = q('#check'); if(ck) ck.onclick = () => {
      if(placed.length !== cur.target.length) return;
      tick();
      if(isCorrect(placed.map(x => x.w), qs[k].no)){ markDone(l, p, k); buzz('win'); res = 'ok'; }
      else { errs++; queue.push(k); buzz('err'); res = 'bad'; }
      if((state.pgTip || 0) < 3) update(s => { s.pgTip = (s.pgTip || 0) + 1; });
      draw(); voice();
    };
    const nx = q('#next'); if(nx) nx.onclick = () => { stopPhrase(); playing = false; pos++; if(pos < queue.length) setup(); draw(); };
  }
  if(queue.length) setup();
  draw();
  return () => { stopPhrase(); tick(); };
});
