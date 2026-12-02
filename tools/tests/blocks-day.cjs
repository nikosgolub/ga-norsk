// Blocks catch up with the day's active time (owner bug 30.11: 2 h 16 min on the ring, block bar at block 1).
const { run, dk, base } = require('./lib.cjs');
run('blocks-day', async ({ ok, page }) => {
  const st = Object.assign(base(), { days: { [dk()]: { l: 8160, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 8160, f: 0, s: 0 }, heard: [], rec: {} } },
    blocks: { day: dk(), done: 0, cur: 840, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0 } });
  const [ctx, p] = await page(st); await p.waitForSelector('#bhl', { state: 'attached' }); await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({ lab: document.querySelector('#bhl').textContent.replace(/\u00a0/g, " "), left: document.querySelector('#bleft').textContent.replace(/\u00a0/g, " "), w: parseFloat(document.querySelector('#bstrip .f').style.width), brk: !!document.querySelector('.bscr') }));
  console.log(JSON.stringify(r));
  ok('2 h 16 min → no visible «Блок» label (NO-BLOCK), 14 min left, bar ≈ 75 %, no break screen', r.lab === '' && /ещё 14 мин/.test(r.left) && Math.abs(r.w - 75.6) < 1 && !r.brk);
  // NO-BLOCK SPEC 2.12: the 30-minute unit has no visible name anywhere; strip aria «Полчаса N из 6»; stats «Сегодня · 2 ч из 3 ч»
  const RX = /\bблок(а|ов|и)?\b|\bblocks?\b/i;
  ok('Home: no visible «блок» (' + (await p.innerText('body')).match(RX) + '), «ещё … до перерыва» left-aligned, strip aria «Полчаса 5 из 6»', !RX.test(await p.innerText('body')) && (await p.evaluate(() => getComputedStyle(document.querySelector('#bleft')).textAlign)) === 'left' && (await p.getAttribute('.bstrip', 'aria-label')).replace(/\u00a0/g, ' ') === 'Полчаса 5 из 6');
  await p.click('.tab[data-tab=stats]'); await p.waitForTimeout(400); await p.click('.sseg [data-p=day]'); await p.waitForTimeout(400);
  const sb = (await p.innerText('body')).replace(/\u00a0/g, ' ');
  ok('Stats day: no «блок», no half-hour row (AD r1)', !RX.test(sb) && !/из 3 ч/.test(sb));
  await ctx.close();
});
