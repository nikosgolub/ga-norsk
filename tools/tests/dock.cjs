// Big floating player: 118 high, 35 from the bottom (no inset), radius 30 (ROUND-9 §25a).
const { run, base, SIZES, toTask } = require('./lib.cjs');
run('dock', async ({ ok, page }) => {
  for(const [w, h] of SIZES){
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'listen', sec: { l: 60, f: 0, s: 0 }, heard: [], rec: {} } } }), { w, h });
    await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#dock'); await p.waitForTimeout(600);
    const d = await p.evaluate(() => { const r = document.querySelector('#dock').getBoundingClientRect(), pl = document.querySelector('#play').getBoundingClientRect(); return { h: Math.round(r.height), gap: Math.round(innerHeight - r.bottom), rad: getComputedStyle(document.querySelector('#dock')).borderTopLeftRadius, c: Math.round((pl.top + pl.bottom) / 2 - (r.top + r.bottom) / 2) }; });
    console.log(w, JSON.stringify(d)); ok(w + ': player 118 high, 35 from the bottom, radius 30, content centered', d.h === 118 && d.gap === 35 && d.rad === '30px' && Math.abs(d.c) <= 1);
    await ctx.close();
  }
});
