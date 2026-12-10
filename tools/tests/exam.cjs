// Exam «Сдай диалог» (EXAM-SPEC.md): hub status line + exam card; start screen; live take with a fake built-in recognizer
// (window.__say = queue of transcripts, one per recognition session); result 8/10 with red words; Back → in-page confirm;
// retry of the two failed lines (cue + Russian translation, «Подсказка»); all passed → hub «Диалог пройден», stage done.
const { run, dk, base, SIZES, SCHEMES } = require('./lib.cjs');
const N = s => String(s).replace(/ /g, ' ');
const FAKE = s => {
  if(s && s.__nowake) Object.defineProperty(Navigator.prototype, 'wakeLock', { get: () => undefined, configurable: true });   // a webview without keep-awake
  if(s && !localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(s));
  window.__say = []; window.__sessions = 0;
  class FakeSR {
    start(){ window.__sessions++; const t = window.__say.shift() || ''; this.on = true;
      if(t === '__end'){ setTimeout(() => { this.on = false; this.onend && this.onend(); }, 50); return; }   // iOS: session ends at once right after the cue audio
      if(t) setTimeout(() => { if(!this.on) return; const r = [{ 0: { transcript: t }, isFinal: true, length: 1 }]; this.onresult && this.onresult({ resultIndex: 0, results: r }); }, 150); }
    stop(){ if(!this.on) return; this.on = false; setTimeout(() => this.onend && this.onend(), 30); }
    abort(){ this.stop(); }
  }
  window.webkitSpeechRecognition = window.SpeechRecognition = FakeSR;   // Chrome has its own SpeechRecognition: replace both
};
// dialog 1 said with «tapper», «vaske», «selv» missing in line 4 and «pleier jo» missing in line 8
const TAKE = 'Mamma, jeg er våken! Hysj! Vær stille! Mamma sover. Kom, så skal jeg hjelpe deg. Jeg i vann, så kan du deg. Jeg må kle på meg og lage frokost. ' +
  'Vi vekker mamma når jeg er ferdig. Jeg kan ikke vaske meg selv. Mamma alltid å hjelpe meg. Jeg synes at du skal lære å vaske deg selv. Ellers må du vente. Jeg har ikke tid til å hjelpe deg nå.';
