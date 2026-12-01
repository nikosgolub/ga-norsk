// Break (5 min), long-break offer (1.5 h), day goal (3 h): screens, flows, confetti once, no chrome.
const { run, dk, base, SIZES, SCHEMES } = require('./lib.cjs');
run('breaks', async ({ ok, page }) => {
  const mk = bl => Object.assign(base(), { path: { '01nor': { stage: 'listen', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {} } }, blocks: Object.assign({ day: dk(), done: 0, cur: 0, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0, breakShortMs: 4000, breakLongMs: 4000 }, bl) });
  const info = p => p.evaluate(() => { const s = document.querySelector('.bscr'); if(!s) return null; const bt = [...document.querySelectorAll('.bscr-btns button')], last = bt[bt.length - 1].getBoundingClientRect(); return { k: s.dataset.k, img: document.querySelector('.bscr-img').getAttribute('src'), h: document.querySelector('.bscr-h').textContent.replace(/\u00a0/g, " "), btns: bt.map(x => x.textContent.replace(/\u00a0/g, " ").trim()), chrome: !document.querySelector('.hdr').hidden || !document.querySelector('.ftr').hidden || !!document.querySelector('.mini'), cd: (document.querySelector('#brk-time') || {textContent:''}).textContent.replace(/\u00a0/g, " "), canvas: document.querySelectorAll('body > canvas').length, botGap: Math.round(innerHeight - last.bottom) }; });
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w; let ctx, p, i;
    [ctx, p] = await page(mk({ done: 2, pendingEnd: true }), { w, h, scheme }); await p.waitForSelector('.bscr'); await p.waitForTimeout(400); i = await info(p);
    ok(T + ': short break: walk image, heading, countdown, skip link only, no chrome, no confetti', i.k === 'break' && /walk/.test(i.img) && i.h === 'Встань на пять минут' && /^0:0\d$/.test(i.cd) && i.btns.length === 1 && !i.chrome && !i.canvas);
    await p.reload(); await p.waitForSelector('.bscr'); ok(T + ': break survives reload', (await info(p)).k === 'break');
    await p.waitForTimeout(4300); i = await info(p); ok(T + ': finished → «Отдых закончился» + «Начать блок 3»', /Отдых закончился/.test(i.h) && /Начать блок 3/.test(i.btns[0])); await ctx.close();
    [ctx, p] = await page(mk({ done: 3, pendingEnd: true, breakLong: true }), { w, h, scheme }); await p.waitForSelector('.bscr'); await p.waitForTimeout(500); i = await info(p);
    ok(T + ': long offer: meditate image, «Пора размяться», two actions, buttons inside the viewport, NO confetti', i.k === 'long' && /meditate/.test(i.img) && i.btns.join() === 'Начать перерыв,Пропустить перерыв' && i.botGap >= 0 && !i.canvas);
    await p.click('#go-brk'); await p.waitForSelector('[data-k=break]'); i = await info(p); ok(T + ': «Начать перерыв» → 20 min countdown screen', /meditate/.test(i.img) && /^0:0\d$/.test(i.cd)); await ctx.close();
    [ctx, p] = await page(mk({ done: 3, pendingEnd: true, breakLong: true }), { w, h, scheme }); await p.waitForSelector('#skip-brk'); await p.click('#skip-brk'); await p.waitForSelector('#go');
    ok(T + ': skip → Home, logged', (await p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')).blocks.skips)) === 1); await ctx.close();
    [ctx, p] = await page(mk({ done: 6, pendingEnd: true, breakLong: true }), { w, h, scheme }); await p.waitForSelector('.bscr'); await p.waitForTimeout(500); i = await info(p);
    ok(T + ': goal: trophy, heading, «Готово» + «Закончить на сегодня», confetti once, buttons inside the viewport', i.k === 'goal' && /trophy/.test(i.img) && /Фух/.test(i.h) && i.btns.join() === 'Готово,Закончить на сегодня' && i.canvas === 1 && i.botGap >= 0);
    await p.reload(); await p.waitForSelector('.bscr'); await p.waitForTimeout(500); ok(T + ': confetti not repeated after reload', (await info(p)).canvas === 0); await ctx.close();
  }
});
