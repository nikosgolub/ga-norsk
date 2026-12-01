const { run, base, toTask } = require('./lib.cjs');
run('tr-toggle', async ({ ok, page }) => {
  const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { scheme: 'dark' });
  await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(800);
  for(let i = 0; i < 4; i++){ await p.click('#tr', { timeout: 5000 }); await p.waitForTimeout(400); }
  const s = await p.evaluate(() => ({ on: document.querySelectorAll('#kh .kl.on').length, focus: document.querySelector('#kh').classList.contains('focus'), free: document.querySelector('#kh').classList.contains('free'), play: document.querySelector('#play').getAttribute('aria-label'), modal: document.querySelectorAll('.modal,.modal-bg').length, top: document.elementFromPoint(200, 600) && document.elementFromPoint(200, 600).className }));
  console.log(JSON.stringify(s));
  const t0 = Date.now(); await p.click('#play', { timeout: 5000 }); await p.waitForTimeout(300); console.log('click took', Date.now() - t0);
  ok('after toggling translation the screen stays alive (current line, clickable play)', s.on === 1 && !s.modal);
  await ctx.close();
});
