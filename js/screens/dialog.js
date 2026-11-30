// Экран диалога: режимы «Слушать» (без текста) и «Следить» (караоке). Этапы «Говорить»/«Экзамен» — позже.
// Звук — синглтон (core/player.js): уход с экрана его не останавливает.
import { DIALOGS } from '../data/dialogs.js?v=5ec9694a9f';
import { cover } from '../data/covers.js?v=5ec9694a9f';
import { register, back, go } from '../core/router.js?v=5ec9694a9f';
import { L, fmtDur, fmtLive } from '../core/i18n.js?v=5ec9694a9f';
import { state, update } from '../core/store.js?v=5ec9694a9f';
import { dlgState, DAY_GOAL_SEC, toggleHeard, setStage, dlgTotal } from '../core/path.js?v=5ec9694a9f';
import * as P from '../core/player.js?v=5ec9694a9f';
import { karaoke } from '../features/karaoke.js?v=5ec9694a9f';
import { buzz, swipes } from '../core/tg.js?v=5ec9694a9f';
import { openWordCard, closeSheet } from '../features/wordcard.js?v=5ec9694a9f';
import { toast } from '../features/toast.js?v=5ec9694a9f';
import { BUILD } from '../core/build.js?v=5ec9694a9f';
import { nbTitle, ruTitle } from './path.js?v=5ec9694a9f';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote } from './blocks.js?v=5ec9694a9f';
import { number } from '../core/blocks.js?v=5ec9694a9f';

