// Task screen of a dialog (design-review/2026-12-01-hub/SPEC.md §2), opened from the hub: «Слушать» (cover, no text), «Следить» (karaoke),
// «Говорить» (SPEAK-SPEC 1.12: the person speaks alone; silent text, a tap plays one line; the dock runs the session timer). The hub picks the task;
// No «Готово» and no done state (EXAM-SPEC §0, owner 1.12): the tasks are three ways to practise; the exam is the only check.
// Звук — синглтон (core/player.js): уход с экрана его не останавливает.
import { DIALOGS } from '../data/dialogs.js?v=eccbbe1f7f';
import { cover } from '../data/covers.js?v=eccbbe1f7f';
import { register, back, go } from '../core/router.js?v=eccbbe1f7f';
import { L, fmtDur, fmtLive } from '../core/i18n.js?v=eccbbe1f7f';
import { state, update } from '../core/store.js?v=eccbbe1f7f';
import { dlgState, dlgTotal, addTime, recTask, setLast } from '../core/path.js?v=eccbbe1f7f';
import * as P from '../core/player.js?v=eccbbe1f7f';
import { endBlock } from '../core/player.js?v=eccbbe1f7f';
import { karaoke } from '../features/karaoke.js?v=eccbbe1f7f';
import { speakView } from '../features/speakview.js?v=eccbbe1f7f';
import { buzz, swipes } from '../core/tg.js?v=eccbbe1f7f';
import { openWordCard, openSheet, closeSheet } from '../features/wordcard.js?v=eccbbe1f7f';
import { toast } from '../features/toast.js?v=eccbbe1f7f';
import { hint, seen, markSeen } from '../features/hints.js?v=eccbbe1f7f';
import { BUILD } from '../core/build.js?v=eccbbe1f7f';
import { nbTitle, ruTitle } from './path.js?v=eccbbe1f7f';
import { TASK_LABEL } from './hub.js?v=eccbbe1f7f';
import { stripHTML, updateStrip, blockLabel, leftText, breakNote, doneLabelHTML, doneNote } from './blocks.js?v=eccbbe1f7f';
import { ringSVG, setRing } from '../core/ring.js?v=eccbbe1f7f';
import { number, remaining, blockLen, dayDone } from '../core/blocks.js?v=eccbbe1f7f';

