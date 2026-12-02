// MINI-PLAY B: round neutral 44 button toggles playback only. CHART-GOAL A: goal label left, ~28 px above the line, 3 h bar touches the line.
const { run, dk, base, SCHEMES, toTask } = require('./lib.cjs');
run('minichart', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const days = {}; [0, -1, -2].forEach((o, i) => { days[dk(o)] = { l: [3600, 10800, 14000][i], f: 0, s: 0 }; });
    const [ctx, p] = await page(Object.assign(base(), { days, path: { '01nor': { stage: 'listen', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {} } } }), { scheme });
    await p.waitForSelector('#go'); await toTask(p, 'listen'); await p.waitForSelector('#dock'); await p.waitForTimeout(500); await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('.mini'); await p.waitForTimeout(800);
    const m = await p.evaluate(() => { const b = document.querySelector('.mini-pp'), r = b.getBoundingClientRect(), cs = getComputedStyle(b, '::before'); return { w: Math.round(r.width), h: Math.round(r.height), fw: parseFloat(cs.width), bg: cs.backgroundColor }; });
    ok(scheme + ': mini Play/Pause: 52 tap area, 40 round neutral fill (AD 1.12)', m.w === 52 && m.h === 52 && m.fw === 40 && m.bg === (scheme === 'light' ? 'rgb(236, 233, 242)' : 'rgb(74, 74, 90)'));
    const g = await p.evaluate(() => { const m = document.querySelector('.mini'), tx = m.querySelector('.mini-tx'), t = tx.children[0], c = tx.children[1], ring = m.querySelector('.mini-ring').getBoundingClientRect(), pp = m.querySelector('.mini-pp').getBoundingClientRect(), off = parseFloat(m.querySelector('.arc').getAttribute('stroke-dashoffset'));
      return { h: Math.round(m.getBoundingClientRect().height), order: t.classList.contains('mini-t') && c.tagName === 'SMALL', left: m.querySelector('.mini-left').textContent, ring: Math.round(ring.width), inside: Math.abs((ring.left + ring.width / 2) - (pp.left + pp.width / 2)) < 1, off, ell: getComputedStyle(t).textOverflow, sx: document.documentElement.scrollWidth <= innerWidth }; });
    ok(scheme + ': mini B: height 68, title over caption, time left m:ss, Play inside a 52 ring that has drained a bit', g.h === 68 && g.order && /^\d{1,2}:\d\d$/.test(g.left) && g.ring === 52 && g.inside && g.off >= 0 && g.ell === 'ellipsis' && g.sx);
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/mini-' + scheme + '.png' });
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
  // owner bug 2.12: in Follow the mini Play opens the Follow screen and plays there (no Follow time without the text); Pause stays on Home
  { const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }));
    await p.waitForSelector('#go'); await toTask(p, 'follow'); await p.waitForSelector('#kh .kl', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(500);
    if(await p.evaluate(() => document.querySelector('#play').dataset.st !== 'true')){ await p.click('#play'); await p.waitForTimeout(400); }
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('.mini'); await p.waitForTimeout(500);
    ok('Follow: leaving the screen pauses — mini on Home shows Play', await p.evaluate(() => !document.querySelector('.dlg') && document.querySelector('.mini-pp').getAttribute('aria-label') === 'Играть'));
    await p.click('.mini-pp'); await p.waitForSelector('.dlg.m-follow #kh .kl', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(800);
    ok('Follow: mini Play opens the Follow screen with the text and plays there', await p.evaluate(() => !!document.querySelector('.dlg.m-follow') && document.querySelector('#play').dataset.st === 'true'));
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(400);
    ok('Follow: app hidden → audio paused', await p.evaluate(() => document.querySelector('#play').dataset.st === 'false'));
    await ctx.close(); }
});
