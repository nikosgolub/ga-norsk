// DAY-DONE.md (A): after the 3 h goal — pie full, «3 ч · цель дня выполнена», bar 100 %, «Все 6 блоков / на сегодня хватит», no block timer, nothing counted.
const { run, dk, base, SCHEMES } = require('./lib.cjs');
run('daydone', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const st = Object.assign(base(), { days: { [dk()]: { l: 11000, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 11000, f: 0, s: 0 }, heard: [], rec: {} } },
      blocks: { day: dk(), done: 6, cur: 0, breakUntil: 0, breakLong: true, pendingEnd: false, skips: 0 } });
    const [ctx, p] = await page(st, { scheme }); await p.waitForSelector('#bhl'); await p.waitForTimeout(400);
    const h = await p.evaluate(() => ({ now: document.querySelector('#rnow').textContent.replace(/\u00a0/g, " "), line: document.querySelector('#sline').textContent.replace(/\u00a0/g, " "), lab: document.querySelector('#bhl').textContent.replace(/\u00a0/g, " "), chk: !!document.querySelector('#bhl .dchk'), right: document.querySelector('#bleft').textContent.replace(/\u00a0/g, " "), bar: document.querySelector('#bstrip .f').style.width, pie: document.querySelector('#arc').getAttribute('d') }));
    console.log(scheme, JSON.stringify(h));
    ok(scheme + ': Home: «3 ч» · «цель дня выполнена», check + «Все 6 блоков» / «на сегодня хватит», bar 100 %, full pie', h.now === '3 ч' && h.line === 'цель дня выполнена' && h.chk && /Все 6 блоков/.test(h.lab) && h.right === 'на сегодня хватит' && parseFloat(h.bar) === 100 && /a36 36/.test(h.pie));
    await p.screenshot({ path: '/tmp/daydone-' + scheme + '.png', clip: { x: 0, y: 80, width: 393, height: 360 } });
    await p.click('#go'); await p.waitForSelector('.dlg'); await p.waitForTimeout(2500);
    const l = await p.evaluate(() => ({ timer: document.querySelector('#tring').hidden, lab: document.querySelector('#lbl').textContent.replace(/\u00a0/g, " "), bscr: !!document.querySelector('.bscr') }));
    const s = await p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')).blocks);
    ok(scheme + ': Listen: no block timer, «Все 6 блоков» caption, no break, blocks not counted', l.timer && /Все 6 блоков/.test(l.lab) && !l.bscr && s.done === 6 && s.cur === 0 && !s.pendingEnd);
    await ctx.close();
  }
});
