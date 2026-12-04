// done-cover SPEC (AD 4.12, owner): done rows on Home/Path show the cover like next rows (56 img, nb title, RU subtitle), dot centred, rail from first to last dot centre.
const { run, base, SIZES } = require('./lib.cjs');
const done = { stage: 'done', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} };
run('donecover', async ({ ok, page }) => {
  for(const [w, h] of SIZES){
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': done, '02nor': { stage: 'follow', sec: { l: 300, f: 0, s: 0 }, heard: [], rec: {} } } }), { w, h });
    await p.waitForSelector('.ccard'); await p.waitForTimeout(500);
    const chk = () => p.evaluate(() => { const th = document.querySelector('.thread'), d = th.querySelector('.ti.done'), n = th.querySelector('.ti.nx:not(.done):not(.is-cur)'), c = e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
      const nds = th.querySelectorAll('.nd'), tr = th.getBoundingClientRect(), cs = getComputedStyle(th, '::before');
      return { img: !!(d && d.querySelector('img') && d.querySelector('small')), hd: d && Math.round(d.getBoundingClientRect().height), hn: d && Math.max(56, Math.round(d.querySelector('.tx').getBoundingClientRect().height)),
        font: d && n && ['font', 'color'].every(k => getComputedStyle(d.querySelector('.tx b'))[k] === getComputedStyle(n.querySelector('.tx b'))[k]),
        dot: d && Math.abs(c(d.querySelector('.nd')) - c(d)) < 1, ok: d && !!d.querySelector('.nd.ok'),
        rail: (() => { const o = e => e.parentElement.offsetTop + e.offsetTop + e.offsetHeight / 2, a = o(nds[0]), b = o(nds[nds.length - 1]);   // layout offsets: rows rise with a transform
          return Math.abs(parseFloat(cs.top) - a) < 1.5 && Math.abs(th.clientHeight - parseFloat(cs.bottom) - b) < 1.5; })() }; });
    let R = await chk();
    ok(w + ' Home: 01 done row has cover + subtitle, next-row layout: height = max(56, text) (' + R.hd + '/' + R.hn + '), done dot centred, rail first→last dot', R.img && R.hd === R.hn && R.font && R.dot && R.ok && R.rail);
    await p.click('.ti.done'); await p.waitForSelector('.hub'); ok(w + ' done row opens the hub', true); await p.click('#bk'); await p.waitForSelector('.ccard');
    await p.click('.tab[data-tab="path"]'); await p.waitForSelector('.ti.done');
    await p.waitForTimeout(500);
    R = await chk();
    ok(w + ' Path: done row next-row layout (' + R.hd + '/' + R.hn + '), rail first→last dot', R.img && R.hd === R.hn && R.font && R.dot && R.rail);
    await ctx.close();
  }
});
