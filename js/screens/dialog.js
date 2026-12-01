// Task screen of a dialog (design-review/2026-12-01-hub/SPEC.md §2), opened from the hub: «Слушать» (cover, no text), «Следить» (karaoke),
// «Говорить» (karaoke, translation off; «После диктора» pauses after each line for the person to repeat). No mode switch: the hub picks the task;
// «Готово» at the bottom closes the task (after 30 s of activity in this visit) and returns to the hub.
// Звук — синглтон (core/player.js): уход с экрана его не останавливает.
import { DIALOGS } from '../data/dialogs.js?v=5615d9b2b5';
import { cover } from '../data/covers.js?v=5615d9b2b5';
import { register, back, go, prev } from '../core/router.js?v=5615d9b2b5';
import { L, fmtDur, fmtLive } from '../core/i18n.js?v=5615d9b2b5';
import { state, update } from '../core/store.js?v=5615d9b2b5';
import { dlgState, DAY_GOAL_SEC, toggleHeard, dlgTotal, addTime, tasksOf, nextTask, setTask } from '../core/path.js?v=5615d9b2b5';
import * as P from '../core/player.js?v=5615d9b2b5';
import { karaoke } from '../features/karaoke.js?v=5615d9b2b5';
import { buzz, swipes } from '../core/tg.js?v=5615d9b2b5';
import { openWordCard, openSheet, closeSheet, onSheetClose } from '../features/wordcard.js?v=5615d9b2b5';
import { toast } from '../features/toast.js?v=5615d9b2b5';
import { BUILD } from '../core/build.js?v=5615d9b2b5';
import { nbTitle, ruTitle } from './path.js?v=5615d9b2b5';
import { markClosed, TASK_LABEL } from './hub.js?v=5615d9b2b5';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote, doneLabelHTML, doneNote } from './blocks.js?v=5615d9b2b5';
import { ringSVG, setRing } from '../core/ring.js?v=5615d9b2b5';
import { number, remaining, blockLen, dayDone } from '../core/blocks.js?v=5615d9b2b5';

