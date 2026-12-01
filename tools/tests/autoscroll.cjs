// Follow auto-scroll: the list follows EVERY line (no pause after its own scroll), focus never flashes to «free» without a finger,
// and after the loop wraps the list returns to the first line right away.
const { run, base, toTask } = require('./lib.cjs');
run('autoscroll', async ({ ok, page }) => {
  const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { w: 375, h: 667 });
  await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 });
  const sample = () => p.evaluate(() => { const sc = document.querySelector('#sc'), on = document.querySelector('#kh .kl.on'), a = document.querySelector('audio'); return { k: on ? +on.dataset.k : -1, free: document.querySelector('#kh').classList.contains('free'), rel: on ? (on.getBoundingClientRect().top - sc.getBoundingClientRect().top) / sc.clientHeight : null, t: document.querySelector('#cur').textContent }; });
  let frees = 0, late = 0, n = 0, lastK = -2, since = 0, maxK = 0;
  for(let i = 0; i < 70; i++){ const s = await sample(); n++; if(s.free) frees++; if(s.k !== lastK){ lastK = s.k; since = 0; } else since += 200; if(s.k > maxK) maxK = s.k; if(s.k >= 3 && since >= 1000 && (s.rel < 0.05 || s.rel > 0.45)) late++; await p.waitForTimeout(200); }
  console.log('samples', n, 'free', frees, 'late', late, 'max line', maxK);
  ok('no «free» flashes without a finger', frees === 0);
  ok('every line is followed (current line stays near the top third)', late === 0 && maxK >= 4);
  // loop wrap: jump near the end and wait for the restart
  { const r = await p.locator('#trk').boundingBox(); await p.mouse.click(r.x + r.width * 0.97, r.y + r.height / 2); }
  await p.waitForTimeout(3500);
  const w = await sample(); console.log('after wrap', JSON.stringify(w));
  ok('after the loop wraps the first lines are on screen at once', w.k <= 1 && w.rel !== null && w.rel < 0.45 && w.rel >= 0);
  await ctx.close();
});
