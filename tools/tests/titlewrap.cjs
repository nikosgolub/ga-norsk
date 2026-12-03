// AD 3.12 (home stage C): «Продолжить» stays above the tab bar at 375×667 for every dialogue title. A wrapped title switches the cover
// to 8:3 (.ccard.wrap); a one-line title keeps 16:7. The title is swapped in place and a resize re-runs the fit.
const { run, base, SCHEMES } = require('./lib.cjs');
run('titlewrap', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const [ctx, p] = await page(base(), { w: 375, h: 667, scheme }); await p.waitForSelector('.ccard .ct'); await p.waitForTimeout(500);
    const r = await p.evaluate(async () => {
      const v = (document.querySelector('script[type=module]').src.match(/\?v=\w+/) || [''])[0];
      const { DIALOGS } = await import('/js/data/dialogs.js' + v), { nbTitle } = await import('/js/screens/path.js' + v);
      const h = document.querySelector('.ccard .ct'), c = document.querySelector('.ccard'), cv = c.querySelector('.cv'), lh = parseFloat(getComputedStyle(h).lineHeight), bad = [];
      let wraps = 0;
      for(const d of DIALOGS){
        h.innerHTML = nbTitle(d); dispatchEvent(new Event('resize')); await new Promise(r => requestAnimationFrame(r));
        const two = h.getBoundingClientRect().height > lh * 1.5, ratio = cv.getBoundingClientRect().width / cv.getBoundingClientRect().height; if(two) wraps++;
        const btn = document.querySelector('#go').getBoundingClientRect().bottom + scrollY, tab = document.querySelector('.ftr').getBoundingClientRect().top + scrollY;
        if(!(btn < tab) || two !== c.classList.contains('wrap') || Math.abs(ratio - (two ? 8 / 3 : 16 / 7)) > 0.05) bad.push(h.textContent + ' ' + Math.round(btn) + '/' + Math.round(tab) + ' r' + ratio.toFixed(2));
      }
      return { n: DIALOGS.length, wraps, bad };
    });
    ok(scheme + ': all ' + r.n + ' titles keep «Продолжить» above the tab bar at 375×667, wrapped (' + r.wraps + ') → 8:3, one line → 16:7 (' + (r.bad.join(' | ') || 'ok') + ')', r.n === 30 && r.wraps > 0 && !r.bad.length);
    await ctx.close();
  }
});
