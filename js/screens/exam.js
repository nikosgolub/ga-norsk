// Exam «Сдай диалог» (design-review/2026-12-01-hub/EXAM-SPEC.md, owner 1.12): the whole dialog from memory in one take, both speakers,
// no text on screen; scored per line (≥ 80 % of words or ≤ 1 missed word); only failed lines are retried, one at a time, with the
// previous line as an audible cue and the Russian translation of the target line. All lines passed → the dialog is «пройден».
// Phases inside one screen: start → live → (checking, fallback engine only) → result → retry → result.
import { DIALOGS } from '../data/dialogs.js?v=f1f1044eb8';
import { register, back, trapBack } from '../core/router.js?v=f1f1044eb8';
import { L } from '../core/i18n.js?v=f1f1044eb8';
import { buzz, TG, inTelegram } from '../core/tg.js?v=f1f1044eb8';
import { BUILD } from '../core/build.js?v=f1f1044eb8';
import { addTime, examOf, saveExam } from '../core/path.js?v=f1f1044eb8';
import { playing, toggle } from '../core/player.js?v=f1f1044eb8';
import { confetti } from '../features/confetti.js?v=f1f1044eb8';
import { score, scoreLines, stripSpeaker, passes, missIdx } from '../exam/score.js?v=f1f1044eb8';
import { engine, take, once, micDenied } from '../exam/live.js?v=f1f1044eb8';
import { emojisFor } from '../features/emoji.js?v=f1f1044eb8';
import { clean } from '../features/lookup.js?v=f1f1044eb8';
import { dnum } from './path.js?v=f1f1044eb8';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SV = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const BACK = '<svg width="24" height="24" ' + SV + '><path d="m15 18-6-6 6-6"/></svg>';
const MIC = '<svg width="34" height="34" ' + SV + '><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const OK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
// «за Карлоса»: accusative of every speaker name in the course (Russian translation of the line prefix); a name not here → «за обоих участников»
const ACC = { 'Сандро': 'Сандро', 'Карлос': 'Карлоса', 'Франко': 'Франко', 'Индира': 'Индиру', 'Свайн': 'Свайна', 'Грета': 'Грету', 'Панос': 'Паноса', 'Сара': 'Сару',
  'Рольф': 'Рольфа', 'Йорунн': 'Йорунн', 'Анна': 'Анну', 'Официант': 'официанта', 'Джон': 'Джона', 'Лаура': 'Лауру', 'Пер': 'Пера', 'Кари': 'Кари', 'Лассе': 'Лассе',
  'Марит': 'Марит', 'Кирстен': 'Кирстен', 'Хасан': 'Хасана', 'Лариса': 'Ларису', 'Полицейский': 'полицейского', 'Финн': 'Финна', 'Уве': 'Уве', 'Ранди': 'Ранди',
  'Стайн': 'Стайна', 'Мартин': 'Мартина', 'Анита': 'Аниту', 'Силье': 'Силье', 'Дедушка': 'дедушку', 'Марьям': 'Марьям', 'Усман': 'Усмана' };
export const replN = n => { const k = n % 10, h = n % 100; return n + ' ' + L(h >= 11 && h <= 14 ? 'реплик' : k === 1 ? 'реплику' : k >= 2 && k <= 4 ? 'реплики' : 'реплик', n === 1 ? 'line' : 'lines'); };
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const reduced = () => { try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };

