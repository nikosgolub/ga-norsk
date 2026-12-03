// E8 (AD 3.12): tapping the header countdown shows «До перерыва: N мин» under it for ~2 s; on the very first dialog open it shows once by itself.
const { run, base } = require('./lib.cjs');
run('trtip', async ({ ok, page }) => {
  const st = base(); delete st.hints.trtip;
  const [ctx, p] = await page(st, { w: 375, h: 667, scheme: 'light' }); await p.waitForSelector('#go');
  await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.click('[data-task="listen"]'); await p.waitForSelector('#tring b');
  await p.waitForTimeout(1300);
  const a = await p.evaluate(() => { const t = document.querySelector('.tr-tip'); const r = t && t.getBoundingClientRect(); return t && { on: t.classList.contains('on'), op: getComputedStyle(t).opacity, tx: t.textContent.replace(/\s/g, ' '), inV: r.left >= 0 && r.right <= innerWidth, seen: JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /state/i.test(k)) || '{}') || '{}') }; });
  ok('first open: the tip shows by itself, «До перерыва: N мин», inside the screen (' + JSON.stringify(a && a.tx) + ')', a && a.on && /^До перерыва: \d+ мин$/.test(a.tx) && a.inV);
  await p.waitForTimeout(2300);
  ok('it hides after ~2 s', await p.evaluate(() => !document.querySelector('.tr-tip').classList.contains('on')));
  await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('[data-task="listen"]'); await p.waitForSelector('#tring b'); await p.waitForTimeout(1300);
  ok('second open: no tip by itself', await p.evaluate(() => !document.querySelector('.tr-tip.on')));
  await p.click('#tring'); await p.waitForTimeout(400);
  ok('tap on the countdown shows the tip', await p.evaluate(() => !!document.querySelector('.tr-tip.on')));
  await ctx.close();
});
