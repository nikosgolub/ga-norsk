// Task screen of a dialog (design-review/2026-12-01-hub/SPEC.md §2), opened from the hub: «Слушать» (cover, no text), «Следить» (karaoke),
// «Говорить» (SPEAK-SPEC 1.12: the person speaks alone; silent text, a tap plays one line; the dock runs the session timer). The hub picks the task;
// No «Готово» and no done state (EXAM-SPEC §0, owner 1.12): the tasks are three ways to practise; the exam is the only check.
// Звук — синглтон (core/player.js): уход с экрана его не останавливает.
import { DIALOGS } from '../data/dialogs.js?v=15270de48e';
import { cover } from '../data/covers.js?v=15270de48e';
import { register, back, go } from '../core/router.js?v=15270de48e';
import { L, fmtDur, fmtLive } from '../core/i18n.js?v=15270de48e';
import { state, update } from '../core/store.js?v=15270de48e';
import { dlgState, dlgTotal, addTime, recTask, setLast } from '../core/path.js?v=15270de48e';
import * as P from '../core/player.js?v=15270de48e';
import { endBlock } from '../core/player.js?v=15270de48e';
import { karaoke } from '../features/karaoke.js?v=15270de48e';
import { speakView } from '../features/speakview.js?v=15270de48e';
import { warmup } from '../features/warmup.js?v=15270de48e';
import { pronCheck } from '../features/pron.js?v=15270de48e';
import { openMic, closeMic } from '../exam/rec.js?v=15270de48e';
import { buzz, swipes } from '../core/tg.js?v=15270de48e';
import { openWordCard, openSheet, closeSheet } from '../features/wordcard.js?v=15270de48e';
import { toast } from '../features/toast.js?v=15270de48e';
import { hint, seen, markSeen } from '../features/hints.js?v=15270de48e';
import { BUILD } from '../core/build.js?v=15270de48e';
import { nbTitle, ruTitle, numTitle, dnum } from './path.js?v=15270de48e';
import { TASK_LABEL } from './hub.js?v=15270de48e';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote, doneLabelHTML, doneNote } from './blocks.js?v=15270de48e';
import { ringSVG, setRing } from '../core/ring.js?v=15270de48e';
import { number, remaining, blockLen, dayDone } from '../core/blocks.js?v=15270de48e';
import { icon } from '../core/icons.js?v=15270de48e';

