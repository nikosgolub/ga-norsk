// BREAK-COLLAPSE.md + POPUPS SPEC (owner 1.12): ✕ on the break popup → Home with a break bar (no Play, «слушать после перерыва»), bar reopens the
// screen, dialog entries open the break, collapse survives reload, wall-clock countdown, bar shows «Перерыв закончился» at 0, skip removes the bar.
const { run, dk, base, SCHEMES } = require('./lib.cjs');
const N = s => s.replace(/\u00a0/g, ' ');
run('brkfold', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const st = Object.assign(base(), { path: { '01nor': { stage: 'listen', sec: { l: 1800, f: 0, s: 0 }, heard: [], rec: {} } }, days: { [dk()]: { l: 1800, f: 0, s: 0 } },
      blocks: { day: dk(), done: 1, cur: 0, breakUntil: Date.now() + 9000, breakLong: false, pendingEnd: false, skips: 0, breakShortMs: 9000, breakLongMs: 9000 } });
    const [ctx, p] = await page(st, { scheme });
    await p.waitForSelector('.pop-card[data-k="break"] #pop-x'); await p.waitForTimeout(300);
    const top = await p.evaluate(() => { const f = document.querySelector('#pop-x').getBoundingClientRect(), c = document.querySelector('.pop-cd'); return { w: f.width, h: f.height, cd: !!c && /\d:\d\d/.test(c.textContent) }; });
    ok(scheme + ': break popup has a 44×44 ✕ and the countdown', top.w === 44 && top.h === 44 && top.cd);
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/break-' + scheme + '.png' });
    await p.click('#pop-x'); await p.waitForSelector('.bbar'); await p.waitForTimeout(500);
    const h = await p.evaluate(() => ({ home: !!document.querySelector('.ccard'), go: !!document.querySelector('#go'), cap: document.querySelector('.ccard .cap').textContent, bar: document.querySelector('.bbar').innerText, mini: !!document.querySelector('.mini:not(.bbar)'), row: document.querySelector('.bblock .bl').textContent, bh: document.querySelector('.bbar').getBoundingClientRect().height, ftr: document.querySelector('.bbar').getBoundingClientRect().bottom <= document.querySelector('.ftr').getBoundingClientRect().top }));
    ok(scheme + ': collapsed → Home without Play, «слушать после перерыва», bar «Перерыв» + countdown above the footer, no mini-player', h.home && !h.go && /слушать после перерыва/.test(h.cap) && /Перерыв/.test(h.bar) && /Звук вернётся после перерыва/.test(N(h.bar)) && /\d:\d\d/.test(h.bar) && !h.mini && h.bh === 68 && h.ftr);
    ok(scheme + ': Home block row only «перерыв 5 мин», no «Блок» (NO-BLOCK r1)', !/[Бб]лок/.test(N(h.row)) && /перерыв 5 мин/.test(N(h.row)) && !/до перерыва|ещё/.test(h.row));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/bar-' + scheme + '.png' });
    await p.reload(); await p.waitForTimeout(1200);
    ok(scheme + ': collapse survives reload (Home + bar, not the break screen)', !!(await p.$('.bbar')) && !(await p.$('.pop-card[data-k="break"]')));
    await p.click('.ccard'); await p.waitForSelector('.pop-card[data-k="break"]'); ok(scheme + ': dialog card opens the break screen', true);
    await p.click('#pop-x'); await p.waitForSelector('.bbar');
    await p.click('.bbar'); await p.waitForSelector('.pop-card[data-k="break"]'); ok(scheme + ': bar reopens the break screen', true);
    await p.click('#pop-x'); await p.waitForSelector('.bbar');
    await p.waitForFunction(() => /Перерыв закончился/.test(document.querySelector('.bbar').innerText), null, { timeout: 12000 });
    ok(scheme + ': at 0 the bar says «Перерыв закончился · Ещё 30 минут»', /Ещё 30 минут/.test(N(await p.innerText('.bbar'))));
    await ctx.close();
  }
  // skip removes the bar
  const st = Object.assign(base(), { blocks: { day: dk(), done: 1, cur: 0, breakUntil: Date.now() + 60000, breakLong: false, pendingEnd: false, skips: 0, breakShortMs: 60000 } });
  const [ctx, p] = await page(st); await p.waitForSelector('#pop-link'); await p.click('#pop-link'); await p.waitForTimeout(600);
  ok('«Пропустить перерыв» → Home with Play, no bar', !!(await p.$('#go')) && !(await p.$('.bbar')));
  await ctx.close();
});
