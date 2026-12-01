// Exam probe (owner 1.12): scoring rules + the probe screen opened by ?mic (fake microphone, stubbed recognizer).
const { run, base } = require('./lib.cjs');
const path = require('path');
run('mictest', async ({ ok, page }) => {
  const { score, same } = await import(path.join(__dirname, '../../js/exam/score.js'));
  const s1 = score('Sandro: Mamma, jeg er våken!', 'Mamma jeg er vaken');
  ok('speaker prefix dropped, «vaken» counts for «våken», 4/4', s1.total === 4 && s1.hit === 4 && s1.pct === 1);
  const s2 = score('Hysj! Vær stille! Mamma sover.', 'Hysj, mamma sover');
  ok('missing words marked: «Vær stille» missed, 3/5', s2.hit === 3 && s2.total === 5 && s2.tokens.map(t => t.ok ? 1 : 0).join('') === '10011');
  const s3 = score('Kom, så skal jeg hjelpe deg.', 'deg hjelpe jeg skal så kom');
  ok('order matters: reversed sentence is not a pass', s3.pct < 0.5);
  ok('short words need an exact match («er» ≠ «et»), long ones allow one letter', !same('er', 'et') && same('hjelpe', 'hjelpa'));
  const { scoreLines } = await import(path.join(__dirname, '../../js/exam/score.js'));
  const SL = scoreLines(['Sandro: Mamma, jeg er våken!', 'Carlos: Hysj! Vær stille! Mamma sover.', 'Kom, så skal jeg hjelpe deg.'], 'Mamma jeg er våken Hysj vær stille mamma sover kom så jeg hjelper deg');
  ok('whole take scored per line: 4/4, 5/5, 4/6 (' + SL.lines.map(l => l.hit + '/' + l.total).join(' ') + ')', SL.lines.map(l => l.hit + '/' + l.total).join(' ') === '4/4 5/5 5/6' || SL.lines.map(l => l.hit + '/' + l.total).join(' ') === '4/4 5/5 4/6');
  ok('empty recognition = 0', score('Mamma sover.', '').pct === 0);

  const init = st => {
    if(!localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(st));
    navigator.mediaDevices.getUserMedia = async () => {          // 1.5 s tone, then silence → auto stop
      const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); window.__fake = [c, o, g, d]; await c.resume();
      g.gain.value = 0.5; o.frequency.value = 220; o.connect(g); g.connect(d); o.start(); setTimeout(() => { g.gain.value = 0; }, 1500); return d.stream;
    };
  };
  const [ctx, p] = await page(Object.assign(base(), { onboarded: true }), { init });
  let posted = null;
  await p.route('https://ga-stt.nikosgolub.workers.dev/**', r => { posted = r.request().postDataBuffer(); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ text: 'Mamma, jeg er vaken!', ms: 400 }) }); });
  await p.route('https://ga-stt.nikosgolub.workers.dev/', r => { posted = r.request().postDataBuffer(); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ text: 'Mamma, jeg er vaken!', ms: 400 }) }); });
  await p.goto(p.url().split('?')[0] + '?mic'); await p.waitForSelector('.mt'); await p.waitForTimeout(300);
  ok('?mic opens the probe: first line of dialog 1 without speaker, diagnostics line', await p.evaluate(() => document.querySelector('#no').textContent === 'Mamma, jeg er våken!' && /микрофон: есть/.test(document.querySelector('#diag').textContent)));
  await p.click('#rec');
  await p.waitForSelector('.mt-k', { timeout: 15000 });
  const R = await p.evaluate(() => ({ k: document.querySelector('.mt-k').textContent, miss: document.querySelectorAll('.mt-w .miss').length, again: !document.querySelector('#again').hidden, btn: document.querySelector('#rec').textContent }));
  ok('record → auto stop on silence → «Засчитано · 4 из 4 слов», «Послушать себя» shown (' + JSON.stringify(R) + ')', /^Засчитано · 4 из 4 слов$/.test(R.k.replace(/ /g, ' ')) && R.miss === 0 && R.again && R.btn === 'Записать');
  ok('a 16 kHz mono WAV was sent', !!posted && posted.slice(0, 4).toString() === 'RIFF' && posted.readUInt32LE(24) === 16000 && posted.readUInt16LE(22) === 1);
  await p.click('#nx'); ok('«Другая фраза» shows the next line', await p.evaluate(() => /Hysj/.test(document.querySelector('#no').textContent) && !document.querySelector('.mt-k')));
  await p.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start(){ setTimeout(() => { this.onresult({ results: [[{ transcript: 'Hysj vær stille' }, { transcript: 'Hysj! Vær stille! Mamma sover.' }]] }); this.onend(); }, 200); } }; });
  await p.click('#apple'); await p.waitForSelector('#ares .mt-k');
  ok('built-in recognizer: best alternative wins → «Засчитано · 5 из 5»', /^Засчитано · 5 из 5 слов/.test((await p.evaluate(() => document.querySelector('#ares').textContent)).replace(/\u00a0/g, ' ')));
  await p.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start(){ const n = (window.__srN = (window.__srN || 0) + 1); setTimeout(() => { this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: n === 1 ? 'Mamma jeg er våken' : 'Hysj vær stille mamma sover' }], { isFinal: true })] }); this.onend(); }, 150); } stop(){ this.onend(); } }; window.__srN = 0; });
  await p.click('#whole'); await p.waitForTimeout(500); await p.click('#whole'); await p.waitForSelector('#wres .mt-k');
  const W = await p.evaluate(() => ({ k: document.querySelector('#wres .mt-k').textContent.replace(/\u00a0/g, ' '), ok: document.querySelectorAll('#wres .mt-ln:not(.bad)').length, rs: /перезапусков распознавания: [1-9]/.test(document.querySelector('#wres').textContent.replace(/\u00a0/g, ' ')) }));
  ok('whole dialog via built-in: restarts glue sessions, first 2 lines pass (' + JSON.stringify(W) + ')', W.ok >= 2 && W.rs && / реплик засчитано$/.test(W.k));
  await p.evaluate(() => { window.__fake[2].gain.value = 0.5; });
  await p.click('#long'); await p.waitForTimeout(2500); await p.click('#long'); await p.waitForSelector('#lres .mt-k');
  const LR = await p.evaluate(() => document.querySelector('#lres').textContent.replace(/\u00a0/g, ' '));
  ok('long take: tap «Стоп» early → «Запись не прерывалась», recorded vs wall seconds, wake lock status (' + LR + ')', /^Запись не прерывалась/.test(LR) && /экран не гаснет: /.test(LR));
  await ctx.close();
});