const mmss = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const PLAY = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const MIC = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const PAUSE = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
const SW = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ICON = {
  back: '<svg width="24" height="24" viewBox="0 0 24 24" ' + SW + '><path d="m15 18-6-6 6-6"/></svg>',
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const TR_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';   // lucide «languages»
register('dialog', (app, { i, task, autoplay }) => {
  const d = DIALOGS[i];
  const mode = ['listen', 'follow', 'speak'].includes(task) ? task : recTask(d.id);
  setLast(d.id, mode);                                             // the hub recommends the task after this one; Home shows it
  let io = null, counted = false, showTr = false, timing = null, offline = false, kar = null, sv = null, disposed = false, resume = false;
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
    const total = dlgTotal(d.id);
    const txt = mode !== 'listen';                                 // Следить and Говорить share the text view
    app.innerHTML =
      '<div class="dlg m-' + mode + (mode === 'speak' ? ' m-follow' : '') + (animate ? '' : ' still') + '">' +
        '<div class="dlg-bg"><img src="' + cover(d.id) + '" alt=""></div>' +
        '<div class="dlg-top v3 v4"><button class="hb glass-btn" id="bk" aria-label="' + L('Назад', 'Back') + '">' + ICON.back + '</button>' +
          (mode === 'listen' ? '' : '<button class="dt-ttl" id="dtt" lang="nb" tabindex="-1" aria-hidden="true">' + nbTitle(d).replace(/ · \d+$/, '') + '</button>') +   // COLLAPSE SPEC 2.12: compact title once the sheet header scrolled away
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
      sv = speakView({ audio, host: app.querySelector('#kh'), lines: lines(), timing });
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
      '<h2 class="lt" lang="nb">' + nbTitle(d) + '</h2><p class="sub">' + ruTitle(d) + '</p>' +
      (first ? '<p class="hint1">' + L('Слушай, пока губы сами не\u00a0начнут повторять.', 'Listen until your lips start repeating it by\u00a0themselves.') + '</p>' : '') + '</div>';
  }

  function followBody(){
    const st = dlgState(d.id);
    if(!counted){ counted = true; update(s => { s.followOpens = (s.followOpens || 0) + 1; }); }
    const hint = speak && (st.sec.s || 0) < 600 ? '<p class="hint1 sp-hint">' + L('Говори сам, вслух. Диктор — только по нажатию на строку.', 'Speak on your own, aloud. The speaker plays only when you tap a line.') + '</p>' : '';   // SPEAK-SPEC §6: first ~10 min
    return '<div class="sheet"><div class="sheet-in" id="sc">' +
      '<div class="sh-hd"><img class="sh-cv" src="' + cover(d.id) + '" alt="" width="48" height="48"><span class="sh-tx"><b class="sh-nb" lang="nb">' + nbTitle(d).replace(/ · \d+$/, '') + '</b><small>' + L('Диалог ', 'Dialogue ') + (i + 1) + '</small></span></div>' +
      hint + (offline ? '<p class="tip">' + L('Нет меток слов: подсветка недоступна, звук работает.', 'No word timings: highlighting unavailable, audio works.') + '</p>' : '') +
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
    // collapsing sheet header (COLLAPSE SPEC 2.12): the header scrolls with the lines; once its title is under the sheet's top edge
    // the compact title fades into the Back row; tap → back to the top. Not while a hint is open.
    if(io){ io.disconnect(); io = null; }
    const dtt = q('#dtt'), sc = q('#sc'), nb = q('.sh-nb');
    if(dtt && sc && nb && window.IntersectionObserver){
      io = new IntersectionObserver(([e]) => { const on = !e.isIntersecting && e.boundingClientRect.bottom <= e.rootBounds.top + 1 && !document.querySelector('.hint.on'); dtt.classList.toggle('on', on); sc.parentNode.classList.toggle('clp', on); dtt.tabIndex = on ? 0 : -1; dtt.setAttribute('aria-hidden', String(!on)); }, { root: sc, threshold: 0 });
      io.observe(nb);
      dtt.onclick = () => { buzz('tap'); sc.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    }
    q('#bk').onclick = back;
    // «Перевод» only flips a class: no re-render of the lines (rebuilding 20 blurred lines froze iPhones)
    const trb = q('#tr'); if(trb) trb.onclick = () => { showTr = !showTr; trb.classList.toggle('on', showTr); trb.setAttribute('aria-pressed', showTr); const kh = app.querySelector('#kh'); if(kh) kh.classList.toggle('tr-on', showTr); };
    q('#play').onclick = () => { if(speak){ sessOn === null ? sessStart() : sessStop(); buzz('tap'); return; } P.toggle(); };
    if(q('#trk')) q('#trk').onclick = e => { if(!audio.duration) return; const r = q('#trk').getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; };
  }

  // header block timer (R10 §14b): 20 px pie of the remaining time + m:ss countdown, no container
  function ringTick(){
    const el = app.querySelector('#tring'); if(!el) return;
    if(dayDone()){ el.hidden = true; return; }                  // no block countdown after the day goal
    const left = Math.max(0, Math.ceil(remaining(P.pending() + sessPending()))), fr = left / blockLen();
    const t = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if(!el.firstChild) el.innerHTML = ringSVG(24, 4, fr) + '<b></b>';
    setRing(el.firstChild, fr);
    if(el.lastChild.textContent !== t) el.lastChild.textContent = t;
    el.setAttribute('role', 'timer'); el.setAttribute('aria-label', L('До конца блока: ', 'Left in the block: ') + t);
  }
  // live counters (the info row names the task: AD hub step 1, edit 2): day total, «on this dialogue», position — every second and on player events
  function tick(){
    const c = app.querySelector('#cur'), rem = app.querySelector('#rem');
    if(c){ c.textContent = mmss(audio.currentTime); rem.textContent = Number.isFinite(audio.duration) && audio.duration > 0 ? '−' + mmss(audio.duration - audio.currentTime) : '−–:––'; }   // Infinity until the length is known
    const bi = app.querySelector('#binfo'); if(bi){ const h = '<b>' + L(...TASK_LABEL[mode]) + '</b> · <span>' + blockLabel(number()) + '</span>'; if(bi.innerHTML !== h) bi.innerHTML = h; }
    if(speak) sessTick();
    ringTick();
  }
  let shown = null;   // write to #play only when its state changes: per-tick writes restart its press transition (AD 2.12)
  const sync = () => { const p = app.querySelector('#play'), on = speak ? sessOn !== null : !audio.paused; if(p && (shown !== on || p.dataset.st !== String(on))){ shown = on; p.dataset.st = String(on); p.innerHTML = on ? PAUSE : speak ? MIC : PLAY; p.classList.toggle('on', on); p.setAttribute('aria-label', on ? L('Пауза', 'Pause') : speak ? L('Я говорю', 'I am speaking') : L('Играть', 'Play')); } tick(); };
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

  // «Говорить» session (SPEAK-SPEC §4): wall-clock time while «Я говорю» is on counts as «Проговаривание» for the day ring and the block;
  // the tapped reference line is part of practice and does not pause it. Leaving the app (hidden) stops it, so it never runs on by itself.
  let sessOn = null, sessCarry = 0, sessShown = 0, sessFl = 0;
  const sessPending = () => (sessOn === null ? 0 : sessCarry + (performance.now() - sessOn) / 1000);
  function sessFlush(){
    if(sessOn === null) return;
    const now = performance.now(); sessCarry += (now - sessOn) / 1000; sessShown += (now - sessOn) / 1000; sessOn = now;
    const whole = Math.floor(sessCarry); if(whole > 0){ sessCarry -= whole; addTime(d.id, 's', whole); }
  }
  function sessStart(){ if(sessOn !== null || disposed) return; sessOn = performance.now(); sync(); }
  function sessStop(){ if(sessOn === null) return; sessFlush(); sessOn = null; sync(); }
  function sessTick(){
    if(sessOn !== null){
      if(++sessFl >= 15){ sessFl = 0; sessFlush(); }
      if(!dayDone() && remaining(sessPending()) <= 0){ sessStop(); if(sv) sv.stop(); endBlock(); return; }   // the block is over → break screen
    }
    const el = app.querySelector('#spst'); if(!el) return;
    const t = sessShown + (sessOn === null ? 0 : (performance.now() - sessOn) / 1000);
    const h = sessOn !== null ? L('Говоришь', 'Speaking') + ' · <b>' + mmss(t) + '</b>' : t >= 1 ? L('Пауза', 'Paused') + ' · <b>' + mmss(t) + '</b>' : L('Нажми, когда начнёшь говорить', 'Tap when you start speaking');
    if(el.innerHTML !== h) el.innerHTML = h;
  }
  const onHide = () => { if(document.hidden) sessStop(); };
  document.addEventListener('visibilitychange', onHide);
  if(speak && !audio.paused) audio.pause();                         // SPEAK-SPEC: silence on open, even if «Слушать» was still playing

  draw();
  if(autoplay && !speak && audio.paused) audio.play().catch(() => {});
  return () => { if(io) io.disconnect(); sessStop(); document.removeEventListener('visibilitychange', onHide); if(sv){ sv.dispose(); sv = null; } disposed = true; cancelAnimationFrame(bRaf); clearInterval(iv); off(); closeSheet(); if(kar) kar.dispose(); swipes(true); };
});