const ST = sec => Object.assign(base(), { days: { [dk()]: { l: 300, f: 0, s: 0 } }, path: { '01nor': { stage: 'speak', sec: { l: 400, f: 100, s: sec }, heard: [], rec: {}, last: 'speak', at: 1 } } });
run('exam', async ({ ok, page }) => {
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w, full = w === 393;
    const [ctx, p] = await page(ST(60), { scheme, w, h, init: FAKE });
    await p.waitForSelector('#go'); await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.waitForTimeout(300);
    const H = await p.evaluate(() => ({ ex: document.querySelector('.hub-ex').textContent, sec: [...document.querySelectorAll('.hub-sec')].map(x => x.textContent).join('|'),
      tasks: [...document.querySelectorAll('.hb-task')].map(t => t.dataset.task + ':' + (t.querySelector('.hub-pill') ? t.querySelector('.hub-pill').textContent : 'chev') + (t.classList.contains('rec') ? '+rec' : '')).join(' ') }));
    ok(T + ': hub status «Экзамен впереди», sections Занятия | Экзамен | Дополнительно', N(H.ex) === 'Экзамен впереди' && H.sec === 'Занятия|Экзамен|Дополнительно');
    ok(T + ': time in Говорить → the exam card is recommended «Начать», tasks plain (' + H.tasks + ')', H.tasks === 'listen:chev follow:chev speak:chev exam:Начать+rec words:chev chips:chev');
    await p.click('[data-task="exam"]'); await p.waitForSelector('.ex #mic'); await p.waitForTimeout(300);
    const S = await p.evaluate(() => ({ info: document.querySelector('.ex-info').textContent, h: document.querySelector('.ex-h').textContent, lead: document.querySelector('.ex-lead').textContent,
      cap: document.querySelector('#cap').textContent, mic: document.querySelector('#mic').getBoundingClientRect().width, sx: document.documentElement.scrollWidth <= innerWidth,
      fits: document.querySelector('#cap').getBoundingClientRect().bottom <= innerHeight }));
    ok(T + ': start screen: «Экзамен · 01», title, «за Сандро и за Карлоса», mic 96, «Нажми и начинай», fits the screen', N(S.info) === 'Экзамен · 01' && N(S.h) === 'Скажи диалог целиком' && /По памяти, за Сандро и за Карлоса\. Не останавливайся/.test(N(S.lead)) && S.mic === 96 && N(S.cap) === 'Нажми и начинай' && S.sx && S.fits);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/ex-start-' + scheme + '.png' });
    await p.evaluate(t => { window.__say = [t]; }, TAKE);
    await p.click('#mic'); await p.waitForSelector('#done'); await p.waitForTimeout(600);
    const V = await p.evaluate(() => ({ k: document.querySelector('#kk').textContent, on: document.querySelectorAll('.ex-dots i.on').length, now: document.querySelectorAll('.ex-dots i.now').length,
      text: !document.querySelector('.ex').textContent.includes('Mamma'), timer: document.querySelector('#tm').textContent }));
    ok(T + ': live take: no dialog text, all lines heard → «Реплика 10 из 10», 10 dots blue, timer m:ss (' + N(V.k) + ', ' + V.on + ')', N(V.k) === 'Реплика 10 из 10' && V.on === 10 && V.text && /^0:0\d$/.test(V.timer));
    if(full){
      if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/ex-live-' + scheme + '.png' });
      await p.click('#bk'); await p.waitForTimeout(200);
      const C = await p.evaluate(() => document.querySelector('.ex-cf') && document.querySelector('.ex-cf').textContent);
      ok('Back during the take → in-page confirm «Прервать экзамен?»', /Прервать экзамен\?Сказанное не сохранится/.test(N(C || '')));
      await p.click('#cfc'); await p.waitForTimeout(150);
      ok('«Продолжить» closes the confirm, the take goes on', await p.evaluate(() => !document.querySelector('.ex-cf') && !!document.querySelector('#done')));
    }
    await p.click('#done'); await p.waitForSelector('.ex-res'); await p.waitForTimeout(300);
    const R = await p.evaluate(() => ({ sc: document.querySelector('.ex-score').textContent, bad: [...document.querySelectorAll('.ex-ln.bad')].map(x => [...x.querySelectorAll('.ex-m')].map(m => m.textContent).join('+')),
      btn: document.querySelector('#re').textContent, n: document.querySelectorAll('.ex-ln').length, st: JSON.parse(localStorage.getItem('ga2_state')).path['01nor'],
      btnVis: document.querySelector('#re').getBoundingClientRect().bottom <= innerHeight, sx: document.documentElement.scrollWidth <= innerWidth }));
    ok(T + ': result «8 из 10 реплик прошли», red words «tapper+vaske+selv» (punctuation outside) and «pleier+jo», «Пересдать 2 реплики» on screen (' + R.bad.join(' ') + ')',
      N(R.sc) === '8 из 10реплик прошли' && R.bad.join(' ') === 'tapper+vaske+selv pleier+jo' && N(R.btn) === 'Пересдать 2 реплики' && R.n === 10 && R.btnVis && R.sx);
    ok(T + ': saved: exam n=10, 8 lines, misses for lines 3 and 7, dialog not done, time counted as Говорить', R.st.exam.n === 10 && Object.keys(R.st.exam.lines).length === 8 && R.st.exam.miss[3] && R.st.exam.miss[7] && R.st.stage !== 'done' && R.st.sec.s >= 60);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/ex-result-' + scheme + '.png', fullPage: true });
    if(process.env.SHOT && w === 375){ await p.evaluate(() => scrollTo(0, 260)); await p.waitForTimeout(150); await p.screenshot({ path: process.env.SHOT + '/ex-result-375-' + scheme + '.png' }); await p.evaluate(() => scrollTo(0, 0)); }
    ok(T + ': the last result row clears the sticky button', await p.evaluate(() => { scrollTo(0, 1e5); const l = [...document.querySelectorAll('.ex-ln')].pop().getBoundingClientRect(), f = document.querySelector('.ex-foot').getBoundingClientRect(); scrollTo(0, 0); return l.bottom <= f.top; }));
    if(!full){ await ctx.close(); continue; }
    // retry line 4 (index 3): first a fail, then «Ещё раз» and a pass; line 8 (index 7) passes at once
    await p.evaluate(() => { window.__say = ['__end', 'Jeg tapper i vann']; });
    await p.click('#re'); await p.waitForSelector('.ex-ru'); await p.waitForTimeout(200);
    const Q = await p.evaluate(() => ({ info: document.querySelector('.ex-info').textContent, cue: document.querySelector('.ex-cue') && document.querySelector('.ex-cue').textContent, ru: document.querySelector('.ex-ru').textContent,
      who: [...document.querySelectorAll('.ex-cap.l')].map(x => x.textContent).join('|'), nb: document.querySelector('#nbt').hidden }));
    ok('retry 1 of 2: cue = previous line «Kom, så skal jeg hjelpe deg.» (Carlos), «Теперь ты, за Карлоса:», Russian translation, Norwegian hidden',
      N(Q.info) === 'Пересдача · 1 из 2' && /CarlosKom, så skal jeg hjelpe deg\./.test(N(Q.cue)) && N(Q.who) === 'Перед твоей репликой звучит:|Теперь ты, за Карлоса:' && N(Q.ru) === 'Я включу воду, чтобы ты умылся.' && Q.nb);
    const HD = await p.evaluate(() => { document.documentElement.classList.add('tg-native'); const r = document.querySelector('.ex-info').getBoundingClientRect(), t = document.querySelector('.ex-top').getBoundingClientRect(); const o = { h: r.height, mid: Math.abs((r.left + r.right) / 2 - (t.left + t.right) / 2) }; document.documentElement.classList.remove('tg-native'); return o; });
    ok('inside Telegram (no back button) «Пересдача · 1 из 2» stays one centred line (' + JSON.stringify(HD) + ')', HD.h < 21 && HD.mid < 2);
    ok('while the cue plays the mic waits: grey, not tappable', await p.evaluate(() => document.querySelector('#mic').classList.contains('wait') && document.querySelector('#mic').disabled));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/ex-retry-cue-' + scheme + '.png' });
    await p.waitForSelector('#again', { timeout: 8000 }); await p.waitForTimeout(200);
    const F = await p.evaluate(() => ({ nb: document.querySelector('#nbt').hidden ? '' : [...document.querySelectorAll('#nbt .ex-m')].map(m => m.textContent).join('+'), skip: !!document.querySelector('#skip') }));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/ex-retry-fail-' + scheme + '.png' });
    ok('failed retry: Norwegian line shown with the missed words in red, «Ещё раз» and «Дальше» (' + F.nb + ')', F.nb === 'så+kan+du+vaske+deg+selv' && F.skip);
    ok('a recognition session that ends at once after the cue is restarted, the line is still heard', await p.evaluate(() => window.__sessions >= 3));
    await p.evaluate(() => { window.__say = ['Jeg tapper i vann, så kan du vaske deg selv.', 'Mamma pleier jo alltid å hjelpe meg.']; });
    await p.click('#again');
    await p.waitForFunction(() => document.querySelector('.ex-info') && /2\s+из\s+2/.test(document.querySelector('.ex-info').textContent), null, { timeout: 15000 });
    ok('pass → next failed line (2 of 2)', true);
    if(process.env.SHOT){ await p.waitForFunction(() => /Засчитано/.test(document.querySelector('#vd') ? document.querySelector('#vd').textContent : ''), null, { timeout: 15000 }); await p.screenshot({ path: process.env.SHOT + '/ex-retry-pass-' + scheme + '.png' }); }
    await p.waitForSelector('.hub', { timeout: 15000 }); await p.waitForTimeout(400);
    const W = await p.evaluate(() => ({ ex: document.querySelector('.hub-ex').textContent, nx: document.querySelector('#hnext') && document.querySelector('#hnext').textContent,
      card: [...document.querySelectorAll('.hb-task[data-task="exam"] .hb-chk')].length, st: JSON.parse(localStorage.getItem('ga2_state')).path['01nor'] }));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/hub-passed-' + scheme + '.png', fullPage: true });
    ok('all lines passed → back on the hub: «Диалог пройден», exam card checked, next-dialog row «02 På supermarked», stage done', N(W.ex) === 'Диалог пройден' && W.card === 1 && /^02\s*På supermarked/.test(N(W.nx)) && W.st.stage === 'done' && W.st.exam.passed);
    await ctx.close();
  }
  // partially passed exam reopened from the hub: status «Осталось пересдать 2 реплики», card pill «Дальше», opens the saved result
  const s = ST(30); s.path['01nor'].exam = { passed: false, n: 10, lines: { 0: true, 1: true, 2: true, 4: true, 5: true, 6: true, 8: true, 9: true }, miss: { 3: [1], 7: [1, 2] } };
  const [c2, p2] = await page(s, { init: FAKE });
  await p2.waitForSelector('#go'); await p2.click('.ccard .cv'); await p2.waitForSelector('.hub'); await p2.waitForTimeout(200);
  const P = await p2.evaluate(() => ({ ex: document.querySelector('.hub-ex').textContent, pill: document.querySelector('[data-task="exam"] .hub-pill').textContent, hint: document.querySelector('[data-task="exam"] small').textContent }));
  ok('partial: hub «Осталось пересдать 2 реплики», exam pill «Дальше»', N(P.ex) === 'Осталось пересдать 2 реплики' && P.pill === 'Дальше' && N(P.hint) === 'Осталось пересдать 2 реплики');
  await p2.click('[data-task="exam"]'); await p2.waitForSelector('.ex-res');
  const Z = await p2.evaluate(() => ({ sc: document.querySelector('.ex-score b').textContent, red: [...document.querySelectorAll('.ex-m')].map(m => m.textContent).join('+'), whole: !!document.querySelector('#whole') }));
  ok('partial: the exam opens on the saved result (8 из 10, saved red words) with «Сказать весь диалог заново»', N(Z.sc) === '8 из 10' && Z.red === 'tapper+pleier+jo' && Z.whole);
  if(process.env.SHOT) await p2.screenshot({ path: process.env.SHOT + '/ex-partial-light.png', fullPage: true });
  // no time in Говорить yet → the exam card is a plain card, the task after the last used keeps the highlight
  await c2.close();
  const [c3, p3] = await page(ST(0), { init: FAKE });
  await p3.waitForSelector('#go'); await p3.click('.ccard .cv'); await p3.waitForSelector('.hub');
  ok('no Говорить time: exam card plain (chevron), «Слушать» recommended after Говорить', await p3.evaluate(() => !!document.querySelector('[data-task="exam"] .hb-chev') && document.querySelector('.hb-task.rec').dataset.task === 'listen'));
  await c3.close();
  for(const scheme of SCHEMES){
    const [c4, p4] = await page(Object.assign(ST(60), { __nowake: true }), { scheme, init: FAKE });
    await p4.waitForSelector('#go'); await p4.click('.ccard .cv'); await p4.waitForSelector('.hub'); await p4.click('[data-task="exam"]'); await p4.waitForSelector('.ex #mic'); await p4.waitForTimeout(300);
    ok(scheme + ': no wake lock → second note «Положи телефон рядом…»', /Положи телефон рядом/.test(N(await p4.evaluate(() => (document.querySelector('#wnote') || {}).textContent || ''))));
    if(process.env.SHOT) await p4.screenshot({ path: process.env.SHOT + '/ex-start-nowake-' + scheme + '.png' });
    await p4.evaluate(() => { window.__say = ['Mamma, jeg er våken! Hysj! Vær stille! Mamma sover. Kom, så skal jeg hjelpe deg. Jeg tapper']; });
    await p4.click('#mic'); await p4.waitForTimeout(2300);
    const M = await p4.evaluate(() => ({ k: document.querySelector('#kk').textContent, on: document.querySelectorAll('.ex-dots i.on').length, now: [...document.querySelectorAll('.ex-dots i')].findIndex(x => x.classList.contains('now')), tm: document.querySelector('#tm').textContent, chip: document.querySelector('.ex-now').textContent, cap: document.querySelector('.ex-mic + .ex-cap').textContent }));
    ok(scheme + ': mid-take: «Реплика 4 из 10», dots 1–3 blue, 4th current, timer running, chip Carlos, «Слушаю» (' + N(M.k) + ' ' + M.tm + ')', N(M.k) === 'Реплика 4 из 10' && M.on === 3 && M.now === 3 && M.tm === '0:02' && /^Carlos/.test(M.chip) && M.cap === 'Слушаю');
    if(process.env.SHOT) await p4.screenshot({ path: process.env.SHOT + '/ex-live-mid-' + scheme + '.png' });
    await p4.click('#bk'); await p4.waitForSelector('.ex-cf'); await p4.waitForTimeout(150);
    if(process.env.SHOT) await p4.screenshot({ path: process.env.SHOT + '/ex-abort-' + scheme + '.png' });
    await p4.click('#cfq'); await p4.waitForSelector('.hub');
    ok(scheme + ': «Прервать» → back on the hub, nothing saved', await p4.evaluate(() => !JSON.parse(localStorage.getItem('ga2_state')).path['01nor'].exam));
    await p4.click('[data-task="exam"]'); await p4.waitForSelector('.ex #mic'); await p4.evaluate(() => { window.__say = []; });
    await p4.click('#mic'); await p4.waitForSelector('#done'); await p4.waitForTimeout(300); await p4.click('#done'); await p4.waitForSelector('#again');
    ok(scheme + ': nothing heard → «Не услышали тебя» + «Ещё раз»', /Не услышали тебя/.test(N(await p4.evaluate(() => document.querySelector('.ex').textContent))));
    if(process.env.SHOT) await p4.screenshot({ path: process.env.SHOT + '/ex-nothing-' + scheme + '.png' });
    await c4.close();
  }
});
