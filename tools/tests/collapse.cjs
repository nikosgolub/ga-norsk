// COLLAPSE SPEC 2.12: on Follow/Speak the sheet header scrolls away with the lines; then a compact title (15/700, no «· N») fades into the
// Back row, left after Back, ellipsis before the ring; tap → back to the top. Back row height never changes. Listen has none.
const { run, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const LONG = 'Hvordan var det da du var liten?';
run('collapse', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of SIZES) for(const task of ['follow', 'speak']){
    const T = scheme + ' ' + w + ' ' + task;
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'speak', sec: { l: 900, f: 300, s: 900 }, heard: [], rec: {} } } }), { w, h, scheme });
    await p.waitForSelector('#go'); await toTask(p, task); await p.waitForSelector('#kh .kl', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(600);
    if(task === 'follow' && await p.evaluate(() => document.querySelector('#play').dataset.st === 'true')){ await p.click('#play'); await p.waitForTimeout(300); }   // autoscroll would pull the list back
    const look = () => p.evaluate(() => { const t = document.querySelector('#dtt'), b = document.querySelector('#bk').getBoundingClientRect(), r = t.getBoundingClientRect(), g = document.querySelector('#tring').getBoundingClientRect(), top = document.querySelector('.dlg-top').getBoundingClientRect();
      return { op: +getComputedStyle(t).opacity, txt: t.textContent, fs: getComputedStyle(t).fontSize, fw: getComputedStyle(t).fontWeight, gapL: Math.round(r.left - b.right), gapR: Math.round(g.left - r.right), mid: Math.abs((r.top + r.bottom) / 2 - (b.top + b.bottom) / 2), rowH: Math.round(top.height), ell: t.scrollWidth > t.clientWidth, sc: document.querySelector('#sc').scrollTop }; });
    const a = await look();
    ok(T + ': at the top the compact title is hidden', a.op === 0 && a.sc === 0);
    await p.evaluate(() => document.querySelector('#sc').scrollTo(0, 300)); await p.waitForTimeout(700);
    const b = await look();
    ok(T + ': scrolled past the header → compact title shown, no «· N», 15/700, 12 px after Back, centred, row height unchanged (' + JSON.stringify(b) + ')', b.op === 1 && !/·/.test(b.txt) && b.fs === '15px' && b.fw === '700' && b.gapL === 12 && b.gapR >= 12 && b.mid < 1 && b.rowH === a.rowH);
    await p.evaluate(t => { document.querySelector('#dtt').textContent = t; }, LONG); await p.waitForTimeout(100);
    const c = await look();
    if(w === 375) ok(T + ': longest title ellipsized, clear of the ring', c.ell && c.gapR >= 12);
    await p.click('#dtt'); await p.waitForTimeout(900);
    const d = await look();
    ok(T + ': tap → back to the top, compact title hidden again', d.sc === 0 && d.op === 0);
    await ctx.close();
  }
  const [ctx, p] = await page(base());
  await p.waitForSelector('#go'); await toTask(p, 'listen'); await p.waitForSelector('.dlg .listen');
  ok('Listen: no compact title', !(await p.$('#dtt')));
  await ctx.close();
});
