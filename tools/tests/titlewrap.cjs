// AD 3.12 (home stage B): «Продолжить» stays above the tab bar at 375×667 only while the Home card title is one line.
// Fails if any dialogue's nb title would wrap in the current card at 375, so a long title is caught before it ships.
const { run, base } = require('./lib.cjs');
run('titlewrap', async ({ ok, page }) => {
  const [ctx, p] = await page(base(), { w: 375, h: 667 }); await p.waitForSelector('.ccard .ct'); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    const v = [...document.scripts].map(s => s.src).concat([...document.querySelectorAll('link[rel=modulepreload]')].map(l => l.href)).join(' ');
    const { DIALOGS } = await import('/js/data/dialogs.js' + ((v.match(/\?v=\w+/) || [''])[0]));
    const { nbTitle } = await import('/js/screens/path.js' + ((v.match(/\?v=\w+/) || [''])[0]));
    const h = document.querySelector('.ccard .ct'), lh = parseFloat(getComputedStyle(h).lineHeight), keep = h.innerHTML, bad = [];
    for(const d of DIALOGS){ h.innerHTML = nbTitle(d); if(h.getBoundingClientRect().height > lh * 1.5) bad.push(h.textContent); }
    h.innerHTML = keep; return { n: DIALOGS.length, bad };
  });
  ok('all ' + r.n + ' dialogue titles fit on one line in the Home card at 375 (' + (r.bad.join(' | ') || 'none wrap') + ')', r.n > 0 && !r.bad.length);
  await ctx.close();
});
