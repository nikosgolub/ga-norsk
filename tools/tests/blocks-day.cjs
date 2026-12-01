// Blocks catch up with the day's active time (owner bug 30.11: 2 h 16 min on the ring, block bar at block 1).
const { run, dk, base } = require('./lib.cjs');
run('blocks-day', async ({ ok, page }) => {
  const st = Object.assign(base(), { days: { [dk()]: { l: 8160, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 8160, f: 0, s: 0 }, heard: [], rec: {} } },
    blocks: { day: dk(), done: 0, cur: 840, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0 } });
  const [ctx, p] = await page(st); await p.waitForSelector('#bhl'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({ lab: document.querySelector('#bhl').textContent.replace(/\u00a0/g, " "), left: document.querySelector('#bleft').textContent.replace(/\u00a0/g, " "), w: parseFloat(document.querySelector('#bstrip .f').style.width), brk: !!document.querySelector('.bscr') }));
  console.log(JSON.stringify(r));
  ok('2 h 16 min → «Блок 5 из 6», 14 min left, bar ≈ 75 %, no break screen', r.lab === 'Блок 5 из 6' && /ещё 14 мин/.test(r.left) && Math.abs(r.w - 75.6) < 1 && !r.brk);
  await ctx.close();
});