const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const PLAY = icon('play', 28);
const PAUSE = icon('pause', 28);
const ICON = {
  back: icon('chevron-left'),
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TR_ICON = icon('languages');
register('dialog', (app, { i, task, autoplay }) => {
  const d = DIALOGS[i];
  const mode = ['listen', 'follow', 'speak'].includes(task) ? task : recTask(d.id);
  setLast(d.id, mode);                                             // the hub recommends the task after this one; Home shows it
  let pc = null, counted = false, showTr = false, timing = null, offline = false, kar = null, sv = null, disposed = false, resume = false;
  const speak = mode === 'speak';
  const player = P.load(i, mode);
  const audio = player.audio;
  swipes(false);

  fetch('audio/' + d.id + '.json?v=' + BUILD).then(r => r.ok ? r.json() : null).catch(() => null).then(t => {
    if(disposed) return;
    timing = t; offline = !t; if(mode !== 'listen'){ draw(); firstHints(); }
  });

  const stripWho = t => String(t || '').replace(/^[–-]\s*/, '').replace(/^[^:]{1,20}:\s*/, '');
  const lines = () => d.lines.map(l => Object.assign({}, l, { tr: stripWho(state.lang === 'en' ? l.en : l.ru) }));   // focus: translation only when «Перевод» is on, and then only under the current line

  let animate = true;
  function draw(){
    if(kar){ kar.dispose(); kar = null; }
    if(sv){ sv.dispose(); sv = null; }
    if(pc){ pc.dispose(); pc = null; }
    const total = dlgTotal(d.id);
    const txt = mode !== 'listen';                                 // Следить and Говорить share the text view
    app.innerHTML =
      '<div class="dlg m-' + mode + (mode === 'speak' ? ' m-follow' : '') + (animate ? '' : ' still') + '">' +
        '<div class="dlg-bg"><img src="' + cover(d.id) + '" alt=""></div>' +
        '<div class="dlg-top v3 v4' + (mode === 'listen' ? '' : ' tt') + '"><button class="hb glass-btn" id="bk" aria-label="' + L('Назад', 'Back') + '">' + ICON.back + '</button>' +
          (mode === 'listen' ? '' : '<div class="dt-ttl" id="dtt"><b lang="nb">' + nbTitle(d) + '</b><small>' + dnum(i) + ' · ' + ruTitle(d) + '</small></div>') +   // TITLE-ROW SPEC 2.12: static title + «Диалог N»; the timer sits on the title's baseline
          '<h1 class="vh" id="binfo"></h1><span class="top-slot" id="tring"></span>' +   // owner 2.12: no visible info row; ring + timer sit in the Back row (the label stays for screen readers)
        '</div>' +
        (mode === 'listen' ? listenBody(total) : followBody()) +
        '<div class="dock glass" id="dock">' +
          (mode === 'listen' ? '' : '<button class="tr-btn' + (showTr ? ' on' : '') + '" id="tr" aria-label="' + L('Перевод', 'Translate') + '" aria-pressed="' + showTr + '">' + TR_ICON + '</button>') +   // AD 2.12: no text on Listen → no translate button there   // SHEET-HEADER SPEC 2.12: translate takes the old speed slot; no speed at all (owner rule)
          (speak ? '<div class="dmid sp-mid"><p class="sp-st" id="spst"></p></div><button class="play sp-go" id="play"></button>'   // SPEAK-SPEC §4: session timer only, never audio
            : '<div class="dmid"><div class="pl-track" id="trk"><i id="fill"></i><b id="thumb"></b></div><div class="tm-row"><span class="tm" id="cur">0:00</span><span class="tm" id="rem">−0:00</span></div></div>' +
              '<button class="play" id="play" aria-label="' + L('Играть', 'Play') + '">' + (audio.paused ? PLAY : PAUSE) + '</button>') +
        '</div></div>';
    const dock = app.querySelector('#dock'); app.querySelector('.dlg').style.setProperty('--dock-h', (dock.offsetHeight + parseFloat(getComputedStyle(dock).bottom || 0)) + 'px');   // card height + gap under it
    bind();
    if(speak){
      const kh = app.querySelector('#kh');
      pc = pronCheck({ host: kh, words: k => [...kh.querySelectorAll('.kl[data-k="' + k + '"] .kw')].map(w => w.textContent) });
      sv = speakView({ audio, host: kh, lines: lines(), timing,
        onPlay: k => { if(!pc) return; pc.cancel(); pc.clear(k); if(state.pron) openMic().catch(() => {}); },   // inside the tap: iOS resumes the mic context only from a gesture
        onEnd: k => { if(state.pron && pc && !disposed) pc.take(k); } });
      app.querySelector('#kh').classList.toggle('tr-on', showTr);
      const sc = app.querySelector('#sc'), sh = app.querySelector('.sheet');
      if(sc && sh){ const hl = () => sh.classList.toggle('scrolled', sc.scrollTop > 2); sc.addEventListener('scroll', hl, { passive: true }); hl(); }
      swipes(false);
    } else if(txt){
      kar = karaoke({ audio, host: app.querySelector('#kh'), scroller: app.querySelector('#sc'), lines: lines(), timing,
        onSeek: t => { audio.currentTime = t; },
        onWord: (w, k, el) => {
          if(/^\d+$/.test(w.replace(/\W/g, ''))) return;
          resume = !audio.paused; if(resume) audio.pause();                  // the word sheet pauses the audio while open
          if(kar) kar.stopScroll();
          const line = el && el.closest('.kl'); if(el) el.classList.add('sel'); if(line) line.classList.add('peek');   // WORD-SELECT.md (B): word highlighted, its line sharp while the sheet is open
          openWordCard(w, d.lines[k].no.replace(/^[^:]{1,24}:\s*/, '').replace(/^[–-]\s*/, ''), () => { if(el) el.classList.remove('sel'); if(line) line.classList.remove('peek'); if(resume && !disposed) audio.play().catch(() => {}); resume = false; }, line, { id: d.id, line: k });
        } });
      app.querySelector('#kh').classList.toggle('tr-on', showTr);
      const sc = app.querySelector('#sc'), sh = app.querySelector('.sheet');   // hairline at the top of the text once it is scrolled (AD hub step 2)
      if(sc && sh){ const hl = () => sh.classList.toggle('scrolled', sc.scrollTop > 2); sc.addEventListener('scroll', hl, { passive: true }); hl(); }
      swipes(false);
    }
    if(speak) sync(); else tick();   // speak: the dock button label/icon come from the session state
    animate = false;
  }

  function listenBody(total){                                     // SPEC: square cover, title + translation; the method hint only until 30 min on this dialog
    const first = (dlgState(d.id).sec.l || 0) < 1800;
    return '<div class="listen"><img class="art" src="' + cover(d.id) + '" alt="" width="640" height="640">' +
      '<h2 class="lt" lang="nb">' + nbTitle(d) + '</h2><p class="sub">' + dnum(i) + ' · ' + ruTitle(d) + '</p>' +
      (first ? '<p class="hint1">' + L('Слушай, пока губы сами не\u00a0начнут повторять.', 'Listen until your lips start repeating it by\u00a0themselves.') + '</p>' : '') + '</div>';
  }

  function followBody(){
    const st = dlgState(d.id);
    if(!counted){ counted = true; update(s => { s.followOpens = (s.followOpens || 0) + 1; }); }
    const hint = speak && (st.sec.s || 0) < 600 ? '<p class="hint1 sp-hint">' + L('Говори сам, вслух. Диктор — только по нажатию на строку.', 'Speak yourself, aloud. The speaker plays only when you tap a line.') + '</p>' : '';   // SPEAK-SPEC §6: first ~10 min
    return '<div class="sheet"><div class="sheet-in" id="sc">' +
      hint + (speak ? '<div class="pr-row"><span id="pr-l">' + L('Проверять произношение', 'Check pronunciation') + '</span><button class="sw" id="pr" role="switch" aria-checked="' + !!state.pron + '" aria-labelledby="pr-l"><i></i></button></div>' : '') +   // AD 3.12 (owner: two mic buttons in the dock): a labelled switch under the instruction, not a dock toggle
      (offline ? '<p class="tip">' + L('Нет меток слов: подсветка недоступна, звук работает.', 'No word timings: highlighting unavailable, audio works.') + '</p>' : '') +
      '<div id="kh"></div>' +
      '<div class="mastered" aria-hidden="true"></div>' +   // the full-width band under the lines stays (it runs behind the player); its plate moved to the hub
      '</div></div>';
  }

  // first-meet hints (HOW-TO SPEC §1): Follow → «tap a word» (skipped once there are cards), on a later open → the translate button; Speak → «tap a line»
  function firstHints(){
    const firstLine = () => [...app.querySelectorAll('#kh .kl')].find(l => { const r = l.getBoundingClientRect(); return r.height && r.top > 80 && r.bottom < innerHeight - 200; });
    if(speak) return hint('speak-line', firstLine, { ru: ['Нажми на строку — прозвучит только она', 'Послушай и повтори вслух сам'], en: ['Tap a line to hear just that line', 'Listen, then say it aloud yourself'], pass: '#kh .kl' });
    if(!seen('follow-word') && !state.cards.list.length) return hint('follow-word', firstLine, { ru: ['Нажми на любое слово — перевод, звук и карточка', 'Слово сохранится в «Мои карточки»'], en: ['Tap any word for translation, sound and a card', 'The word is saved to My cards'], pass: '#kh .kw' });
    markSeen('follow-word');
    if(!showTr) hint('follow-tr', () => app.querySelector('#tr'), { ru: ['Перевод фразы — здесь', 'Нажми ещё раз, чтобы скрыть'], en: ['Phrase translation is here', 'Tap again to hide'], round: true, pass: '#tr' });
  }

  function bind(){
    const q = s => app.querySelector(s);
    q('#bk').onclick = back;
    // «Перевод» only flips a class: no re-render of the lines (rebuilding 20 blurred lines froze iPhones)
    const trb = q('#tr'); if(trb) trb.onclick = () => { showTr = !showTr; trb.classList.toggle('on', showTr); trb.setAttribute('aria-pressed', showTr); const kh = app.querySelector('#kh'); if(kh) kh.classList.toggle('tr-on', showTr); };
    const prb = q('#pr'); if(prb) prb.onclick = async () => {
      const on = !state.pron, set = v => { update(s => { s.pron = v; }); prb.setAttribute('aria-checked', v); };
      buzz('select');
      if(!on){ set(false); if(pc) pc.cancel(); closeMic(); return; }
      set(true);                                                  // optimistic: the mic prompt opens now, inside this tap
      try{ await openMic(); }catch(e){ set(false); toast(L('Нужен доступ к микрофону', 'Microphone access needed')); }
    };
    q('#play').onclick = () => { if(speak){ if(sessOn === null){ userPaused = false; sessStart(); } else { userPaused = true; sessStop(); } buzz('tap'); return; } P.toggle(); };   // E2: Play/Pause like Listen/Follow
    if(q('#trk')) q('#trk').onclick = e => { if(!audio.duration) return; const r = q('#trk').getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; };
  }

  // header block timer (R10 §14b): 20 px pie of the remaining time + m:ss countdown, no container
  function ringTick(){
    const el = app.querySelector('#tring'); if(!el) return;
    if(dayDone()){ el.hidden = true; return; }                  // no block countdown after the day goal
    const left = Math.max(0, Math.ceil(remaining(P.pending() + sessPending()))), fr = left / blockLen();
    const t = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if(!el.firstChild){ el.innerHTML = ringSVG(24, 4, fr) + '<b></b>'; el.onclick = () => trTip(); }   // E8: a visible «до перерыва» caption truncated even one-line titles at 393 → aria-label only (below)
    setRing(el.firstChild, fr);
    const tb = el.querySelector('b'); if(tb.textContent !== t) tb.textContent = t;   // not lastChild: the E8 tip sits after it
    el.setAttribute('role', 'timer'); el.setAttribute('aria-label', L('До перерыва: ', 'Until the break: ') + t);
  }
  // E8 (AD): tapping the countdown names it — «До перерыва: 24 мин», gone after ~2 s; shown once by itself on the first dialog open
  let tipT = 0, tipEl = null;
  function trTip(){
    const el = app.querySelector('#tring'); if(!el || el.hidden || dayDone()) return;
    const m = Math.max(1, Math.ceil(remaining(P.pending() + sessPending()) / 60));
    if(!tipEl){ tipEl = document.createElement('span'); tipEl.className = 'tr-tip'; tipEl.setAttribute('role', 'status'); el.append(tipEl); }
    tipEl.textContent = L('До перерыва: ', 'Until the break: ') + m + L('\u00a0мин', '\u00a0min');
    requestAnimationFrame(() => tipEl && tipEl.classList.add('on'));
    clearTimeout(tipT); tipT = setTimeout(() => tipEl && tipEl.classList.remove('on'), 2000);
  }
  const tipFirst = seen('trtip') ? 0 : setTimeout(() => { if(disposed) return; markSeen('trtip'); trTip(); }, 900);
  // live counters (the info row names the task: AD hub step 1, edit 2): day total, «on this dialogue», position — every second and on player events
  function tick(){
    const c = app.querySelector('#cur'), rem = app.querySelector('#rem');
    if(c){ c.textContent = mmss(audio.currentTime); rem.textContent = Number.isFinite(audio.duration) && audio.duration > 0 ? '−' + mmss(audio.duration - audio.currentTime) : '−–:––'; }   // Infinity until the length is known
    const bi = app.querySelector('#binfo'); if(bi){ const h = '<b>' + L(...TASK_LABEL[mode]) + '</b> · <span>' + blockLabel(number()) + '</span>'; if(bi.innerHTML !== h) bi.innerHTML = h; }
    if(speak) sessTick();
    ringTick();
  }
  let shown = null;   // write to #play only when its state changes: per-tick writes restart its press transition (AD 2.12)
  const sync = () => { const p = app.querySelector('#play'), on = speak ? sessOn !== null : !audio.paused; if(p && (shown !== on || p.dataset.st !== String(on))){ shown = on; p.dataset.st = String(on); p.innerHTML = on ? PAUSE : PLAY; p.classList.toggle('on', on); p.setAttribute('aria-label', on ? L('Пауза', 'Pause') : speak ? L('Продолжить', 'Resume') : L('Играть', 'Play')); } tick(); };
  const off = P.subscribe(sync);
  const iv = setInterval(() => {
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

  // «Говорить» session (font-dialogs SPEC E3, owner 3.12): wall-clock time on the open, visible Speak screen counts as «Проговаривание»
  // for the day ring and the block — no button press needed. Pause stops it (userPaused). Hidden/locked → stops, and resumes on return
  // unless the person paused. Idle rule: no touch, scroll, key or playing line for IDLE_MS → auto-pause (the idle minutes before it still count);
  // the next touch resumes. The tapped reference line is part of practice and does not pause it.
  const IDLE_MS = 180000;
  let sessOn = null, sessCarry = 0, sessFl = 0, userPaused = false, idlePaused = false, lastAct = performance.now();
  const act = () => { lastAct = performance.now(); if(speak && idlePaused && !userPaused && !document.hidden){ idlePaused = false; sessStart(); } };
  const sessPending = () => (sessOn === null ? 0 : sessCarry + (performance.now() - sessOn) / 1000);
  function sessFlush(){
    if(sessOn === null) return;
    const now = performance.now(); sessCarry += (now - sessOn) / 1000; sessOn = now;
    const whole = Math.floor(sessCarry); if(whole > 0){ sessCarry -= whole; addTime(d.id, 's', whole); }
  }
  function sessStart(){ if(sessOn !== null || disposed) return; sessOn = performance.now(); sync(); }
  function sessStop(){ if(sessOn === null) return; sessFlush(); sessOn = null; sync(); }
  function sessTick(){
    if(sessOn !== null){
      if(++sessFl >= 15){ sessFl = 0; sessFlush(); }
      if(!audio.paused) lastAct = performance.now();             // AD 3.12: a playing line counts as activity; the idle clock starts when it ends
      if(performance.now() - lastAct > IDLE_MS){ idlePaused = true; sessStop(); return; }
      if(!dayDone() && remaining(sessPending()) <= 0){ sessStop(); if(sv) sv.stop(); endBlock(); return; }   // the block is over → break screen
    }
    const el = app.querySelector('#spst'); if(!el) return;
    const h = sessOn !== null ? L('Говори вслух — время идёт', 'Speak aloud — time is counting') : L('Пауза — время не\u00a0идёт', 'Paused — time is not counting');   // E4: one timer — the header countdown; the dock names the state only
    if(el.innerHTML !== h) el.innerHTML = h;
  }
  // owner 2.12: Follow needs the text on screen — app hidden or screen left → pause (no Follow time without the text); Listen keeps playing
  const onHide = () => { if(!document.hidden){ lastAct = performance.now(); if(speak && !userPaused){ idlePaused = false; sessStart(); } return; } sessStop(); if(mode === 'follow' && !audio.paused) audio.pause(); };
  const ACT = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
  if(speak) ACT.forEach(e => document.addEventListener(e, act, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', onHide);
  if(speak && !audio.paused) audio.pause();                         // SPEAK-SPEC: silence on open, even if «Слушать» was still playing

  draw();
  if(speak && !document.hidden) sessStart();                       // E3: the open Speak screen counts from the start
  if(speak) setTimeout(() => { if(!disposed) warmup(); }, 300);   // EASY-START §3: once a day, before the first spoken line
  if(autoplay && !speak && audio.paused) audio.play().catch(() => {});
  return () => { clearTimeout(tipT); clearTimeout(tipFirst); sessStop(); if(speak) ACT.forEach(e => document.removeEventListener(e, act, { capture: true })); if(mode === 'follow' && !audio.paused) audio.pause(); document.removeEventListener('visibilitychange', onHide); if(sv){ sv.dispose(); sv = null; } if(pc){ pc.dispose(); pc = null; } if(speak) closeMic(); disposed = true; cancelAnimationFrame(bRaf); clearInterval(iv); off(); closeSheet(); if(kar) kar.dispose(); swipes(true); };
});
