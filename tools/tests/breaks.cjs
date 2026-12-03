// POPUPS SPEC 1.12: short break, long-break offer, «Отдых закончился», 3 h goal, rest — one centred popup over the current screen.
// Content, fit at 375×667 without inner scroll, no horizontal scroll, close table (✕ / backdrop / back=Esc), confetti once.
const { run, dk, base, SIZES, SCHEMES } = require('./lib.cjs');
const N = s => s.replace(/ /g, ' ');
run('breaks', async ({ ok, page }) => {
  const mk = (bl, sec = 900) => Object.assign(base(), { days: { [dk()]: { l: sec, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: sec, f: 0, s: 0 }, heard: [], rec: {} } },
    blocks: Object.assign({ day: dk(), done: 0, cur: 0, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0, breakShortMs: 4000, breakLongMs: 4000 }, bl) });
  const info = p => p.evaluate(() => { const c = document.querySelector('.pop-card'); if(!c) return null; const r = c.getBoundingClientRect();
    return { k: c.dataset.k, img: (c.querySelector('.pop-img') || {}).getAttribute('src'), h: c.querySelector('.pop-h').textContent.replace(/ /g, ' '), p: (c.querySelector('.pop-p') || {}).textContent,
      btns: [...c.querySelectorAll('.pop-btns button')].map(x => x.textContent.replace(/ /g, ' ').trim()), cd: (c.querySelector('#brk-time') || { textContent: '' }).textContent,
      canvas: document.querySelectorAll('body > canvas').length, under: (c.querySelector('.pop-h').nextElementSibling || {}).id === 'brk-time', cdFs: (c.querySelector('#brk-time') ? getComputedStyle(c.querySelector('#brk-time')).fontSize : ''), ring: !!c.querySelector('svg.ring, #bpie'), inView: r.top >= 0 && r.bottom <= innerHeight, scroll: c.scrollHeight > c.clientHeight + 1, sx: document.documentElement.scrollWidth <= innerWidth,
      x: (() => { const b = c.querySelector('#pop-x').getBoundingClientRect(); return b.width === 44 && b.height === 44; })(), blur: getComputedStyle(document.querySelector('.pop-bg')).backdropFilter }; });
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')).blocks);
  const closeBy = { x: p => p.click('#pop-x'), bg: p => p.mouse.click(5, 5), back: p => p.keyboard.press('Escape') };
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w; let ctx, p, i;
    // short break
    [ctx, p] = await page(mk({ done: 2, pendingEnd: true }), { w, h, scheme }); await p.waitForSelector('.pop-card'); await p.waitForTimeout(400); i = await info(p);
    ok(T + ': short break: walk image, «Сними наушники…» / «Дай ушам отдохнуть.», time right under the title at 24, no ring, only the skip link, ✕ 44, fits without scroll, no blur, no confetti', i.k === 'break' && /walk/.test(i.img) && i.h === 'Сними наушники на пять минут' && N(i.p) === 'Дай ушам отдохнуть.' && i.under && i.cdFs === '24px' && /^0:0\d$/.test(i.cd) && i.btns.join() === 'Пропустить перерыв' && !i.ring && i.x && i.inView && !i.scroll && i.sx && (!i.blur || i.blur === 'none') && !i.canvas);
    await p.reload(); await p.waitForSelector('.pop-card'); ok(T + ': break survives reload', (await info(p)).k === 'break');
    await p.waitForTimeout(4300); i = await info(p);
    ok(T + ': finished → «Перерыв закончился» (NO-BLOCK) + «Продолжить» (NO-BLOCK)', i.k === 'break-end' && /Перерыв закончился/.test(i.h) && /Диалог продолжится с того же места/.test(N(i.p)) && i.btns.join() === 'Продолжить');
    await closeBy.x(p); await p.waitForSelector('.bbar'); await p.waitForTimeout(300);
    ok(T + ': «Перерыв закончился» ✕ → closed, bar «Перерыв закончился · Продолжить»', !(await p.$('.pop')) && /Продолжить/.test(N(await p.innerText('.bbar'))));
    await ctx.close();
    // owner 3.12: a break taken on Follow → «Продолжить» returns to Follow, not the next task (Speak)
    { const sf = mk({ done: 2, breakUntil: Date.now() + 1500 }); sf.path['01nor'].last = 'follow'; sf.path['01nor'].sec.f = 600;
      [ctx, p] = await page(sf, { w, h, scheme }); await p.waitForSelector('.pop-card[data-k=break-end]', { timeout: 6000 }); await p.click('#pop-main');
      await p.waitForSelector('.dlg'); await p.waitForTimeout(400);
      ok(T + ': break taken on Follow → «Продолжить» resumes Follow', await p.evaluate(() => { const d = document.querySelector('.dlg'); return d.classList.contains('m-follow') && !d.classList.contains('m-speak'); }) && !(await p.$('.pop-card[data-k=wu]')));
      await ctx.close(); }
    if(scheme === 'light' && w === 393){
      // A1: lock screen shows «Перерыв · m:ss» while the break runs; the end chimes once when the app is in front
      [ctx, p] = await page(mk({ done: 1, breakUntil: Date.now() + 2500, breakShortMs: 60000 }), { w, h, scheme }); await p.waitForSelector('.pop-card[data-k=break]'); await p.waitForTimeout(300);
      const ms = await p.evaluate(() => navigator.mediaSession.metadata && [navigator.mediaSession.metadata.title, navigator.mediaSession.metadata.artist]);
      await p.waitForSelector('.pop-card[data-k=break-end]', { timeout: 6000 }); await p.waitForTimeout(1200);
      const end = await p.evaluate(() => [window.__gaChime || 0, navigator.mediaSession.metadata]);
      ok('media session «Перерыв · 0:0x» / «Gå!» during the break → cleared + one chime at the end (' + JSON.stringify([ms, end]) + ')', ms && /^Перерыв · 0:0\d$/.test(ms[0]) && ms[1] === 'Gå!' && end[0] === 1 && !end[1]);
      await ctx.close();
    }
    // close a running countdown three ways → collapsed to the bar, timer keeps running
    for(const how of ['x', 'bg', 'back']){
      [ctx, p] = await page(mk({ done: 1, breakUntil: Date.now() + 60000, breakShortMs: 60000 }), { w, h, scheme }); await p.waitForSelector('.pop-card[data-k=break]'); await p.waitForTimeout(300);
      await closeBy[how](p); await p.waitForSelector('.bbar'); await p.waitForTimeout(300);
      const s = await st(p);
      ok(T + ': countdown closed by ' + how + ' → bar, break still running', !(await p.$('.pop')) && s.breakUntil > Date.now() && s.breakMin === true);
      if(how === 'x'){ await p.click('.bbar'); await p.waitForSelector('.pop-card[data-k=break]'); ok(T + ': bar reopens the countdown popup', true);
        await closeBy.x(p); await p.waitForSelector('.bbar'); await p.click('.ccard'); await p.waitForSelector('.pop-card[data-k=break]'); ok(T + ': dialog card during a break opens the popup', true); }
      await ctx.close();
    }
    // long offer
    [ctx, p] = await page(mk({ done: 3, pendingEnd: true, breakLong: true }, 5400), { w, h, scheme }); await p.waitForSelector('.pop-card'); await p.waitForTimeout(500); i = await info(p);
    ok(T + ': long offer: meditate image, «…без звука и экрана», «Начать перерыв» + skip link, fits, NO confetti', /Двадцать минут без звука и экрана\./.test(N(i.p)) && i.k === 'long' && /meditate/.test(i.img) && i.btns.join() === 'Начать перерыв,Пропустить перерыв' && i.inView && !i.scroll && !i.canvas);
    await p.click('#pop-main'); await p.waitForSelector('.pop-card[data-k=break]'); i = await info(p); ok(T + ': «Начать перерыв» → 20 min countdown popup', /meditate/.test(i.img) && /^0:0\d$/.test(i.cd)); await ctx.close();
    [ctx, p] = await page(mk({ done: 3, pendingEnd: true, breakLong: true }, 5400), { w, h, scheme }); await p.waitForSelector('.pop-card[data-k=long]'); await p.waitForTimeout(300);
    await closeBy.bg(p); await p.waitForTimeout(400);
    ok(T + ': long offer: a backdrop tap does nothing', (await info(p) || {}).k === 'long');
    await closeBy.x(p); await p.waitForFunction(() => !document.querySelector('.pop'), null, { timeout: 5000 }).catch(() => {}); const s2 = await st(p);
    ok(T + ': long offer ✕ = later: no break, offered again after 5 more min (' + JSON.stringify([s2.breakUntil, s2.pendingEnd, s2.longLater]) + ')', !s2.breakUntil && !s2.pendingEnd && s2.longLater === 300 && !(await p.$('.bbar'))); await ctx.close();
    [ctx, p] = await page(mk({ done: 3, pendingEnd: true, breakLong: true }, 5400), { w, h, scheme }); await p.waitForSelector('#pop-link'); await p.click('#pop-link'); await p.waitForSelector('#go'); await p.waitForFunction(() => !document.querySelector('.pop'), null, { timeout: 5000 }).catch(() => {});
    ok(T + ': skip → closed, Home with Play, logged', !(await p.$('.pop')) && !(await p.$('.bbar')) && (await st(p)).skips === 1); await ctx.close();
    // goal
    [ctx, p] = await page(mk({ done: 6, pendingEnd: true, breakLong: true }, 10800), { w, h, scheme }); await p.waitForSelector('.pop-card'); await p.waitForTimeout(500); i = await info(p);
    ok(T + ': goal: trophy, heading, ONE button «Готово», confetti once, fits', i.k === 'goal' && /trophy/.test(i.img) && /Фух/.test(i.h) && i.btns.join() === 'Готово' && i.canvas === 1 && i.inView && !i.scroll);
    await p.reload(); await p.waitForSelector('.pop-card'); await p.waitForTimeout(500); ok(T + ': confetti not repeated after reload', (await info(p)).canvas === 0);
    await closeBy.back(p); await p.waitForSelector('.rest'); await p.waitForFunction(() => !document.querySelector('.pop'), null, { timeout: 5000 }).catch(() => {}); ok(T + ': goal closed = «Готово» → Home rest view, pendingEnd cleared', !(await p.$('.pop')) && (await st(p)).pendingEnd === false);
    await ctx.close();
  }
});
