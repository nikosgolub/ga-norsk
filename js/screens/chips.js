// «Собери реплику»: assemble a dialogue line from word chips (CHIPS.md). Words come from the line's timing data; no time is counted here.
import { DIALOGS } from '../data/dialogs.js?v=15270de48e';
import { register, back } from '../core/router.js?v=15270de48e';
import { L } from '../core/i18n.js?v=15270de48e';
import { state, update } from '../core/store.js?v=15270de48e';
import { dlgState } from '../core/path.js?v=15270de48e';
import { buzz } from '../core/tg.js?v=15270de48e';
import { BUILD } from '../core/build.js?v=15270de48e';
import { playContext, stopContext } from '../features/ctxaudio.js?v=15270de48e';
import { icon } from '../core/icons.js?v=15270de48e';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SPK = icon('volume-2');
const FUNC = ['og', 'ikke', 'det', 'er', 'jeg', 'du'];
const norm = w => String(w).toLowerCase().replace(/[^\p{L}0-9]/gu, '');
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const BACK = icon('chevron-left');

register('chips', (app, { i }) => {
  const d = DIALOGS[i];
  if(!state.chipsStart) update(s => { s.chipsStart = Date.now(); });
  const opens = (state.chipsOpens || 0) + 1; update(s => { s.chipsOpens = opens; });
  const dist = Date.now() - (state.chipsStart || Date.now()) > 14 * 864e5;     // distractors only after two weeks (Zamyatkin pace)
  let timing = null, k = 0, pool = [], placed = [], res = null, fresh = -1;       // res: null | 'ok' | 'bad'
  const doneSet = () => new Set((dlgState(d.id).chips || []));
  const lineWords = idx => (timing && timing.l[idx] && timing.l[idx].w.length ? timing.l[idx].w.map(w => w[0]) : stripWho(d.lines[idx].no).split(/\s+/));
  const stripWho = t => String(t || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,24}:\s*/, '');
  const speaker = idx => { const m = /^([^:]{1,24}):/.exec(d.lines[idx].ru || ''); return m ? m[1] : ''; };
  const nextTodo = from => { const ds = doneSet(); for(let x = from; x < d.lines.length; x++) if(!ds.has(x)) return x; for(let x = 0; x < from; x++) if(!ds.has(x)) return x; return -1; };

  function setup(){
    const words = lineWords(k);
    const have = new Set(words.map(norm));
    const extra = dist ? shuffle(FUNC.filter(w => !have.has(w))).slice(0, 2) : [];
    pool = shuffle(words.map((w, n) => ({ w, id: 'w' + n })).concat(extra.map((w, n) => ({ w, id: 'x' + n }))));
    placed = []; res = null;
  }
  const target = () => lineWords(k);
  const plateHTML = () => { const tw = target(); return placed.length ? placed.map((p, n) => {
    const cls = res ? (norm(p.w) === norm(tw[n]) ? 'ok' : 'bad') : '';
    return '<button class="chip on-plate ' + cls + (n === fresh ? ' new' : '') + '" data-rm="' + n + '" lang="nb">' + esc(p.w) + '</button>';
  }).join('') : '<i></i><i></i>'; };
  // Word taps touch only the plate, the pool chip states and the Check button — a full draw() would replay the screen's rise animation.
  function refresh(){
    const plate = app.querySelector('.ch-plate');
    if(!plate) return draw();
    plate.classList.toggle('empty', !placed.length);
    plate.innerHTML = plateHTML();
    app.querySelectorAll('[data-add]').forEach(b => { const used = placed.some(p => p.id === b.dataset.add); b.classList.toggle('used', used); b.disabled = used; });
    const ck = app.querySelector('#check'); if(ck) ck.disabled = placed.length !== target().length;
    bindPlate();
  }
  function bindPlate(){
    app.querySelectorAll('[data-rm]').forEach(b => { b.onclick = () => { if(res) return; placed.splice(+b.dataset.rm, 1); refresh(); }; });
  }
  function draw(){
    const ds = doneSet(), total = d.lines.length;
    if(k < 0){
      app.innerHTML = '<div class="chips"><div class="top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button><span class="t">' + L('Собери реплику', 'Build the line') + '</span></div>' +
        '<div class="ch-done"><h1 class="h1">' + L('Все реплики собраны', 'All lines built') + '</h1><p class="mut">' + L('Хорошая работа. Вернись к диалогу и слушай дальше.', 'Nice work. Go back to the dialogue and keep listening.') + '</p></div>' +
        '<button class="btn ch-cta" id="done">' + L('Готово', 'Done') + '</button></div>';
      app.querySelector('#bk').onclick = back; app.querySelector('#done').onclick = back; return;
    }
    const tw = target(), full = placed.length === tw.length;
    const poolHTML = res === 'ok' ? '' : pool.map(c => '<button class="chip' + (placed.some(p => p.id === c.id) ? ' used' : '') + '" data-add="' + c.id + '" lang="nb"' + (placed.some(p => p.id === c.id) || res ? ' disabled' : '') + '>' + esc(c.w) + '</button>').join('');
    const left = total - ds.size - (res === 'ok' ? 0 : 1);
    const msg = res === 'ok' ? '<p class="ch-msg">' + L('Верно. Реплика засчитана, ещё ' + Math.max(0, left) + ' впереди.', 'Correct. Line counted, ' + Math.max(0, left) + ' to go.') + '</p>'
      : res === 'bad' ? '<p class="ch-msg">' + L('Не совпало. Правильно: ', 'Not quite. Correct: ') + '<b lang="nb">' + esc(tw.join(' ')) + '</b></p>'
      : (opens <= 3 ? '<p class="tip">' + L('Нажимай слова по порядку. Нажми на слово в ответе, чтобы убрать его.', 'Tap the words in order. Tap a word in the answer to remove it.') + '</p>' : '');
    const btn = res === 'ok' ? '<button class="btn ch-cta" id="next">' + L('Дальше', 'Next') + '</button>'
      : res === 'bad' ? '<button class="btn ch-cta" id="again">' + L('Ещё раз', 'Try again') + '</button>'
      : '<button class="btn ch-cta" id="check"' + (full ? '' : ' disabled') + '>' + L('Проверить', 'Check') + '</button>';
    app.innerHTML = '<div class="chips"><div class="top"><button class="hb round" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button><span class="t">' + L('Собери реплику', 'Build the line') + '</span><b class="rv-n">' + (ds.size + (res === 'ok' ? 0 : 1)) + L(' из ', ' of ') + total + '</b></div>' +
      '<div class="rv-bar"><i style="width:' + Math.round(ds.size / total * 100) + '%"></i></div>' +
      '<div class="ch-prompt"><div><p class="ch-spk">' + esc(speaker(k)) + '</p><p class="ch-q">' + esc(stripWho(state.lang === 'en' ? d.lines[k].en : d.lines[k].ru)) + '</p></div><button class="hb ch-snd" id="snd" aria-label="' + L('Послушать', 'Listen') + '">' + SPK + '</button></div>' +
      '<div class="ch-plate' + (placed.length ? '' : ' empty') + '">' + plateHTML() + '</div>' + msg +
      '<div class="ch-pool">' + poolHTML + '</div>' + btn + '</div>';
    bind();
  }
  function bind(){
    const q = s => app.querySelector(s);
    q('#bk').onclick = back;
    q('#snd').onclick = () => playContext(d.lines[k].no);
    app.querySelectorAll('[data-add]').forEach(b => { b.onclick = () => { if(res) return; const c = pool.find(p => p.id === b.dataset.add); if(c && !placed.some(p => p.id === c.id)){ placed.push(c); fresh = placed.length - 1; buzz('tap'); refresh(); fresh = -1; } }; });
    bindPlate();
    const ck = q('#check'); if(ck) ck.onclick = () => {
      if(placed.length !== target().length) return;
      const ok = placed.every((p, n) => norm(p.w) === norm(target()[n]));
      if(ok){ update(s => { const p = s.path[d.id] || (s.path[d.id] = { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} }); p.chips = p.chips || []; if(p.chips.indexOf(k) < 0) p.chips.push(k); }); buzz('win'); res = 'ok'; }
      else { buzz('err'); res = 'bad'; }
      draw();
    };
    const nx = q('#next'); if(nx) nx.onclick = () => { k = nextTodo(k + 1); if(k >= 0) setup(); draw(); };
    const ag = q('#again'); if(ag) ag.onclick = () => { setup(); draw(); };
  }

  fetch('audio/' + d.id + '.json?v=' + BUILD).then(r => r.ok ? r.json() : null).catch(() => null).then(t => { timing = t; k = nextTodo(0); if(k >= 0) setup(); draw(); });
  return stopContext;
});