const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const PLAY = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const PAUSE = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
const SW = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ICON = {
  back: '<svg width="24" height="24" viewBox="0 0 24 24" ' + SW + '><path d="m15 18-6-6 6-6"/></svg>',
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
register('dialog', (app, { i, autoplay }) => {
  const d = DIALOGS[i];
  let mode = dlgState(d.id).stage === 'listen' ? 'listen' : 'follow';   // stage = last chosen mode
  let counted = false, showTr = false, timing = null, offline = false, kar = null, disposed = false, nudgeHidden = false, resume = false;
  const player = P.load(i, mode);
  const audio = player.audio;
  swipes(false);

  fetch('audio/' + d.id + '.json?v=' + BUILD).then(r => r.ok ? r.json() : null).catch(() => null).then(t => {
    if(disposed) return;
    timing = t; offline = !t; if(mode === 'follow') draw();
  });

  const stripWho = t => String(t || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,20}:\s*/, '');
  const lines = () => d.lines.map(l => Object.assign({}, l, { tr: showTr ? stripWho(state.lang === 'en' ? l.en : l.ru) : '' }));
  const heardAllNow = () => dlgState(d.id).heard.length === d.lines.length;

  let animate = true;
  function draw(){
    if(kar){ kar.dispose(); kar = null; }
    const total = dlgTotal(d.id), ready = mode === 'listen' && total >= 3 * 3600 && !nudgeHidden;
    const neutral = ready || (mode === 'follow' && heardAllNow());   // one accent per screen: Play goes quiet when a transition is offered
    app.innerHTML =
      '<div class="dlg m-' + mode + (animate ? '' : ' still') + '">' +
        '<div class="dlg-bg"><img src="' + cover(d.id) + '" alt=""></div>' +
        '<div class="dlg-top"><button class="hb glass-btn" id="bk" aria-label="' + L('Назад', 'Back') + '">' + ICON.back + '</button>' +
          '<div class="seg" role="tablist"><button role="tab" data-m="listen" aria-selected="' + (mode === 'listen') + '">' + L('Слушать', 'Listen') + '</button>' +
          '<button role="tab" data-m="follow" aria-selected="' + (mode === 'follow') + '">' + L('Следить', 'Follow') + '</button></div><span class="top-slot"></span></div>' +
        (mode === 'listen' ? listenBody(total, ready) : followBody()) +
        '<div class="dock glass" id="dock">' +
          '<button class="pill-rate" id="rate" aria-label="' + L('Скорость', 'Speed') + '">' + ((state.rate || 1) === 1 ? '1×' : '0.75×') + '</button>' +
          '<div class="dmid"><div class="pl-track" id="trk"><i id="fill"></i><b id="thumb"></b></div><div class="tm-row"><span class="tm" id="cur">0:00</span><span class="tm" id="rem">−0:00</span></div></div>' +
          '<button class="play' + (neutral ? ' ghost' : '') + '" id="play" aria-label="' + L('Играть', 'Play') + '">' + (audio.paused ? PLAY : PAUSE) + '</button>' +
        '</div></div>';
    const dock = app.querySelector('#dock'); app.querySelector('.dlg').style.setProperty('--dock-h', (dock.offsetHeight + parseFloat(getComputedStyle(dock).bottom || 0)) + 'px');   // card height + gap under it
    bind();
    if(mode === 'follow'){
      kar = karaoke({ audio, host: app.querySelector('#kh'), scroller: app.querySelector('#sc'), lines: lines(), timing,
        onSeek: t => { audio.currentTime = t; },
        heard: dlgState(d.id).heard,
        onHeard: k => {
          toggleHeard(d.id, k); const n = dlgState(d.id).heard.length, all = n === d.lines.length;
          const h = app.querySelector('#hc'); if(h) h.textContent = n;
          const pb = app.querySelector('#play'); if(pb) pb.classList.toggle('ghost', all);
          const nb = app.querySelector('#mpill'); if(nb) nb.className = 'm-pill' + (all ? '' : ' quiet');
          if(all) toast(L('Все ', 'All ') + n + L(' реплик. Дальше?', ' lines. Next?'));
        },
        onWord: (w, k) => {
          if(/^\d+$/.test(w.replace(/\W/g, ''))) return;
          resume = !audio.paused; if(resume) audio.pause();                  // the word sheet pauses the audio while open
          openWordCard(w, d.lines[k].no.replace(/^[^:]{1,24}:\s*/, '').replace(/^[–-]\s*/, ''), () => { if(resume && !disposed) audio.play().catch(() => {}); resume = false; });
        } });
      swipes(false);
    }
    tick(); animate = false;
  }

  function listenBody(total, ready){
    return '<div class="listen"><img class="art" src="' + cover(d.id) + '" alt="" width="640" height="400">' +
      '<h2 class="lt" lang="nb">' + nbTitle(d) + '</h2><p class="sub">' + ruTitle(d) + '</p>' +
      '<div class="bblock"><p class="bl"><b id="lbl"></b><span id="lbn"></span></p>' + stripHTML(P.pending()) + '</div>' +
      (ready ? '<div class="nudge"><span>' + L('Слышишь все звуки?', 'Hear every sound?') + '</span><button class="pill-btn" id="toFollow">' + L('Следить', 'Follow') + '</button></div>' : '') + '</div>';
  }

  function followBody(){
    const n = dlgState(d.id).heard.length, st = dlgState(d.id), all = n === d.lines.length;
    if(!counted){ counted = true; update(s => { s.followOpens = (s.followOpens || 0) + 1; }); }
    const hint = (state.followOpens || 0) <= 3 && st.sec.f < 600 ? '<p class="tip">' + L('Нажми на слово — карточка, на строку — перемотка, на кружок — «слышу целиком».', 'Tap a word for a card, a line to seek, a circle for “heard in full”.') + '</p>' : '';
    const next = DIALOGS[i + 1];
    return '<div class="sheet"><i class="grip"></i><div class="sheet-in" id="sc">' +
      '<div class="sh-row"><p class="sh-t" lang="nb">' + nbTitle(d) + ' · <b><span id="hc">' + n + '</span> ' + L('из ', 'of ') + d.lines.length + '</b></p>' +
        '<button class="tr-pill' + (showTr ? ' on' : '') + '" id="tr" aria-pressed="' + showTr + '">' + L('Перевод', 'Translate') + '</button></div>' +
      '<p class="tip blk" id="fblk"></p>' +
      (offline ? '<p class="tip">' + L('Нет меток слов: подсветка недоступна, звук работает.', 'No word timings: highlighting unavailable, audio works.') + '</p>' : '') + hint +
      '<div id="kh"></div>' +
      (next ? '<div class="mastered"><p class="m-lab">' + L('Диалог освоен?', 'Dialogue mastered?') + '</p><button class="m-plate" id="mnext"><img src="' + cover(next.id) + '" alt="" width="56" height="56"><span class="m-tx"><small>' + L('Диалог ', 'Dialogue ') + (i + 2) + '</small><b lang="nb">' + nbTitle(next) + '</b></span><span class="m-pill' + (all ? '' : ' quiet') + '" id="mpill">' + L('Дальше', 'Next') + '</span></button></div>' : '') +
      '<button class="link-row chips-link" id="chips">' + L('Собрать реплики по словам ›', 'Build the lines from words ›') + '</button>' +
      '<div class="sheet-end"></div></div></div>';
  }

  function master(){
    setStage(d.id, 'done'); P.unload(); buzz('win');
    toast(L('Диалог ', 'Dialogue ') + (i + 1) + L(' пройден', ' done'), { action: L('Отменить', 'Undo'), onAction: () => setStage(d.id, 'follow') });
    back();
  }
  function bind(){
    const q = s => app.querySelector(s);
    q('#bk').onclick = back;
    app.querySelectorAll('.seg button').forEach(b => { b.onclick = () => {
      if(b.dataset.m === mode) return;
      mode = b.dataset.m; P.setMode(mode); setStage(d.id, mode); buzz('tap'); animate = true; draw();
    }; });
    const trb = q('#tr'); if(trb) trb.onclick = () => { showTr = !showTr; draw(); };
    q('#play').onclick = () => P.toggle();
    q('#rate').onclick = () => { update(s => { s.rate = (s.rate || 1) === 1 ? 0.75 : 1; }); audio.playbackRate = state.rate; q('#rate').textContent = state.rate === 1 ? '1×' : '0.75×'; };
    q('#trk').onclick = e => { if(!audio.duration) return; const r = q('#trk').getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; };
    const tf = q('#toFollow'); if(tf) tf.onclick = () => { mode = 'follow'; P.setMode('follow'); setStage(d.id, 'follow'); animate = true; draw(); };
    const mn = q('#mnext'); if(mn) mn.onclick = master;
    const ch = q('#chips'); if(ch) ch.onclick = () => go('chips', { i });
  }

  // live counters: day total, «on this dialogue», position — every second and on player events
  function tick(){
    const c = app.querySelector('#cur'), f = app.querySelector('#fill'), rem = app.querySelector('#rem'), th = app.querySelector('#thumb');
    if(c){ c.textContent = mmss(audio.currentTime); if(audio.duration){ const pc = Math.min(100, audio.currentTime / audio.duration * 100); f.style.width = pc + '%'; if(th) th.style.left = pc + '%'; rem.textContent = '−' + mmss(audio.duration - audio.currentTime); } }
    const lb = app.querySelector('#lbl'); if(lb){ lb.textContent = blockLabel(number()) + ' · ' + leftText(P.pending()); app.querySelector('#lbn').textContent = L('после него ', 'then ') + breakNote(); updateStrip(app, P.pending()); }
    const fb = app.querySelector('#fblk'); if(fb) fb.textContent = L('Блок ', 'Block ') + number() + ' · ' + leftText(P.pending());
  }
  const sync = () => { const p = app.querySelector('#play'); if(p){ p.innerHTML = audio.paused ? PLAY : PAUSE; p.setAttribute('aria-label', audio.paused ? L('Играть', 'Play') : L('Пауза', 'Pause')); } tick(); };
  const off = P.subscribe(sync);
  const iv = setInterval(tick, 1000);
  audio.addEventListener('error', () => toast(L('Звук не загрузился. Проверь сеть.', 'Audio failed to load. Check your connection.')), { once: true });

  draw();
  if(autoplay && audio.paused) audio.play().catch(() => {});
  return () => { disposed = true; clearInterval(iv); off(); closeSheet(); if(kar) kar.dispose(); swipes(true); };
});
