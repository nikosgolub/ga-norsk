// PRESS FEEDBACK 2.12 (owner via AD): round controls scale .92 + brightness .92 while pressed, pills .97 + .95, cards .985;
// haptic on pointerdown (light tap for Play/primary, select for speed + scrubber), one tick per press (no double buzz).
const { run, base, toTask } = require('./lib.cjs');
const pressed = (p, sel) => p.evaluate(async s => { const el = document.querySelector(s); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const look = (p, sel, inner) => p.evaluate(([s, i]) => { const el = document.querySelector(s); const x = i ? el.querySelector(i) : el; const cs = getComputedStyle(x); return { t: cs.transform, f: cs.filter }; }, [sel, inner]);
const sc = t => { const m = /matrix\(([^,]+)/.exec(t); return m ? Math.round(parseFloat(m[1]) * 1000) / 1000 : 1; };
run('press', async ({ ok, page }) => {
  const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { w: 393, h: 852,
    init: st => { if(st && !localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(st)); window.__vib = [];
      addEventListener('DOMContentLoaded', () => { const H = window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback; if(H){ H.impactOccurred = k => { window.__vib.push('tap'); return H; }; H.selectionChanged = () => { window.__vib.push('sel'); return H; }; } }); } });
  await p.waitForSelector('#go');
  // primary blue button on Home
  let c = await pressed(p, '#go'); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(400);
  let s = await look(p, '#go'); ok('card and thread item around the pressed button do not scale', sc((await look(p, '.ccard')).t) === 1 && sc((await look(p, '.ti.cur')).t) === 1); ok('primary button pressed: scale .97 + brightness .95, haptic on pointerdown (' + s.t + ' ' + s.f + ')', sc(s.t) === 0.97 && /brightness\(0\.95\)/.test(s.f) && (await p.evaluate(() => window.__vib.length)) === 1);
  await p.mouse.move(0, 0); await p.mouse.up(); await p.waitForTimeout(300);
  await toTask(p, 'follow'); await p.waitForSelector('#play'); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__vib = []; });
  await p.waitForTimeout(1500);   // dock slide-in and the first play-state re-render settle
  c = await pressed(p, '#play'); await p.mouse.move(c.x, c.y); await p.mouse.down();
  await p.waitForFunction(() => /0\.92/.test(getComputedStyle(document.querySelector('#play')).transform), null, { timeout: 1500 }).catch(() => {});
  s = await look(p, '#play'); ok('Play pressed: scale .92 + brightness .92 (' + s.t + ' ' + s.f + ')', sc(s.t) === 0.92 && /brightness\(0\.92\)/.test(s.f));
  await p.mouse.up(); await p.waitForTimeout(700);
  ok('Play: exactly one haptic tick per press', (await p.evaluate(() => window.__vib.length)) === 1);
  s = await look(p, '#play'); ok('Play released → back to scale 1', sc(s.t) === 1);
  await p.evaluate(() => { window.__vib = []; });
  c = await pressed(p, '#rate'); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(400);
  s = await look(p, '#rate'); ok('speed pill pressed: scale .92 (' + s.t + ')', sc(s.t) === 0.92);
  await p.mouse.up(); ok('speed pill: one haptic tick', (await p.evaluate(() => window.__vib.length)) === 1);
  const dd = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); window.__vib = []; const m = await import(document.querySelector('script[type=module]').src.replace(/js\/[^?]+/, 'js/core/tg.js')); m.buzz('tap'); m.buzz('ok'); m.buzz('select'); return window.__vib.join(); });
  ok('tap then ok (same light feel) = one tick; select stays separate (' + dd + ')', dd === 'tap,sel');
  await ctx.close();
});
