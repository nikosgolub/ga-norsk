// Exam probe (owner 1.12): can the Telegram webview record the microphone, and how well does the recognizer hear
// Norwegian? Opened only by the link t.me/ganorsk_app?startapp=mic (or ?mic in the URL). Not part of the course yet.
import { DIALOGS } from '../data/dialogs.js?v=7bf929a6c0';
import { register, back } from '../core/router.js?v=7bf929a6c0';
import { buzz, TG, inTelegram } from '../core/tg.js?v=7bf929a6c0';
import { micSupport, openMic, closeMic, record, transcribe } from '../exam/rec.js?v=7bf929a6c0';
import { score, scoreLines, stripSpeaker } from '../exam/score.js?v=7bf929a6c0';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LINES = DIALOGS.slice(0, 3).flatMap(d => d.lines.map(l => ({ no: stripSpeaker(l.no), ru: stripSpeaker(l.ru) })));
const PASS = 0.8;

register('mictest', app => {
  let k = 0, busy = false, handle = null, lastUrl = null;
  const sup = micSupport();
  app.innerHTML = '<div class="mt">' +
    '<div class="top"><button class="hb round" id="bk" aria-label="Назад"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button></div>' +
    '<h1 class="mt-h">Проба микрофона</h1>' +
    '<p class="mt-p">Скажи фразу вслух — система покажет, что услышала. Запись остановится сама, когда замолчишь.</p>' +
    '<div class="mt-card"><p class="mt-no" lang="nb" id="no"></p><p class="mt-ru" id="ru"></p></div>' +
    '<div class="mt-lvl" aria-hidden="true"><i id="lvl"></i></div>' +
    '<button class="mt-rec" id="rec">Записать</button>' +
    '<div class="mt-res" id="res" aria-live="polite"></div>' +
    '<div class="mt-row"><button class="mt-sec" id="again" hidden>Послушать себя</button><button class="mt-sec" id="nx">Другая фраза ›</button></div>' +
    '<h2 class="mt-h2">Встроенное распознавание</h2><p class="mt-p">То же самое, но распознаёт сам телефон (Apple), без нашего сервера. Скажи ту же фразу.</p>' +
    '<button class="mt-sec" id="apple">Сказать для телефона</button><div class="mt-res" id="ares" aria-live="polite"></div>' +
    '<h2 class="mt-h2">Сдать диалог целиком</h2><p class="mt-p" id="wdesc"></p><p class="mt-p">Проговори его за обоих, без остановок — по памяти или читая текст. Распознаёт телефон. Закончишь — нажми «Готово».</p>' +
    '<div class="mt-row"><button class="mt-sec" id="whole">Начать</button><button class="mt-sec" id="wtx">Показать текст</button><button class="mt-sec" id="wnx">Длинный диалог ›</button></div><div class="mt-txt" id="wtext" lang="nb" hidden></div>' +
    '<div class="mt-res" id="wres" aria-live="polite"></div>' +
    '<h2 class="mt-h2">Долгая запись</h2><p class="mt-p">Минута без касаний, как при сдаче диалога целиком. Положи телефон и говори что угодно — проверим, не погаснет ли экран и не оборвётся ли запись.</p>' +
    '<button class="mt-sec" id="long">Записать минуту</button><div class="mt-res" id="lres" aria-live="polite"></div>' +
    '<p class="mt-diag" id="diag"></p></div>';
  const $ = s => app.querySelector(s), lvl = $('#lvl'), res = $('#res'), btn = $('#rec');
  $('#diag').textContent = 'микрофон: ' + (sup.gum ? 'есть' : 'нет') + ' · звук: ' + (sup.audio ? 'есть' : 'нет') + ' · встроенное распознавание: ' + (sup.sr ? 'есть' : 'нет') +
    ' · ' + (inTelegram ? 'Telegram ' + (TG.version || '') + ' ' + (TG.platform || '') : 'браузер');
  const show = () => { $('#no').textContent = LINES[k].no; $('#ru').textContent = LINES[k].ru; res.innerHTML = ''; $('#again').hidden = true; };
  show();
  $('#bk').onclick = back;
  $('#nx').onclick = () => { if(busy) return; k = (k + 1) % LINES.length; buzz('tap'); show(); };
  $('#again').onclick = () => { if(lastUrl) new Audio(lastUrl).play().catch(() => {}); };
  // built-in recognizer (Apple on iOS) for comparison: nb-NO, best of 5 alternatives by score
  const ab = $('#apple'), ares = $('#ares');
  ab.onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SR){ ares.innerHTML = '<p class="mt-bad">Встроенного распознавания нет.</p>'; return; }
    if(busy) return; busy = true; closeMic(); ares.innerHTML = '';
    const r = new SR(); r.lang = 'nb-NO'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false;
    const t0 = performance.now(); let got = false;
    ab.textContent = 'Слушаю…';
    r.onresult = e => {
      got = true; const alts = [...e.results[0]].map(a => a.transcript);
      const best = alts.map(t => ({ t, s: score(LINES[k].no, t) })).sort((a, b) => b.s.pct - a.s.pct)[0], ok = best.s.pct >= PASS;
      buzz(ok ? 'win' : 'tap');
      ares.innerHTML = '<p class="mt-k">' + (ok ? 'Засчитано' : 'Не засчитано') + ' · ' + best.s.hit + ' из ' + best.s.total + ' слов</p>' +
        '<p class="mt-w" lang="nb">' + best.s.tokens.map(x => '<span class="' + (x.ok === false ? 'miss' : 'hit') + '">' + esc(x.t) + '</span>').join(' ') + '</p>' +
        '<p class="mt-heard">Телефон услышал: <span lang="nb">' + alts.map(t => '«' + esc(t) + '»').join(', ') + '</span></p>' +
        '<p class="mt-diag">ответ ' + ((performance.now() - t0) / 1000).toFixed(1) + ' с от нажатия</p>';
    };
    r.onerror = e => { ares.innerHTML = '<p class="mt-bad">Ошибка встроенного распознавания: ' + esc(e.error || e) + '</p>'; };
    r.onend = () => { busy = false; ab.textContent = 'Сказать для телефона'; if(!got && !ares.innerHTML) ares.innerHTML = '<p class="mt-bad">Телефон ничего не распознал.</p>'; };
    try{ r.start(); }catch(e){ busy = false; ab.textContent = 'Сказать для телефона'; ares.innerHTML = '<p class="mt-bad">Не запустилось: ' + esc(e.message || e) + '</p>'; }
  };
  // whole dialog 1 through the built-in recognizer: continuous, restarted whenever iOS ends a session (~1 min cap)
  const wb = $('#whole'), wres = $('#wres'), WD = [0, 29, 23]; let wi = 0, D1 = [];   // dialog 1, then the two longest (30: ~240 words, 24: ~215) for takes over a minute
  let wrec = null;
  const wt = $('#wtext');
  const wset = () => { const d = DIALOGS[WD[wi]]; D1 = d.lines.map(l => l.no); $('#wdesc').innerHTML = 'Диалог ' + (WD[wi] + 1) + ' · <span lang="nb">' + esc(d.title) + '</span> · ' + D1.length + ' реплик'; wt.innerHTML = D1.map(l => '<p>' + esc(l) + '</p>').join(''); wres.innerHTML = ''; };
  wset();
  $('#wnx').onclick = () => { if(busy) return; wi = (wi + 1) % WD.length; $('#wnx').textContent = wi === WD.length - 1 ? 'Диалог 1 ›' : 'Длинный диалог ›'; wset(); };
  $('#wtx').onclick = () => { wt.hidden = !wt.hidden; $('#wtx').textContent = wt.hidden ? 'Показать текст' : 'Скрыть текст'; };
  wb.onclick = () => {
    if(wrec){ wrec.stopAll(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SR){ wres.innerHTML = '<p class="mt-bad">Встроенного распознавания нет.</p>'; return; }
    if(busy) return; busy = true; closeMic(); wres.innerHTML = '';
    const parts = [], t0 = Date.now(); let restarts = 0, gap = 0, endAt = 0, stopping = false, err = '';
    const tick = setInterval(() => { wb.textContent = 'Готово · ' + Math.round((Date.now() - t0) / 1000) + ' с'; }, 500);
    const start = () => {
      const r = new SR(); r.lang = 'nb-NO'; r.continuous = true; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = e => { for(let i = e.resultIndex; i < e.results.length; i++) if(e.results[i].isFinal) parts.push(e.results[i][0].transcript); };
      r.onerror = e => { if(e.error !== 'no-speech' && e.error !== 'aborted') err = e.error; };
      r.onend = () => { if(stopping || err || Date.now() - t0 > 240000) return finish(); restarts++; endAt = Date.now(); try{ start(); }catch(e){ err = String(e.message || e); finish(); } };
      if(endAt) gap += Date.now() - endAt;
      wrec = { stopAll: () => { stopping = true; try{ r.stop(); }catch(e){ finish(); } } };
      r.start();
    };
    const finish = () => {
      if(!busy) return; busy = false; wrec = null; clearInterval(tick); wb.textContent = 'Начать';
      const heard = parts.join(' '), s = scoreLines(D1, heard), ok = s.pct >= PASS;
      buzz(ok ? 'win' : 'tap');
      wres.innerHTML = (err ? '<p class="mt-bad">Ошибка: ' + esc(err) + '</p>' : '') +
        '<p class="mt-k">' + Math.round(s.pct * 100) + ' % слов · ' + s.lines.filter(l => l.pct >= PASS).length + ' из ' + s.lines.length + ' реплик засчитано</p>' +
        s.lines.map(l => '<p class="mt-ln' + (l.pct >= PASS ? '' : ' bad') + '" lang="nb">' + l.tokens.map(x => '<span class="' + (x.ok === false ? 'miss' : 'hit') + '">' + esc(x.t) + '</span>').join(' ') + '</p>').join('') +
        '<p class="mt-heard">Телефон услышал: <span lang="nb">«' + esc(heard || '…') + '»</span></p>' +
        '<p class="mt-diag">' + Math.round((Date.now() - t0) / 1000) + ' с · перезапусков распознавания: ' + restarts + ' · пауз между ними: ' + (gap / 1000).toFixed(1) + ' с</p>';
    };
    try{ start(); }catch(e){ err = String(e.message || e); finish(); }
  };
  // long take: does the mic survive 60 s hands-off (iPhone auto-lock)? recorded seconds vs wall-clock seconds
  const lb = $('#long'), lres = $('#lres');
  lb.onclick = async () => {
    if(handle){ handle.stop(); return; }
    if(busy) return; busy = true; lres.innerHTML = '';
    try{ await openMic(); }catch(e){ busy = false; lres.innerHTML = '<p class="mt-bad">Микрофон не открылся: ' + esc(e.name || e.message || e) + '</p>'; return; }
    let wake = 'нет API', lock = null;
    try{ if(navigator.wakeLock){ lock = await navigator.wakeLock.request('screen'); wake = 'включено'; } }catch(e){ wake = 'отказ (' + esc(e.name || e) + ')'; }
    const t0 = Date.now(), tick = setInterval(() => { lb.textContent = 'Стоп · ' + Math.round((Date.now() - t0) / 1000) + ' с'; }, 500);
    let hidden = 0; const vis = () => { if(document.hidden) hidden++; }; document.addEventListener('visibilitychange', vis);
    handle = record({ maxMs: 60000, silenceMs: 1e9, waitMs: 1e9, onLevel: v => { lvl.style.transform = 'scaleX(' + v.toFixed(3) + ')'; } });
    const r = await handle.done; handle = null; clearInterval(tick); document.removeEventListener('visibilitychange', vis);
    try{ if(lock) lock.release(); }catch(e){}
    lvl.style.transform = 'scaleX(0)'; lb.textContent = 'Записать минуту'; busy = false;
    const wall = (Date.now() - t0) / 1000, full = r.sec >= wall - 2;
    if(lastUrl) URL.revokeObjectURL(lastUrl); lastUrl = URL.createObjectURL(r.wav); $('#again').hidden = false;
    lres.innerHTML = '<p class="mt-k">' + (full ? 'Запись не прерывалась' : 'Запись прерывалась') + '</p>' +
      '<p class="mt-diag">записано ' + r.sec.toFixed(1) + ' с из ' + wall.toFixed(1) + ' с · экран не гаснет: ' + wake + ' · уходило в фон: ' + hidden + ' раз</p>';
  };
  btn.onclick = async () => {
    if(handle){ handle.stop(); return; }
    if(busy) return;
    if(!sup.gum){ res.innerHTML = '<p class="mt-bad">В этом окне нет доступа к микрофону.</p>'; return; }
    busy = true; res.innerHTML = '';
    try{ await openMic(); }
    catch(e){ busy = false; res.innerHTML = '<p class="mt-bad">Микрофон не открылся: ' + esc(e.name || e.message || e) + '</p>'; return; }
    buzz('tap'); btn.textContent = 'Стоп'; btn.classList.add('on');
    handle = record({ onLevel: v => { lvl.style.transform = 'scaleX(' + v.toFixed(3) + ')'; } });
    const r = await handle.done; handle = null;
    btn.classList.remove('on'); lvl.style.transform = 'scaleX(0)';
    if(lastUrl) URL.revokeObjectURL(lastUrl); lastUrl = URL.createObjectURL(r.wav); $('#again').hidden = false;
    if(r.dead){ busy = false; btn.textContent = 'Записать'; res.innerHTML = '<p class="mt-bad">Микрофон открылся, но звук не поступает.</p>'; return; }
    if(!r.speech){ busy = false; btn.textContent = 'Записать'; res.innerHTML = '<p class="mt-bad">Не слышно голоса. Говори ближе к телефону.</p>'; return; }
    btn.textContent = 'Распознаю…';
    try{
      const t = await transcribe(r.wav), s = score(LINES[k].no, t.text), ok = s.pct >= PASS;
      buzz(ok ? 'win' : 'tap');
      res.innerHTML = '<p class="mt-k">' + (ok ? 'Засчитано' : 'Не засчитано') + ' · ' + s.hit + ' из ' + s.total + ' слов</p>' +
        '<p class="mt-w" lang="nb">' + s.tokens.map(x => '<span class="' + (x.ok === false ? 'miss' : 'hit') + '">' + esc(x.t) + '</span>').join(' ') + '</p>' +
        '<p class="mt-heard">Система услышала: <span lang="nb">«' + esc(t.text || '…') + '»</span></p>' +
        '<p class="mt-diag">запись ' + r.sec.toFixed(1) + ' с · ответ сервера ' + (t.ms / 1000).toFixed(1) + ' с</p>';
    }catch(e){
      res.innerHTML = '<p class="mt-bad">Сервер распознавания не ответил: ' + esc(e.message || e) + '</p>';
    }
    busy = false; btn.textContent = 'Записать';
  };
  return () => { if(handle) handle.stop(); };
});
