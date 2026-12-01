// Экран диалога: режимы «Слушать» (без текста) и «Следить» (караоке). Этапы «Говорить»/«Экзамен» — позже.
// Звук — синглтон (core/player.js): уход с экрана его не останавливает.
import { DIALOGS } from '../data/dialogs.js?v=527d6b0a84';
import { cover } from '../data/covers.js?v=527d6b0a84';
import { register, back, go } from '../core/router.js?v=527d6b0a84';
import { L, fmtDur, fmtLive } from '../core/i18n.js?v=527d6b0a84';
import { state, update } from '../core/store.js?v=527d6b0a84';
import { dlgState, DAY_GOAL_SEC, toggleHeard, setStage, dlgTotal } from '../core/path.js?v=527d6b0a84';
import * as P from '../core/player.js?v=527d6b0a84';
import { karaoke } from '../features/karaoke.js?v=527d6b0a84';
import { buzz, swipes } from '../core/tg.js?v=527d6b0a84';
import { openWordCard, openSheet, closeSheet } from '../features/wordcard.js?v=527d6b0a84';
import { toast } from '../features/toast.js?v=527d6b0a84';
import { BUILD } from '../core/build.js?v=527d6b0a84';
import { nbTitle, ruTitle } from './path.js?v=527d6b0a84';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote, doneLabelHTML, doneNote } from './blocks.js?v=527d6b0a84';
import { ringSVG, setRing } from '../core/ring.js?v=527d6b0a84';
import { number, remaining, blockLen, dayDone } from '../core/blocks.js?v=527d6b0a84';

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
  let counted = false, showTr = false, timing = null, offline = false, kar = null, disposed = false, resume = false;
  const player = P.load(i, mode);
  const audio = player.audio;
  swipes(false);

  fetch('audio/' + d.id + '.json?v=' + BUILD).then(r => r.ok ? r.json() : null).catch(() => null).then(t => {
    if(disposed) return;
    timing = t; offline = !t; if(mode === 'follow') draw();
  });

  const stripWho = t => String(t || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,20}:\s*/, '');
  const focusOn = () => state.focusLines !== false;           // default ON (FOCUS.md)
  const lines = () => d.lines.map(l => Object.assign({}, l, { tr: stripWho(state.lang === 'en' ? l.en : l.ru) }));   // focus: translation only when «Перевод» is on, and then only under the current line

  let animate = true;
  function draw(){
    if(kar){ kar.dispose(); kar = null; }
    const total = dlgTotal(d.id);
    app.innerHTML =
      '<div class="dlg m-' + mode + (mode === 'follow' && focusOn() ? ' fxm' : '') + (animate ? '' : ' still') + '">' +
        '<div class="dlg-bg"><img src="' + cover(d.id) + '" alt=""></div>' +
        '<div class="dlg-top"><button class="hb glass-btn" id="bk" aria-label="' + L('Назад', 'Back') + '">' + ICON.back + '</button>' +
          '<div class="seg" role="tablist"><button role="tab" data-m="listen" aria-selected="' + (mode === 'listen') + '">' + L('Слушать', 'Listen') + '</button>' +
          '<button role="tab" data-m="follow" aria-selected="' + (mode === 'follow') + '">' + L('Следить', 'Follow') + '</button></div><span class="top-slot" id="tring"></span></div>' +
        (mode === 'listen' ? listenBody(total) : followBody()) +
        '<div class="dock glass" id="dock">' +
          '<button class="pill-rate" id="rate" aria-label="' + L('Скорость', 'Speed') + '">' + ((state.rate || 1) === 1 ? '1×' : '0.75×') + '</button>' +
          '<div class="dmid"><div class="pl-track" id="trk"><i id="fill"></i><b id="thumb"></b></div><div class="tm-row"><span class="tm" id="cur">0:00</span><span class="tm" id="rem">−0:00</span></div></div>' +
          '<button class="play" id="play" aria-label="' + L('Играть', 'Play') + '">' + (audio.paused ? PLAY : PAUSE) + '</button>' +
        '</div></div>';
    const dock = app.querySelector('#dock'); app.querySelector('.dlg').style.setProperty('--dock-h', (dock.offsetHeight + parseFloat(getComputedStyle(dock).bottom || 0)) + 'px');   // card height + gap under it
    bind();
    if(mode === 'follow'){
      kar = karaoke({ audio, host: app.querySelector('#kh'), scroller: app.querySelector('#sc'), lines: lines(), timing, focus: focusOn(),
        onSeek: t => { audio.currentTime = t; },
        onWord: (w, k, el) => {
          if(/^\d+$/.test(w.replace(/\W/g, ''))) return;
          resume = !audio.paused; if(resume) audio.pause();                  // the word sheet pauses the audio while open
          if(kar) kar.stopScroll();
          const line = el && el.closest('.kl'); if(el) el.classList.add('sel'); if(line) line.classList.add('peek');   // WORD-SELECT.md (B): word highlighted, its line sharp while the sheet is open
          openWordCard(w, d.lines[k].no.replace(/^[^:]{1,24}:\s*/, '').replace(/^[–-]\s*/, ''), () => { if(el) el.classList.remove('sel'); if(line) line.classList.remove('peek'); if(resume && !disposed) audio.play().catch(() => {}); resume = false; }, line);
        } });
      app.querySelector('#kh').classList.toggle('tr-on', showTr);
      swipes(false);
    }
    tick(); animate = false;
  }

  function listenBody(total){
    return '<div class="listen"><img class="art" src="' + cover(d.id) + '" alt="" width="640" height="400">' +
      '<h2 class="lt" lang="nb">' + nbTitle(d) + '</h2><p class="sub">' + ruTitle(d) + '</p>' +
      '<div class="bblock"><p class="bl"><b id="lbl"></b><span id="lbn"></span></p>' + stripHTML(P.pending()) + '</div>' +
      '<p class="remind"><b>' + L('Слушай, пока губы сами не начнут повторять.', 'Listen until your lips start repeating it by themselves.') + '</b> ' + L('Ты должен слышать каждое слово. Только потом переходи к тексту.', 'You must hear every word. Only then move on to the text.') + '</p>' + '</div>';
  }

  function followBody(){
    const st = dlgState(d.id);
    if(!counted){ counted = true; update(s => { s.followOpens = (s.followOpens || 0) + 1; }); }
    const hint = '';                                           // the «tap a word / a line» tip is gone (owner 30.11)
    const next = DIALOGS[i + 1];
    return '<div class="sheet"><div class="sheet-in" id="sc">' +
      '<div class="sh-row"><p class="sh-t" lang="nb">' + nbTitle(d) + '</p>' +
        '<div class="sh-act"><button class="tr-pill' + (showTr ? ' on' : '') + '" id="tr" aria-pressed="' + showTr + '">' + L('Перевод', 'Translate') + '</button><button class="more-btn" id="more" aria-label="' + L('Ещё', 'More') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div></div>' +
      '<p class="tip blk" id="fblk"></p>' +
      (offline ? '<p class="tip">' + L('Нет меток слов: подсветка недоступна, звук работает.', 'No word timings: highlighting unavailable, audio works.') + '</p>' : '') + hint +
      '<div id="kh"></div>' +
      '<div class="mastered">' + (next ? '<p class="m-lab">' + L('Диалог освоен?', 'Dialogue mastered?') + '</p><button class="m-plate" id="mnext" aria-label="' + L('Дальше', 'Next') + '"><img src="' + cover(next.id) + '" alt="" width="56" height="56"><span class="m-tx"><small>' + L('Диалог ', 'Dialogue ') + (i + 2) + '</small><b lang="nb">' + nbTitle(next).replace(/ · /g, '\u00a0·\u00a0') + '</b></span><span class="m-go" id="mpill" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></span></button>' : '') +
      '<button class="link-row chips-link" id="chips">' + L('Собрать реплики по словам ›', 'Build the lines from words ›') + '</button></div>' +
      '</div></div>';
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
    const mb = q('#more'); if(mb) mb.onclick = () => {
      const sh = openSheet('<div class="set-row"><span><b>' + L('Фокус на строке', 'Focus on the line') + '</b><small>' + L('Звучащая строка чёткая, остальные размыты', 'The spoken line is sharp, the rest is blurred') + '</small></span><button class="sw" id="sw-focus" role="switch" aria-checked="' + focusOn() + '"><i></i></button></div>');
      sh.querySelector('#sw-focus').onclick = () => { update(s => { s.focusLines = !focusOn(); }); closeSheet(); draw(); };
    };
    // «Перевод» only flips a class: no re-render of the lines (rebuilding 20 blurred lines froze iPhones)
    const trb = q('#tr'); if(trb) trb.onclick = () => { showTr = !showTr; trb.classList.toggle('on', showTr); trb.setAttribute('aria-pressed', showTr); const kh = app.querySelector('#kh'); if(kh) kh.classList.toggle('tr-on', showTr); };
    q('#play').onclick = () => P.toggle();
    q('#rate').onclick = () => { update(s => { s.rate = (s.rate || 1) === 1 ? 0.75 : 1; }); audio.playbackRate = state.rate; q('#rate').textContent = state.rate === 1 ? '1×' : '0.75×'; };
    q('#trk').onclick = e => { if(!audio.duration) return; const r = q('#trk').getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; };
    const mn = q('#mnext'); if(mn) mn.onclick = master;
    const ch = q('#chips'); if(ch) ch.onclick = () => go('chips', { i });
  }

  // header block timer (R10 §14b): 20 px pie of the remaining time + m:ss countdown, no container
  function ringTick(){
    const el = app.querySelector('#tring'); if(!el) return;
    if(dayDone()){ el.hidden = true; return; }                  // no block countdown after the day goal
    const left = Math.max(0, Math.ceil(remaining(P.pending()))), fr = left / blockLen();
    const t = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if(!el.firstChild) el.innerHTML = ringSVG(24, 4, fr) + '<b></b>';
    setRing(el.firstChild, fr);
    if(el.lastChild.textContent !== t) el.lastChild.textContent = t;
    el.setAttribute('role', 'timer'); el.setAttribute('aria-label', L('До конца блока: ', 'Left in the block: ') + t);
  }
  // live counters: day total, «on this dialogue», position — every second and on player events
  function tick(){
    const c = app.querySelector('#cur'), rem = app.querySelector('#rem');
    if(c){ c.textContent = mmss(audio.currentTime); if(audio.duration) rem.textContent = '−' + mmss(audio.duration - audio.currentTime); }
    const lb = app.querySelector('#lbl'); if(lb){ if(dayDone()){ if(!lb.querySelector('.dchk')){ lb.innerHTML = doneLabelHTML(); app.querySelector('#lbn').textContent = doneNote(); } } else { lb.textContent = blockLabel(number()) + ' · ' + leftText(P.pending()); app.querySelector('#lbn').textContent = L('потом ', 'then ') + breakNote(); } updateStrip(app, P.pending()); }
    ringTick();
    const fb = app.querySelector('#fblk'); if(fb) fb.textContent = dayDone() ? L('Все 6 блоков · на сегодня хватит', 'All 6 blocks · enough for today') : L('Блок ', 'Block ') + number() + ' · ' + leftText(P.pending());
  }
  const sync = () => { const p = app.querySelector('#play'); if(p){ p.innerHTML = audio.paused ? PLAY : PAUSE; p.setAttribute('aria-label', audio.paused ? L('Играть', 'Play') : L('Пауза', 'Pause')); } tick(); };
  const off = P.subscribe(sync);
  const iv = setInterval(tick, 1000);
  // Progress bar: driven every frame (timeupdate fires ~4×/s and iOS reports currentTime in coarse steps → the bar moved in jerks).
  // Between reports the position is extrapolated by wall time × rate (capped at one step, monotonic, reset on seek); transform only, no layout.
  let bRaf = 0, bEl = null, bCT = -1, bBase = 0, bWall = 0, bLast = -1, bShown = -1;
  const bReset = () => { bCT = -1; bLast = -1; };
  ['seeked', 'seeking', 'ratechange', 'pause', 'play', 'ended', 'loadedmetadata'].forEach(e => audio.addEventListener(e, bReset));
  function barFrame(){
    if(disposed) return;
    const f = app.querySelector('#fill'), th = app.querySelector('#thumb'), trk = app.querySelector('#trk');
    if(f !== bEl){ bEl = f; bShown = -1; }          // the dock is re-rendered on mode switch
    if(f && trk && audio.duration){
      const ct = audio.currentTime, now = performance.now();
      if(ct !== bCT){ bCT = ct; bBase = ct; bWall = now; }
      let t = ct;
      if(!audio.paused && !audio.ended){
        t = bBase + (now - bWall) / 1000 * (audio.playbackRate || 1);
        if(t > ct + 0.3) t = ct + 0.3;
        if(bLast >= 0 && t < bLast && bLast - t < 0.6) t = bLast;
        if(t < ct) t = ct;
      }
      bLast = t;
      const k = Math.max(0, Math.min(1, t / audio.duration));
      if(Math.abs(k - bShown) > 0.0002){ bShown = k; f.style.width = '100%'; f.style.transformOrigin = '0 50%'; f.style.transform = 'scaleX(' + k.toFixed(5) + ')'; if(th) th.style.transform = 'translateX(' + (k * trk.clientWidth).toFixed(1) + 'px)'; }
    }
    bRaf = requestAnimationFrame(barFrame);
  }
  bRaf = requestAnimationFrame(barFrame);
  audio.addEventListener('error', () => toast(L('Звук не загрузился. Проверь сеть.', 'Audio failed to load. Check your connection.')), { once: true });

  draw();
  if(autoplay && audio.paused) audio.play().catch(() => {});
  return () => { disposed = true; cancelAnimationFrame(bRaf); clearInterval(iv); off(); closeSheet(); if(kar) kar.dispose(); swipes(true); };
});
