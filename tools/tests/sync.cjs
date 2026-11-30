// Cloud sync (Telegram CloudStorage emulated by a shared in-memory map): phone → cloud → laptop merge, empty device restore.
const { run, dk, base } = require('./lib.cjs');
run('sync', async ({ b, ok }) => {
  const cloud = new Map();
  const mkCtx = async () => { const ctx = await b.newContext({ viewport: { width: 393, height: 852 } }); await ctx.route('**/telegram-web-app.js', r => r.fulfill({ body: '', contentType: 'text/javascript' }));
    await ctx.exposeBinding('cget', (_, ks) => { const o = {}; ks.forEach(k => { if(cloud.has(k)) o[k] = cloud.get(k); }); return o; }); await ctx.exposeBinding('cset', (_, k, v) => { cloud.set(k, v); return true; }); await ctx.exposeBinding('cdel', (_, k) => { cloud.delete(k); return true; }); return ctx; };
  const init = seed => { if(seed && !localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(seed));
    window.Telegram = { WebApp: { initData: 'x', colorScheme: 'light', platform: 'tdesktop', version: '8.0', ready(){}, expand(){}, isVersionAtLeast: () => true, onEvent(){}, setHeaderColor(){}, setBackgroundColor(){}, safeAreaInset: { top: 0 }, contentSafeAreaInset: { top: 0 }, BackButton: { show(){}, hide(){}, onClick(){} }, disableVerticalSwipes(){}, enableVerticalSwipes(){},
      CloudStorage: { setItem(k, v, cb){ window.cset(k, v).then(() => cb && cb(null, true)); }, removeItem(k, cb){ window.cdel(k).then(() => cb && cb(null, true)); }, getItem(k, cb){ window.cget([k]).then(o => cb(null, o[k] || '')); }, getItems(ks, cb){ window.cget(ks).then(o => cb(null, o)); } } } }; };
  const open = async seed => { const ctx = await mkCtx(), p = await ctx.newPage(); await p.addInitScript(init, seed); await p.goto(process.env.APP_URL || 'http://localhost:8765/'); return [ctx, p]; };
  const phone = Object.assign(base(), { ts: 2000, days: { [dk()]: { l: 3000, f: 600, s: 0 }, [dk(-1)]: { l: 1800, f: 0, s: 0 } }, path: { '01nor': { stage: 'follow', sec: { l: 3000, f: 600, s: 0 }, heard: [], rec: {} }, '02nor': { stage: 'listen', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {} } } });
  let [ctx, p] = await open(phone); await p.waitForSelector('#go'); await p.waitForTimeout(2500); ok('phone pushes its state to the cloud', cloud.has('ga2_i') && cloud.has('ga2_s0')); await ctx.close();
  const laptop = Object.assign(base(), { ts: 1000, days: { [dk(-3)]: { l: 1200, f: 0, s: 0 } }, path: { '03nor': { stage: 'listen', sec: { l: 600, f: 0, s: 0 }, heard: [], rec: {} } } });
  [ctx, p] = await open(laptop); await p.waitForSelector('#go'); await p.waitForTimeout(2500);
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')));
  ok('laptop gets the phone progress and keeps its own', s.days[dk()] && s.days[dk()].l === 3000 && s.days[dk(-1)] && s.days[dk(-3)] && s.path['01nor'] && s.path['01nor'].stage === 'follow' && s.path['02nor'] && s.path['03nor']); await ctx.close();
  [ctx, p] = await open(null); await p.waitForTimeout(3000); const s2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state') || '{}'));
  ok('an empty device restores from the cloud', s2.path && s2.path['01nor'] && s2.days[dk()] && s2.days[dk()].l === 3000); await ctx.close();
});
