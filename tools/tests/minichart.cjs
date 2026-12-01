// MINI-PLAY B: round neutral 44 button toggles playback only. CHART-GOAL A: goal label left, ~28 px above the line, 3 h bar touches the line.
const { run, dk, base, SCHEMES } = require('./lib.cjs');
run('minichart', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const days = {}; [0, -1, -2].forEach((o, i) => { days[dk(o)] = { l: [3600, 10800, 14000][i], f: 0, s: 0 }; });
    const [ctx, p] = await page(Object.assign(base(), { days, path: { '01nor': { stage: 'listen', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {} } } }), { scheme });
    await p.waitForSelector('#go'); await p.click('#go'); await p.waitForSelector('#dock'); await p.waitForTimeout(500); await p.click('#bk'); await p.waitForSelector('.mini'); await p.waitForTimeout(800);
    const m = await p.evaluate(() => { const b = document.querySelector('.mini-pp'), r = b.getBoundingClientRect(), cs = getComputedStyle(b); return { w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundColor }; });
    ok(scheme + ': mini Play/Pause is a 44 round neutral button', m.w === 44 && m.h === 44 && m.bg === (scheme === 'light' ? 'rgb(236, 233, 242)' : 'rgb(74, 74, 90)'));
    const lbl0 = await p.evaluate(() => document.querySelector('.mini-pp').getAttribute('aria-label'));
    await p.click('.mini-pp'); await p.waitForTimeout(400);
    ok(scheme + ': tap toggles playback and stays on Home', await p.evaluate(l => document.querySelector('.mini-pp').getAttribute('aria-label') !== l && !document.querySelector('.dlg'), lbl0));
    await p.click('.tab[data-tab=stats]'); await p.waitForSelector('.sgoal'); await p.waitForTimeout(400);
    const c = await p.evaluate(() => { const g = document.querySelector('.sgoal').getBoundingClientRect(), s = document.querySelector('.sgoal span').getBoundingClientRect(), card = document.querySelector('.schart').getBoundingClientRect(), bars = [...document.querySelectorAll('.sbar i')].map(i => i.getBoundingClientRect().top); return { above: Math.round(g.top - s.top), left: Math.round(s.left - card.left), cardTopToLine: Math.round(g.top - card.top), bar3h: Math.round(bars[5] - g.top), barOver: Math.round(bars[4] - card.top) }; });
    console.log(scheme, JSON.stringify(c));
    ok(scheme + ': goal label left (≈20 from card), ~28–30 above the line; 3 h bar touches the line; over-goal bar stays inside the card', c.left >= 18 && c.left <= 22 && c.above >= 26 && c.above <= 32 && Math.abs(c.bar3h) <= 3 && c.barOver >= 16);
    await p.locator('.schart').screenshot({ path: '/tmp/chart-' + scheme + '.png' });
    await ctx.close();
  }
});
