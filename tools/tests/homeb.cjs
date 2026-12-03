// HOME-CRITIQUE stage B (AD 3.12): «Продолжить» resumes the last task with sound, the cover opens the hub, «Начать» (no task) → hub;
// the main button above the tab bar at 375×667; ring = current half-hour; «0 мин»; streak chip → sheet with the 10-minute rule.
const { run, dk, base, SCHEMES } = require('./lib.cjs');
run('homeb', async ({ ok, page }) => {
  const mk = (last, cur = 900, l = 0) => Object.assign(base(), { days: l ? { [dk()]: { l, f: 0, s: 0 } } : {},
    path: { '01nor': Object.assign({ stage: 'listen', sec: { l, f: 0, s: 0 }, heard: [], rec: {} }, last ? { last } : {}) },
    blocks: { day: dk(), done: 0, cur, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0 } });
  for(const scheme of SCHEMES){
    const [ctx, p] = await page(mk('follow'), { w: 375, h: 667, scheme }); await p.waitForSelector('#go'); await p.waitForTimeout(600);
    const g = await p.evaluate(() => { const b = document.querySelector('#go').getBoundingClientRect(), f = document.querySelector('.ftr').getBoundingClientRect(), r = document.querySelector('#dring'), c = +r.dataset.c, off = +r.querySelector('.arc').getAttribute('stroke-dashoffset'), n = document.querySelector('#rnow');
      return { bottom: Math.round(b.bottom), ftr: Math.round(f.top), frac: +(1 - off / c).toFixed(2), num: n.textContent.replace(/\s/g, ' '), fs: getComputedStyle(n).fontSize + '/' + getComputedStyle(n).lineHeight, cv: Math.round(document.querySelector('.ccard .cv').getBoundingClientRect().height), cw: document.querySelector('.ccard .cv').getBoundingClientRect().width, lab: [...document.querySelectorAll('.bs-lab span')].map(s => s.textContent.replace(/\s/g, ' ')).join('|'), verb: document.querySelector('#go').textContent }; });
    ok(scheme + ' 375×667: «Продолжить» above the tab bar, cover 16:7, «0 мин» 32/36, ring = half-hour (900 s → 0.5), axis «0|3 ч» (' + JSON.stringify(g) + ')',
      g.verb === 'Продолжить' && g.bottom < g.ftr && Math.abs(g.cv - g.cw * 7 / 16) < 2 && g.num === '0 мин' && g.fs === '32px/36px' && g.frac === 0.5 && g.lab === '0|3 ч');
    if(scheme === 'light'){
      await p.click('#go'); await p.waitForSelector('.dlg'); await p.waitForTimeout(800);
      const d = await p.evaluate(() => ({ follow: document.querySelector('.dlg').classList.contains('m-follow') && !document.querySelector('.dlg').classList.contains('m-speak'), playing: !!(window.__gaAudio() && !window.__gaAudio().paused) }));
      ok('«Продолжить» → the last task (Follow) with sound (' + JSON.stringify(d) + ')', d.follow && d.playing);
      await p.click('#bk'); await p.waitForSelector('#go'); await p.waitForTimeout(300); await p.click('.ccard .cv'); await p.waitForSelector('.hub', { timeout: 5000 }).catch(() => {});
      ok('a tap on the cover opens the hub', !!(await p.$('.hub')));
    }
    await ctx.close();
  }
  { const [ctx, p] = await page(mk(null, 0)); await p.waitForSelector('#go');
    const v = await p.textContent('#go'); await p.click('#go'); await p.waitForSelector('.hub', { timeout: 5000 }).catch(() => {});
    ok('no task yet: «Начать» → hub (' + v + ')', v === 'Начать' && !!(await p.$('.hub'))); await ctx.close(); }
  { const s = mk('listen', 0, 1500); const [ctx, p] = await page(s); await p.waitForSelector('#skpill'); await p.click('#skpill'); await p.waitForTimeout(500);
    const t = (await p.evaluate(() => (document.querySelector('.ws') || {}).textContent || '')).replace(/\s/g, ' ');
    ok('streak chip → sheet with the 10-minute rule (' + t + ')', /День засчитывается от 10 минут занятий/.test(t) && /Цель дня — 3 часа/.test(t)); await ctx.close(); }
});