register('exam', (app, { i }) => {
  const d = DIALOGS[i], N = d.lines.length, LINES = d.lines.map(l => l.no);
  const PFX = /^([^:]{1,24}):/;
  const who = k => { for(let x = k; x >= 0; x--){ const m = PFX.exec(d.lines[x].no); if(m) return x; } return -1; };   // line index that names the speaker of line k
  const nb = k => { const x = who(k); return x < 0 ? '' : PFX.exec(d.lines[x].no)[1]; };
  const ru = k => { const x = who(k); const m = x < 0 ? null : PFX.exec(d.lines[x].ru); return m ? m[1] : ''; };
  const SPK = LINES.map((_, k) => nb(k)).filter((n, k, a) => n && a.indexOf(n) === k);
  const col = n => Math.min(SPK.indexOf(n) + 1, 3);
  const chip = k => nb(k) ? '<span class="kl-who s' + col(nb(k)) + '" lang="nb">' + esc(nb(k)) + '</span>' : '';
  const accOf = k => ACC[ru(k)] || '';
  const forAll = () => {
    const firsts = SPK.map(n => LINES.findIndex((_, k) => nb(k) === n)), acc = firsts.map(accOf);
    if(SPK.length < 2) return '';
    if(acc.some(a => !a)) return L(SPK.length === 2 ? ', за обоих участников' : ', за всех участников', ', for every speaker');
    return L(', за ' + acc.slice(0, -1).join(', за ') + ' и за ' + acc[acc.length - 1], ', for ' + SPK.join(' and '));
  };
  const tokensOf = k => stripSpeaker(LINES[k]).split(/\s+/).filter(Boolean);
  const lineHTML = (k, miss) => { const ts = tokensOf(k), es = emojisFor(ts.map(clean)); return ts.map((t, x) => {
    const m = /^(.*?)([.,!?:;…»"]*)$/.exec(t), em = es[x] ? '<span class="kem" aria-hidden="true">' + esc(es[x]) + '</span>' : '';   // own emoji (EMOJI-SPEC §3)
    let w = miss && miss.includes(x) && m[1] ? '<span class="ex-m">' + esc(m[1]) + '</span>' + em + esc(m[2]) : esc(m[1]) + em + esc(m[2]);
    if(em) w = '<span class="kwn">' + w + '</span>';
    return w + (/^\p{L}$/u.test(m[1]) ? '\u00a0' : ' ');         // «å hjelpe», «i vann» never split (AD exam review 7)
  }).join('').trim(); };

  let phase = 'start', one = null, rec = null, tick = 0, lock = null, cue = null, timing = null, disposed = false, lvl = 0, raf = 0;
  if(playing()) toggle();                                       // the exam needs silence: pause the dialog audio
  fetch('audio/' + d.id + '.json?v=' + BUILD).then(r => (r.ok ? r.json() : null)).catch(() => null).then(t => { timing = t; });
  let wakeOk = false;
  try{ if(navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; wakeOk = true; const n = app.querySelector('#wnote'); if(n) n.remove(); }).catch(() => {}); }catch(e){}

  const head = info => '<div class="ex-top"><button class="hb round ex-bk" id="bk" aria-label="' + L('Назад', 'Back') + '">' + BACK + '</button><p class="ex-info">' + info + '</p><span class="ex-sp"></span></div>';
  const examInfo = () => '<b>' + L('Экзамен', 'Exam') + '</b> · ' + dnum(i);
  const micBtn = (live, label) => '<button class="ex-mic' + (live ? ' live' : '') + '" id="mic" aria-label="' + label + '"><i class="ex-r1"></i><i class="ex-r2"></i>' + MIC + '</button>';
  const micInd = () => '<div class="ex-mic live" aria-hidden="true"><i class="ex-r1"></i><i class="ex-r2"></i>' + MIC + '</div>';   // during the take the mic only shows that it listens; «Готово» is the one action
  // Telegram's own close (swipe down / ✕) asks first while something is being recorded (AD exam review 13)
  const guardClose = on => { try{ if(inTelegram && TG.isVersionAtLeast('6.2')) on ? TG.enableClosingConfirmation() : TG.disableClosingConfirmation(); }catch(e){} };
  const $ = s => app.querySelector(s);
  const bindBack = () => { const b = $('#bk'); if(b) b.onclick = back; };
  // mic rings follow the voice (live text events); static with reduced motion
  const pulse = () => { lvl = 1; };
  const loop = () => { if(disposed) return; lvl *= 0.9; const m = $('.ex-mic.live'); if(m && !reduced()) m.style.setProperty('--lv', lvl.toFixed(3)); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  const countTime = sec => { if(sec > 0) addTime(d.id, 's', Math.round(sec)); };   // the exam counts as «Говорить» time (EXAM-SPEC §0)

  // ── start ──
  function start(){
    phase = 'start';
    app.innerHTML = '<div class="ex">' + head(examInfo()) +
      '<h1 class="ex-h">' + L('Скажи диалог целиком', 'Say the whole dialogue') + '</h1>' +
      '<p class="ex-lead">' + L('По памяти', 'From memory') + forAll() + L('. Не останавливайся, если собьёшься: просто переходи к следующей реплике.', '. Don\'t stop if you slip: just go on to the next line.') + '</p>' +
      '<div class="ex-note">' + L('Проверим каждую реплику отдельно. Пересдавать придётся только\u00a0те, что не прошли.', 'Every line is checked on its own. You only retake the ones that fail.') + '</div>' +
      (wakeOk ? '' : '<div class="ex-note" id="wnote">' + L('Положи телефон рядом и не блокируй экран, пока говоришь.', 'Put the phone next to you and don\'t lock the screen while you speak.') + '</div>') +
      '<div class="ex-fill"></div>' + micBtn(false, L('Начать', 'Start')) +
      '<p class="ex-cap" id="cap">' + (engine() ? L('Нажми и начинай', 'Tap and start') : L('В этом окне нет доступа к микрофону', 'No microphone access in this window')) + '</p></div>';
    bindBack();
    $('#mic').onclick = () => { if(engine()){ buzz('tap'); live(); } };
  }

  // ── live take ──
  function live(){
    phase = 'live';
    const builtin = engine() === 'builtin', t0 = Date.now();
    let k = 0, lastChange = Date.now(), finishing = false;
    app.innerHTML = '<div class="ex">' + head(examInfo()) +
      '<p class="ex-timer" id="tm" role="timer">0:00</p>' +
      (builtin ? '<p class="ex-k" id="kk"></p>' : '<p class="ex-k">' + L('Говори весь диалог, потом нажми «Готово»', 'Say the whole dialogue, then tap «Done»') + '</p>') +
      '<div class="ex-dots" id="dots" aria-hidden="true">' + LINES.map(() => '<i></i>').join('') + '</div>' +
      (builtin ? '<div class="ex-now" id="now"></div>' : '') +
      '<div class="ex-fill"></div>' + micInd() + '<p class="ex-cap">' + L('Слушаю', 'Listening') + '</p><div class="ex-fill"></div>' +
      '<button class="ex-btn" id="done">' + L('Готово', 'Done') + '</button></div>';
    bindBack();
    const draw = () => {
      if(!builtin) return;
      const kk = $('#kk'), now = $('#now'); if(!kk) return;
      kk.textContent = L('Реплика ', 'Line ') + Math.min(k + 1, N) + L(' из ', ' of ') + N;
      $('#dots').querySelectorAll('i').forEach((x, n) => { x.className = n < k ? 'on' : n === k ? 'now' : ''; });
      const c = Math.min(k, N - 1); now.innerHTML = nb(c) ? chip(c) + '<p>' + L('сейчас говорит', 'is speaking') + '</p>' : '';
    };
    draw();
    const onText = heard => {
      const s = scoreLines(LINES, heard); let j = -1;
      s.lines.forEach((l, n) => { if(l.hit > 0) j = n; });
      const nk = j < 0 ? 0 : passes(s.lines[j]) ? j + 1 : j;
      if(nk !== k){ k = Math.max(k, nk); draw(); }               // never step back (a late correction of the recognizer)
      lastChange = Date.now();
    };
    rec = take({ onText, onLevel: pulse });
    const end = async () => {
      if(finishing) return; finishing = true; clearInterval(tick); guardClose(false);
      if(!builtin) checking();
      const r = await rec.stop(); rec = null;
      if(disposed) return;
      countTime(r.sec);
      result(r);
    };
    tick = setInterval(() => {
      const t = $('#tm'); if(t) t.textContent = mmss((Date.now() - t0) / 1000);
      if(builtin && k >= N && Date.now() - lastChange > 3000) end();   // the last line is in and 3 s of silence followed
    }, 250);
    $('#done').onclick = () => { buzz('tap'); end(); };
    guardClose(true);
    trapBack(() => { if(phase !== 'live') return false; confirmExit(); return true; });
  }
  function confirmExit(){
    if($('.ex-cf')) return;
    const w = document.createElement('div'); w.className = 'ex-cf';
    w.innerHTML = '<div class="ex-cf-b" role="alertdialog" aria-label="' + L('Прервать экзамен?', 'Stop the exam?') + '"><p class="ex-cf-t">' + L('Прервать экзамен?', 'Stop the exam?') + '</p><p class="ex-cf-s">' + L('Сказанное не сохранится', 'What you said won\'t be saved') + '</p>' +
      '<div class="ex-cf-r"><button class="ex-link" id="cfq">' + L('Прервать', 'Stop') + '</button><button class="ex-btn" id="cfc">' + L('Продолжить', 'Continue') + '</button></div></div>';
    app.appendChild(w);
    w.querySelector('#cfc').onclick = () => w.remove();
    w.querySelector('#cfq').onclick = () => { phase = 'quit'; clearInterval(tick); guardClose(false); if(rec){ rec.stop(); rec = null; } back(); };
  }
  function checking(){
    phase = 'checking';
    app.innerHTML = '<div class="ex">' + head(examInfo()) + '<div class="ex-fill"></div><p class="ex-k">' + L('Проверяю…', 'Checking…') + '</p><div class="ex-fill"></div></div>';
    bindBack();
  }

  // ── result ──
  // r: a fresh take ({ heard, err }) or null = show the saved state (a partially passed exam reopened from the hub)
  function result(r){
    phase = 'result';
    let miss = {};
    if(r){
      if(!r.heard){ return nothing(r.err); }
      const s = scoreLines(LINES, r.heard), res = {};
      s.lines.forEach((l, k) => { res[k] = { pass: passes(l), miss: missIdx(l) }; });
      if(saveExam(d.id, N, res)) return win();
      LINES.forEach((_, k) => { if(!res[k].pass) miss[k] = res[k].miss; });
    }
    const e = examOf(d.id);
    if(!r) miss = e.miss || {};
    const ok = k => !!e.lines[k], good = LINES.filter((_, k) => ok(k)).length, left = N - good;
    const anyRed = LINES.some((_, k) => !ok(k) && miss[k] && miss[k].length);
    app.innerHTML = '<div class="ex ex-res">' + head(examInfo()) +
      '<p class="ex-score"><b>' + good + L(' из ', ' of ') + N + '</b><span>' + L('реплик прошли', 'lines passed') + '</span></p>' +
      (anyRed ? '<p class="ex-cap l">' + L('Красным слова, которые не услышали', 'In red: words that weren\'t heard') + '</p>' : '') +
      '<div class="ex-lines">' + LINES.map((_, k) => '<div class="ex-ln' + (ok(k) ? '' : ' bad') + '"><span class="ex-st">' + (ok(k) ? OK : '!') + '</span><p lang="nb">' + lineHTML(k, ok(k) ? null : miss[k] || []) + '</p></div>').join('') + '</div>' +
      '<div class="ex-foot"><button class="ex-btn" id="re">' + L('Пересдать ', 'Retake ') + replN(left) + '</button>' +
      (r ? '' : '<button class="ex-link" id="whole">' + L('Сказать весь диалог заново', 'Say the whole dialogue again') + '</button>') + '</div></div>';
    bindBack();
    $('#re').onclick = () => { buzz('tap'); retry(LINES.map((_, k) => k).filter(k => !ok(k)), 0); };
    const w = $('#whole'); if(w) w.onclick = () => { buzz('tap'); start(); };
  }
  function nothing(err){
    const denied = micDenied(err);
    app.innerHTML = '<div class="ex">' + head(examInfo()) + '<div class="ex-fill"></div>' +
      '<p class="ex-h c">' + L('Не услышали тебя', 'We didn\'t hear you') + '</p>' +
      '<p class="ex-lead c">' + (denied ? L('Разреши доступ к микрофону для Telegram в настройках телефона и попробуй ещё раз.', 'Allow microphone access for Telegram in the phone settings and try again.') : L('Проверь микрофон и попробуй ещё раз.', 'Check the microphone and try again.')) + '</p>' +
      '<div class="ex-fill"></div><button class="ex-btn" id="again">' + L('Ещё раз', 'Try again') + '</button></div>';
    bindBack();
    $('#again').onclick = () => { buzz('tap'); start(); };
  }
  function win(){
    phase = 'won'; buzz('win'); confetti(false);
    back();                                                    // the hub now says «Диалог пройден» and offers the next dialogue
  }

  // ── retry: one failed line at a time ──
  function retry(queue, x){
    if(x >= queue.length) return result(null);
    phase = 'retry';
    const k = queue[x], failed = new Set(queue), cueK = k > 0 && !failed.has(k - 1) ? k - 1 : -1;
    const span = () => { const l = timing && timing.l[cueK]; return l && l.w && l.w.length ? [l.w[0][1], l.w[l.w.length - 1][2]] : null; };
    const hasCue = cueK >= 0 && !!span();
    const acc = accOf(k);
    app.innerHTML = '<div class="ex">' + head('<b>' + L('Пересдача', 'Retake') + '</b> · ' + (x + 1) + L(' из ', ' of ') + queue.length) +
      (hasCue ? '<p class="ex-cap l t">' + L('Перед твоей репликой звучит:', 'Before your line you hear:') + '</p>' +
        '<button class="ex-cue" id="cue"><span class="ex-pb">' + PLAY + '</span><span class="ex-cue-t">' + chip(cueK) + '<span lang="nb">' + esc(stripSpeaker(LINES[cueK])) + '</span></span></button>' : '') +
      '<p class="ex-cap l t">' + (acc ? L('Теперь ты, за ' + acc + ':', 'Now you, as ' + nb(k) + ':') : L('Теперь ты:', 'Now you:')) + '</p>' +
      '<p class="ex-ru">' + esc(stripSpeaker(d.lines[k].ru)) + '</p>' +
      '<p class="ex-nb" id="nbt" lang="nb" hidden></p><p class="ex-verdict" id="vd" aria-live="polite"></p>' +
      '<div class="ex-fill"></div>' + micBtn(false, L('Говорить', 'Speak')) + '<p class="ex-cap" id="cap"></p><div class="ex-fill"></div>' +
      '<div class="ex-foot" id="acts"><button class="ex-hint" id="hint">' + L('Подсказка', 'Hint') + '</button></div></div>';
    bindBack();
    let listening = null, hinted = false;
    const cap = $('#cap'), mic = $('#mic'), nbt = $('#nbt');
    const showNb = mi => { nbt.innerHTML = lineHTML(k, mi); nbt.hidden = false; };
    const hint = () => { hinted = true; showNb(null); const h = $('#hint'); if(h) h.remove(); };
    $('#hint').onclick = () => { buzz('tap'); hint(); };
    const listen = () => {
      if(listening || disposed || phase !== 'retry') return;
      stopCue(); mic.classList.remove('wait'); mic.disabled = false; mic.classList.add('live'); cap.textContent = L('Говори', 'Speak'); $('#vd').textContent = '';
      buzz('tap'); guardClose(true);
      listening = one = once({ onLevel: pulse });
      listening.done.then(r => {
        listening = one = null; if(disposed || phase !== 'retry') return;
        mic.classList.remove('live'); countTime(r.sec); guardClose(false);
        if(!r.heard){ cap.textContent = micDenied(r.err) ? L('Нет доступа к микрофону', 'No microphone access') : L('Не услышали. Нажми и скажи ещё раз', 'Didn\'t hear you. Tap and say it again'); return; }
        const s = score(LINES[k], r.heard);
        if(passes(s)){
          saveExam(d.id, N, { [k]: { pass: true, miss: [] } });
          buzz('win'); cap.textContent = ''; $('#vd').innerHTML = '<span class="ex-st ok">' + OK + '</span>' + L('Засчитано', 'Passed');
          if(examOf(d.id).passed) return setTimeout(() => { if(!disposed) win(); }, 900);
          return setTimeout(() => { if(!disposed && phase === 'retry') retry(queue, x + 1); }, 900);
        }
        saveExam(d.id, N, { [k]: { pass: false, miss: missIdx(s) } });
        buzz('tap'); cap.textContent = ''; showNb(missIdx(s)); mic.hidden = true; const h = $('#hint'); if(h) h.remove();   // «Ещё раз» is the one action (AD round 2)
        $('#acts').innerHTML = '<button class="ex-btn" id="again">' + L('Ещё раз', 'Again') + '</button>' + '<button class="ex-link" id="skip">' + L('Дальше', 'Next') + '</button>';
        $('#again').onclick = () => { buzz('tap'); $('#acts').innerHTML = ''; mic.hidden = false; if(!hinted) nbt.hidden = true; playCue(); };
        $('#skip').onclick = () => { buzz('tap'); retry(queue, x + 1); };
      });
    };
    mic.onclick = () => { if(listening){ listening.stop(); return; } listen(); };
    // cue: the previous line from the dialogue audio, once on open; the mic starts when it ends
    function playCue(){
      const sp = hasCue && span();
      if(!sp) return listen();
      stopCue();
      const a = new Audio('audio/' + d.file); cue = a; mic.classList.add('wait'); mic.disabled = true;
      const ends = () => { if(cue !== a) return; stopCue(); listen(); };
      const go = () => { try{ a.currentTime = Math.max(0, sp[0] - 0.05); }catch(e){} a.play().then(() => { setTimeout(ends, (sp[1] - sp[0] + 0.25) * 1000); }).catch(() => { if(cue !== a) return; stopCue(); mic.classList.remove('wait'); mic.disabled = false; cap.textContent = L('Нажми на микрофон и говори', 'Tap the mic and speak'); }); };
      a.addEventListener('loadedmetadata', go, { once: true }); a.preload = 'auto'; a.load();
      cap.textContent = L('Слушай', 'Listen');
    }
    const cb = $('#cue'); if(cb) cb.onclick = () => { if(listening){ listening.stop(); } buzz('tap'); playCue(); };
    if(hasCue) playCue(); else setTimeout(listen, 300);
  }
  function stopCue(){ if(cue){ const a = cue; cue = null; try{ a.pause(); a.removeAttribute('src'); a.load(); }catch(e){} } }

  const e0 = examOf(d.id);
  if(!e0.passed && e0.n === N) result(null); else start();
  return () => {
    disposed = true; cancelAnimationFrame(raf); clearInterval(tick); stopCue();
    if(rec){ rec.stop(); rec = null; }
    if(one){ one.stop(); one = null; }
    guardClose(false);
    try{ if(lock) lock.release(); }catch(e){}
  };
});
