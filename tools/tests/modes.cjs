// Task screens (hub SPEC 1.12, built on three-modes): header = Back + ring/timer in one row (owner 2.12: info row hidden, kept for screen readers; no switch);
// Слушать = square cover, title, translation, no text lines / bar; Говорить (SPEAK-SPEC 1.12) = silent text, a tap plays one line and stops,
// the open screen counts as Говорить by itself (E3, owner 3.12): Play/Pause button, 3-min idle auto-pause, a touch resumes, manual pause wins.
const { run, dk, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const N = s => String(s).replace(/ /g, ' ');
run('modes', async ({ ok, page }) => {
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w;
    const st = Object.assign(base(), { days: { [dk()]: { l: 300, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 300, f: 0, s: 0 }, heard: [], rec: {} } } });
    const [ctx, p] = await page(st, { scheme, w, h });
    await p.waitForSelector('#go'); await toTask(p, 'listen'); await p.waitForSelector('.dlg .listen'); await p.waitForTimeout(700);
    const L1 = await p.evaluate(() => { const art = document.querySelector('.m-listen .art').getBoundingClientRect();
      return { seg: !!document.querySelector('.seg3'), info: document.querySelector('#binfo').textContent, ring: !!document.querySelector('#tring .rg'),
        sq: Math.abs(art.width - art.height) < 2 && art.width <= innerWidth - 47 && (innerHeight < 800 || Math.abs(art.width - (innerWidth - 48)) < 2), below: document.querySelector('.hint1').getBoundingClientRect().bottom <= document.querySelector('#dock').getBoundingClientRect().top, r: getComputedStyle(document.querySelector('.m-listen .art')).borderRadius, lines: !!document.querySelector('#kh'), bar: !!document.querySelector('.listen #bstrip'), hint: !!document.querySelector('.hint1'), sx: document.documentElement.scrollWidth <= innerWidth }; });
    ok(T + ': header: no mode switch, info «Слушать · Полчаса 1 из 6» (screen reader) + ring', !L1.seg && N(L1.info) === 'Слушать · Полчаса 1 из 6' && L1.ring && L1.sx);
    const HR = await p.evaluate(() => { const b = document.querySelector('#bk').getBoundingClientRect(), t = document.querySelector('#tring').getBoundingClientRect(), i = document.querySelector('#binfo').getBoundingClientRect(), sh = document.querySelector('.dlg-top').getBoundingClientRect();
      return { hidden: i.width <= 1 && i.height <= 1, mid: Math.abs((b.top + b.bottom) / 2 - (t.top + t.bottom) / 2), right: Math.round(innerWidth - t.right), row: Math.round(sh.bottom - b.bottom) }; });
    ok(T + ': owner 2.12: no visible info row; ring + timer in the Back row, right, centred on Back (' + JSON.stringify(HR) + ')', HR.hidden && HR.mid < 1 && HR.right <= 24 && HR.row <= 1);
    ok(T + ': Слушать: square cover r32 (screen − 48, smaller on short screens), hint above the player, no text lines / block bar', L1.sq && L1.below && L1.r === '32px' && !L1.lines && !L1.bar && L1.hint);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/listen-' + scheme + '.png' });
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(800);
    const S = await p.evaluate(() => { const a = [...document.querySelectorAll('audio')]; return { tr: document.querySelector('#kh').classList.contains('tr-on'), seg: !!document.querySelector('.seg-s, .roles'), trk: !!document.querySelector('#trk'), on: !!document.querySelector('#kh .kl.on'),
      hint: (document.querySelector('.sp-hint') || {}).textContent || '', mic: document.querySelector('#play').getAttribute('aria-label'), st: document.querySelector('#spst').textContent, words: !!document.querySelector('.more-btn') }; });
    ok(T + ': Говорить: silent text view, no mode switch / roles / progress bar / «…», first-visit hint, session already counting (Pause button)', !S.tr && !S.seg && !S.trk && !S.on && !S.words && /^Говори вслух\. Диктор/.test(N(S.hint)) && S.mic === 'Пауза' && /^Говори вслух — время идёт$/.test(N(S.st)));
    ok(T + ': Говорить: audio is paused on open (even after Слушать played)', await p.evaluate(() => { const P = window.__gaAudio && window.__gaAudio(); return !P || P.paused; }));
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/speak-' + scheme + '.png' });
    if(scheme === 'light' && w === 393){
      const sp = await p.evaluate(() => fetch('audio/01nor.json').then(r => r.json()).then(t => { const w = t.l[1].w; return [w[0][1], w[w.length - 1][2]]; }));
      await p.click('#kh .kl[data-k="1"]'); await p.waitForTimeout(500);
      const a1 = await p.evaluate(() => { const a = window.__gaAudio(); return { playing: !a.paused, on: document.querySelector('#kh .kl[data-k="1"]').classList.contains('on') }; });
      ok('говорить: tap on a line plays it, the line lights', a1.playing && a1.on);
      await p.waitForFunction(() => window.__gaAudio().paused, null, { timeout: 15000 }); await p.waitForTimeout(300);
      const a2 = await p.evaluate(() => { const a = window.__gaAudio(), l = document.querySelector('#kh .kl[data-k="1"]'); return { t: a.currentTime, on: l.classList.contains('on'), played: l.classList.contains('played'), any: !!document.querySelector('#kh .kl.on'), loop: a.loop }; });
      ok('говорить: stops by itself at the line end (' + a2.t.toFixed(2) + ' ≤ ' + (sp[1] + 0.35).toFixed(2) + '), played mark, nothing else sounds', a2.t >= sp[1] - 0.2 && a2.t <= sp[1] + 0.35 && !a2.on && a2.played && !a2.any && !a2.loop);
      // E3 (owner 3.12): the open Speak screen counts by itself; the button is Play/Pause; the dock names the state, no count-up (one timer)
      await p.click('#play'); await p.waitForTimeout(200);
      const r1 = await p.evaluate(() => ({ lab: document.querySelector('#play').getAttribute('aria-label'), st: document.querySelector('#spst').textContent, s: Object.values(JSON.parse(localStorage.getItem('ga2_state')).days)[0].s || 0, a: window.__gaAudio().paused }));
      ok('говорить: time counted without any press, Pause stops it (' + r1.s + ' s, «' + N(r1.st) + '»)', r1.lab === 'Продолжить' && /^Пауза — время не идёт$/.test(N(r1.st)) && r1.s >= 3 && r1.a);
      await p.waitForTimeout(2200);
      const r2 = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('ga2_state')).days)[0].s);
      ok('говорить: paused → no time accrues (' + r1.s + ' → ' + r2 + ')', r2 === r1.s);
      await p.click('#play'); await p.waitForTimeout(300);
      // idle rule: shift the page clock by 181 s with no activity → auto-pause; the next touch resumes (manual pause would win)
      await p.evaluate(() => { const o = performance.now.bind(performance); let off = 0; performance.now = () => o() + off; window.__skip = s => { off += s * 1000; }; window.__skip(181); });
      await p.waitForTimeout(1300);
      const r3 = await p.evaluate(() => ({ lab: document.querySelector('#play').getAttribute('aria-label'), st: document.querySelector('#spst').textContent }));
      ok('говорить: 3 min without touch, scroll, key or sound → auto-pause, same «Пауза» line (' + JSON.stringify(r3) + ')', r3.lab === 'Продолжить' && /^Пауза — время не идёт$/.test(N(r3.st)));
      await p.mouse.move(200, 400); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(300);
      ok('говорить: the next touch resumes it', await p.evaluate(() => document.querySelector('#play').getAttribute('aria-label') === 'Пауза'));
      await p.click('#play'); await p.waitForTimeout(200); await p.mouse.move(200, 400); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(300);
      ok('говорить: after a manual Pause a touch does not resume', await p.evaluate(() => document.querySelector('#play').getAttribute('aria-label') === 'Продолжить'));
      await p.click('#kh .kl[data-k="2"] .kw'); await p.waitForTimeout(400);
      ok('говорить: a tap on a word plays the line too (no word card)', await p.evaluate(() => !document.querySelector('.modal-sheet') && document.querySelector('#kh .kl[data-k="2"]').classList.contains('played')));
    }
    await ctx.close();
  }
});
