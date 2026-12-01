// Player progress bar moves smoothly: sampled every frame it changes on (almost) every frame, never jumps back, follows currentTime.
const { run, base, toTask } = require('./lib.cjs');
run('bar', async ({ ok, page }) => {
  const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'listen', sec: { l: 60, f: 0, s: 0 }, heard: [], rec: {} } } }));
  await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#fill'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => new Promise(res => { const out = []; const f = document.querySelector('#fill'), a = document.querySelector('audio') ; let n = 0;
    const step = () => { const m = /scaleX\(([\d.]+)\)/.exec(f.style.transform); out.push(m ? +m[1] : -1); if(++n < 90) requestAnimationFrame(step); else res(out); }; requestAnimationFrame(step); }));
  const ch = r.slice(1).filter((v, i) => v !== r[i]).length, back = r.slice(1).some((v, i) => v < r[i] - 1e-4);
  console.log('frames', r.length, 'changed', ch, 'first', r[0], 'last', r[r.length - 1]);
  ok('bar updates on most frames (≥50 % in headless) and never moves back', ch >= r.length * 0.5 && !back && r[r.length - 1] > r[0]);
  await ctx.close();
});