const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const PLAY = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const PAUSE = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
const SW = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ICON = {
  back: '<svg width="24" height="24" viewBox="0 0 24 24" ' + SW + '><path d="m15 18-6-6 6-6"/></svg>',
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
register('dialog', (app, { i, task, autoplay }) => {
  const d = DIALOGS[i];
  const mode = ['listen', 'follow', 'speak'].includes(task) ? task : nextTask(d.id);
  let visit = 0;                                                   // active seconds in this visit → «Готово» after 30 s
  let counted = false, showTr = false, timing = null, offline = false, kar = null, disposed = false, resume = false;
  const player = P.load(i, mode);
  const audio = player.audio;
  swipes(false);

  fetch('audio/' + d.id + '.json?v=' + BUILD).then(r => r.ok ? r.json() : null).catch(() => null).then(t => {
    if(disposed) return;
    timing = t; offline = !t; if(mode !== 'listen') draw();
  });

  const stripWho = t => String(t || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,20}:\s*/, '');
  const focusOn = () => state.focusLines !== false;           // default ON (FOCUS.md)
  const lines = () => d.lines.map(l => Object.assign({}, l, { tr: stripWho(state.lang === 'en' ? l.en : l.ru) }));   // focus: translation only when «Перевод» is on, and then only under the current line

  let animate = true;
  function draw(){
    if(kar){ kar.dispose(); kar = null; }
    const total = dlgTotal(d.id);
    const txt = mode !== 'listen';                                 // Следить and Говорить share the text view
    app.innerHTML =
      '<div class="dlg m-' + mode + (mode === 'speak' ? ' m-follow' : '') + (txt && focusOn() ? ' fxm' : '') + (animate ? '' : ' still') + '">' +
        '<div class="dlg-bg"><img src="' + cover(d.id) + '" alt=""></div>' +
        '<div class="dlg-top v3"><button class="hb glass-btn" id="bk" aria-label="' + L('Назад', 'Back') + '">' + ICON.back + '</button>' +
          '<div class="dinfo"><p class="dinfo-l" id="binfo"></p><span class="top-slot" id="tring"></span></div>' +
        '</div>' +
        (mode === 'listen' ? listenBody(total) : followBody()) +
        '<button class="done-btn" id="done"' + (doneShown() ? '' : ' hidden') + '>' + L('Готово', 'Done') + '</button>' +
        '<div class="dock glass" id="dock">' +
          '<button class="pill-rate" id="rate" aria-label="' + L('Скорость', 'Speed') + '">' + ((state.rate || 1) === 1 ? '1×' : '0.75×') + '</button>' +
          '<div class="dmid"><div class="pl-track" id="trk"><i id="fill"></i><b id="thumb"></b></div><div class="tm-row"><span class="tm" id="cur">0:00</span><span class="tm" id="rem">−0:00</span></div></div>' +
          '<button class="play" id="play" aria-label="' + L('Играть', 'Play') + '">' + (audio.paused ? PLAY : PAUSE) + '</button>' +
        '</div></div>';
    const dock = app.querySelector('#dock'); app.querySelector('.dlg').style.setProperty('--dock-h', (dock.offsetHeight + parseFloat(getComputedStyle(dock).bottom || 0)) + 'px');   // card height + gap under it
    bind();
    if(txt){
      kar = karaoke({ audio, host: app.querySelector('#kh'), scroller: app.querySelector('#sc'), lines: lines(), timing, focus: focusOn(),
        onSeek: t => { audio.currentTime = t; },
        onWord: (w, k, el) => {
          if(/^\d+$/.test(w.replace(/\W/g, ''))) return;
          const holdTurn = !!(turn && turn.run !== null); if(holdTurn) freezeTurn();   // a word card freezes «твоя очередь» (AD edit 4)
          resume = !audio.paused; if(resume) audio.pause();                  // the word sheet pauses the audio while open
          if(kar) kar.stopScroll();
          const line = el && el.closest('.kl'); if(el) el.classList.add('sel'); if(line) line.classList.add('peek');   // WORD-SELECT.md (B): word highlighted, its line sharp while the sheet is open
          openWordCard(w, d.lines[k].no.replace(/^[^:]{1,24}:\s*/, '').replace(/^[–-]\s*/, ''), () => { if(el) el.classList.remove('sel'); if(line) line.classList.remove('peek'); if(resume && !disposed) audio.play().catch(() => {}); resume = false; if(holdTurn) thawTurn(); }, line);
        } });
      app.querySelector('#kh').classList.toggle('tr-on', showTr);
      markRoles();
      const sc = app.querySelector('#sc'), sh = app.querySelector('.sheet');   // hairline at the top of the text once it is scrolled (AD hub step 2)
      if(sc && sh){ const hl = () => sh.classList.toggle('scrolled', sc.scrollTop > 2); sc.addEventListener('scroll', hl, { passive: true }); hl(); }
      swipes(false);
    }
    tick(); animate = false;
  }

  function listenBody(total){                                     // SPEC: square cover, title + translation; the method hint only until 30 min on this dialog
    const first = (dlgState(d.id).sec.l || 0) < 1800;
    return '<div class="listen"><img class="art" src="' + cover(d.id) + '" alt="" width="640" height="640">' +
      '<h2 class="lt" lang="nb">' + nbTitle(d) + '</h2><p class="sub">' + ruTitle(d) + '</p>' +
      (first ? '<p class="hint1">' + L('Слушай, пока губы сами не\u00a0начнут повторять.', 'Listen until your lips start repeating it by\u00a0themselves.') + '</p>' : '') + '</div>';
  }

  function followBody(){
    const st = dlgState(d.id);
    if(!counted){ counted = true; update(s => { s.followOpens = (s.followOpens || 0) + 1; }); }
    const hint = '';                                           // the «tap a word / a line» tip is gone (owner 30.11)
    return '<div class="sheet"><div class="sheet-in" id="sc">' +
      (mode === 'speak' ? '<div class="seg seg-s" role="radiogroup" aria-label="' + L('Как говорить', 'How to speak') + '"><button role="radio" data-s="along" aria-checked="' + (speakMode() === 'along') + '">' + L('Вместе', 'Together') + '</button><button role="radio" data-s="after" aria-checked="' + (speakMode() === 'after') + '">' + L('После диктора', 'After the speaker') + '</button><button role="radio" data-s="roles" aria-checked="' + (speakMode() === 'roles') + '">' + L('По ролям', 'Roles') + '</button></div>' +
        (speakMode() === 'roles' ? '<div class="roles" role="radiogroup" aria-label="' + L('Ты говоришь за', 'You speak for') + '"><span class="roles-l">' + L('Ты говоришь за:', 'You speak for:') + '</span>' + SPK.map((n, x) => '<button class="role s' + Math.min(x + 1, 3) + '" role="radio" data-r="' + esc(n) + '" aria-checked="' + (n === role()) + '"><i class="role-dot" aria-hidden="true"></i>' + esc(n) + '</button>').join('') + '</div>' : '') : '') +   // AD edit 3: in the body, so the header is identical in all three modes
      '<div class="sh-row"><p class="sh-t" lang="nb">' + nbTitle(d) + '</p>' +
        '<div class="sh-act"><button class="tr-pill' + (showTr ? ' on' : '') + '" id="tr" aria-pressed="' + showTr + '">' + L('Перевод', 'Translate') + '</button><button class="more-btn" id="more" aria-label="' + L('Ещё', 'More') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div></div>' +
      (offline ? '<p class="tip">' + L('Нет меток слов: подсветка недоступна, звук работает.', 'No word timings: highlighting unavailable, audio works.') + '</p>' : '') + hint +
      '<div id="kh"></div>' +
      '<div class="mastered" aria-hidden="true"></div>' +   // the full-width band under the lines stays (it runs behind the player); its plate moved to the hub
      '</div></div>';
  }

  const doneShown = () => visit >= 30 || !!tasksOf(d.id)[mode];
  function finish(){                                               // «Готово»: the task is closed, back to the hub
    endTurn(false); audio.pause(); buzz('win');
    const closed = setTask(d.id, mode); markClosed(i, mode);
    if(closed) P.unload();   // no toast: the hub itself says «Диалог пройден» (AD R2-1)
    const pv = prev();
    if(pv && pv.name === 'hub' && pv.params.i === i) back(); else go('hub', { i }, { replace: true });
  }
  function bind(){
    const q = s => app.querySelector(s);
    q('#bk').onclick = back;
    q('#done').onclick = finish;
    app.querySelectorAll('.roles .role').forEach(b => { b.onclick = () => {
      if(b.dataset.r === role()) return;
      update(s => { (s.speakRole || (s.speakRole = {}))[d.id] = b.dataset.r; }); endTurn(!!turn); buzz('select');   // switching role during a turn plays on
      app.querySelectorAll('.roles .role').forEach(x => x.setAttribute('aria-checked', x.dataset.r === role())); markRoles();
    }; });
    app.querySelectorAll('.seg-s button').forEach(b => { b.onclick = () => {
      if(b.dataset.s === speakMode()) return;
      const was = speakMode();
      update(s => { s.speakMode = b.dataset.s; }); endTurn(false); buzz('tap');
      if(was === 'roles' || speakMode() === 'roles'){ draw(); return; }      // the role row appears / disappears
      app.querySelectorAll('.seg-s button').forEach(x => x.setAttribute('aria-checked', x.dataset.s === speakMode()));
    }; });
    const mb = q('#more'); if(mb) mb.onclick = () => {
      const sh = openSheet('<div class="set-row"><span><b>' + L('Фокус на строке', 'Focus on the line') + '</b><small>' + L('Звучащая строка чёткая, остальные размыты', 'The spoken line is sharp, the rest is blurred') + '</small></span><button class="sw" id="sw-focus" role="switch" aria-checked="' + focusOn() + '"><i></i></button></div>');
      sh.querySelector('#sw-focus').onclick = () => { update(s => { s.focusLines = !focusOn(); }); closeSheet(); draw(); };
      if(turn && turn.run !== null){ freezeTurn(); onSheetClose(() => thawTurn()); }   // the «…» menu freezes the turn too
    };
    // «Перевод» only flips a class: no re-render of the lines (rebuilding 20 blurred lines froze iPhones)
    const trb = q('#tr'); if(trb) trb.onclick = () => { showTr = !showTr; trb.classList.toggle('on', showTr); trb.setAttribute('aria-pressed', showTr); const kh = app.querySelector('#kh'); if(kh) kh.classList.toggle('tr-on', showTr); };
    q('#play').onclick = () => { if(turn){ turn.run === null ? thawTurn() : freezeTurn(); return; } P.toggle(); };   // during «твоя очередь» Play/Pause freezes the countdown (AD edit 1)
    q('#rate').onclick = () => { update(s => { s.rate = (s.rate || 1) === 1 ? 0.75 : 1; }); audio.playbackRate = state.rate; q('#rate').textContent = state.rate === 1 ? '1×' : '0.75×'; };
    q('#trk').onclick = e => { if(!audio.duration) return; const r = q('#trk').getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; };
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
  // live counters (the info row names the task: AD hub step 1, edit 2): day total, «on this dialogue», position — every second and on player events
  function tick(){
    const c = app.querySelector('#cur'), rem = app.querySelector('#rem');
    if(c){ c.textContent = mmss(audio.currentTime); if(audio.duration) rem.textContent = '−' + mmss(audio.duration - audio.currentTime); }
    const bi = app.querySelector('#binfo'); if(bi){ const h = '<b>' + L(...TASK_LABEL[mode]) + '</b> · <span>' + blockLabel(number()) + '</span>'; if(bi.innerHTML !== h) bi.innerHTML = h; }
    ringTick();
  }
  const sync = () => { const p = app.querySelector('#play'), on = !audio.paused || !!(turn && turn.run !== null); if(p){ p.innerHTML = on ? PAUSE : PLAY; p.setAttribute('aria-label', on ? L('Пауза', 'Pause') : L('Играть', 'Play')); } tick(); };   // the turn counts as «playing»
  const off = P.subscribe(sync);
  const iv = setInterval(() => {
    if(!audio.paused || (turn && turn.run !== null)){ visit++; if(visit === 30){ const b = app.querySelector('#done'); if(b) b.hidden = false; } }
    tick();
  }, 1000);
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

  // «Говорить · После диктора»: after each line the audio pauses for the line's duration (1.5–8 s) — «Повтори вслух»
  // with a draining 28 ring; at 0 (or on a tap / Play) the next line starts. The wait counts as active «Говорить» time.
  const speakMode = () => state.speakMode === 'after' || state.speakMode === 'roles' ? state.speakMode : 'along';
  // «По ролям» (hub SPEC §2): the person speaks for one role; the other speaker's lines play on (sharp, 55 % ink), a turn follows each own line
  const who = k => { for(let x = k; x >= 0; x--){ const m = /^([^:]{1,24}):/.exec(d.lines[x].no); if(m) return m[1]; } return ''; };   // a line without a name continues the last named speaker
  const SPK = d.lines.map((_, k) => who(k)).filter((n, k, a) => n && a.indexOf(n) === k);
  const role = () => { const r = state.speakRole && state.speakRole[d.id]; return SPK.includes(r) ? r : SPK[0]; };   // default: the first speaker
  const rolesOn = () => mode === 'speak' && speakMode() === 'roles' && SPK.length > 1;
  function markRoles(){
    const kh = app.querySelector('#kh'); if(!kh) return;
    kh.classList.toggle('roles-on', rolesOn());
    kh.querySelectorAll('.kl[data-k]').forEach(el => el.classList.toggle('oth', rolesOn() && who(+el.dataset.k) !== role()));
  }
  let turn = null, pausedFor = -1, sRaf = 0, carry = 0, replayK = -1, selfSeek = false;   // replayK: «Ещё раз» — only that line may open the next turn
  const lineSpan = k => { const w = timing && timing.l[k] && timing.l[k].w; return w && w.length ? [w[0][1], w[w.length - 1][2]] : null; };
  const onSeeking = () => { pausedFor = -1; if(selfSeek) selfSeek = false; else replayK = -1; if(turn) endTurn(true); };   // a tap on another line cancels the turn and plays from there; a loop wrap re-arms
  audio.addEventListener('seeking', onSeeking);
  function speakFrame(){
    if(disposed) return;
    if(mode === 'speak' && (speakMode() === 'after' || rolesOn()) && kar && !turn && !audio.paused){
      const t = audio.currentTime;                             // the line that just ended (the next one may already be «current» — lines start 0.12 s early)
      for(let k = d.lines.length - 1; k >= 0; k--){ const sp = lineSpan(k); if(sp && t >= sp[1] - 0.04 && t < sp[1] + 0.8){ if(k !== pausedFor && (replayK < 0 || k === replayK) && (!rolesOn() || who(k) === role())) startTurn(k, sp); break; } }
    }
    if(turn && turn.run !== null){
      const left = turn.until - performance.now(), r = app.querySelector('#turn .rg');
      if(r) setRing(r, left / turn.len);
      if(left <= 0) endTurn(true);
    }
    sRaf = requestAnimationFrame(speakFrame);
  }
  function startTurn(k, sp){
    pausedFor = k; replayK = -1; audio.pause();                             // no seek back to the line end: the pause lands within a frame of it
    const len = Math.min(10, Math.max(2, (sp[1] - sp[0]) / (audio.playbackRate || 1) * 1.2)) * 1000;   // AD edit 4: ×1.2, 2–10 s, slower speed = more time
    const now = performance.now();
    turn = { k, len, run: now, until: now + len, left: len, acc: 0 };
    const body = app.querySelector('#kh .kl[data-k="' + k + '"] .kl-body');
    if(body) body.insertAdjacentHTML('beforeend', '<div class="turn" id="turn">' + ringSVG(28, 4, 1) + '<span class="turn-t">' + L('Повтори вслух', 'Say it aloud') + '</span>' +
      '<button class="turn-again" id="again">' + L('↺\u00a0Ещё раз', '↺\u00a0Again') + '</button><button class="turn-go" id="tgo">' + L('Дальше\u00a0›', 'Next\u00a0›') + '</button></div>');
    const tb = app.querySelector('#turn'); if(tb) tb.onclick = e => { e.stopPropagation(); buzz('tap'); endTurn(true); };   // a tap anywhere on the row (or «Дальше») skips the wait
    const ag = app.querySelector('#again'); if(ag) ag.onclick = e => { e.stopPropagation(); buzz('tap'); const ln = turn.k; endTurn(false); const sp2 = lineSpan(ln); if(sp2){ replayK = ln; selfSeek = true; audio.currentTime = Math.max(0, sp2[0] - 0.05); audio.play().catch(() => {}); } };   // replay the line; the turn comes back at its end
    sync();
  }
  function freezeTurn(){ if(!turn || turn.run === null) return; const now = performance.now(); turn.left = Math.max(0, turn.until - now); turn.acc += now - turn.run; turn.run = null; sync(); }
  function thawTurn(){ if(!turn || turn.run !== null || disposed) return; const now = performance.now(); turn.run = now; turn.until = now + turn.left; sync(); }
  function endTurn(play){
    if(!turn) return;
    if(turn.run !== null) turn.acc += Math.min(performance.now(), turn.until) - turn.run;
    const sec = turn.acc / 1000 + carry, whole = Math.floor(sec);
    carry = sec - whole; if(whole > 0) addTime(d.id, 's', whole);   // the wait counts as active «Говорить» time
    turn = null; const tb = app.querySelector('#turn'); if(tb) tb.remove();
    if(play && !disposed) audio.play().catch(() => {}); else sync();
  }
  sRaf = requestAnimationFrame(speakFrame);

  draw();
  if(autoplay && audio.paused) audio.play().catch(() => {});
  return () => { endTurn(false); cancelAnimationFrame(sRaf); audio.removeEventListener('seeking', onSeeking); disposed = true; cancelAnimationFrame(bRaf); clearInterval(iv); off(); closeSheet(); if(kar) kar.dispose(); swipes(true); };
});
