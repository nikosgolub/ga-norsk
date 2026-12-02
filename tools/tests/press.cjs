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
  // owner 2.12: pressing the cover on Home scales the card, the thread dot stays exactly where it was
  { const dot = () => p.evaluate(() => { const r = document.querySelector('.ti.cur .nd').getBoundingClientRect(); return [r.left, r.top, r.width].map(v => Math.round(v * 100) / 100).join(); });
    await p.waitForTimeout(800); const d0 = await dot(), cv = await pressed(p, '.ti.cur .cv'); await p.mouse.move(cv.x, cv.y); await p.mouse.down(); await p.waitForTimeout(400);
    const d1 = await dot(), card = sc((await look(p, '.ti.cur .ccard')).t); await p.mouse.move(2, 2); await p.mouse.up(); await p.waitForTimeout(300);
    ok('cover pressed: card scales .985, thread dot does not move (' + d0 + ' → ' + d1 + ')', card === 0.985 && d0 === d1);
    await p.waitForSelector('#go'); }
  // primary blue button on Home
  let c = await pressed(p, '#go'); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(400);
  let s = await look(p, '#go'); ok('card and thread item around the pressed button do not scale', sc((await look(p, '.ccard')).t) === 1 && sc((await look(p, '.ti.cur')).t) === 1); ok('primary button pressed: scale .97 + brightness .95, haptic on pointerdown (' + s.t + ' ' + s.f + ')', sc(s.t) === 0.97 && /brightness\(0\.95\)/.test(s.f) && (await p.evaluate(() => window.__vib.length)) === 1);
  await p.mouse.move(0, 0); await p.mouse.up(); await p.waitForTimeout(300);
  await toTask(p, 'follow'); await p.waitForSelector('#play'); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__vib = []; });
  await p.waitForTimeout(1500);   // dock slide-in and the first play-state re-render settle
  c = await pressed(p, '#play'); await p.mouse.move(c.x, c.y); await p.mouse.down();
  await p.waitForFunction(() => (m => m && parseFloat(m[1]) < .9205)(/matrix\(([^,]+)/.exec(getComputedStyle(document.querySelector('#play')).transform)), null, { timeout: 1500 }).catch(() => {});
  s = await look(p, '#play'); ok('Play pressed: scale .92 + brightness .92 (' + s.t + ' ' + s.f + ')', sc(s.t) === 0.92 && /brightness\(0\.92\)/.test(s.f));
  await p.mouse.up(); await p.waitForTimeout(700);
  ok('Play: exactly one haptic tick per press', (await p.evaluate(() => window.__vib.length)) === 1);
  s = await look(p, '#play'); ok('Play released → back to scale 1', sc(s.t) === 1);
  await p.evaluate(() => { window.__vib = []; });
  c = await pressed(p, '#tr'); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(400);
  s = await look(p, '#tr'); ok('translate button pressed: scale .92 (' + s.t + ')', sc(s.t) === 0.92);
  await p.mouse.up(); ok('translate button: one haptic tick', (await p.evaluate(() => window.__vib.length)) === 1);
  // while audio «plays»: paused=false + timeupdate at 40/s (what the dock and mini-player get on a phone) — Play must still press
  await p.evaluate(async () => { const src = document.querySelector('script[type=module]').src; const P = await import(src.replace(/js\/[^?]+/, 'js/core/player.js')); const a = P.current().audio;
    Object.defineProperty(a, 'paused', { get: () => false, configurable: true }); a.dispatchEvent(new Event('play')); window.__tu = setInterval(() => a.dispatchEvent(new Event('timeupdate')), 25); });
  await p.waitForTimeout(500);
  c = await pressed(p, '#play'); await p.mouse.move(c.x, c.y); await p.mouse.down();
  await p.waitForFunction(() => (m => m && parseFloat(m[1]) < .9205)(/matrix\(([^,]+)/.exec(getComputedStyle(document.querySelector('#play')).transform)), null, { timeout: 1500 }).catch(() => {});
  s = await look(p, '#play'); ok('Play presses .92 while audio plays (timeupdate 40/s) (' + s.t + ')', sc(s.t) === 0.92);
  await p.mouse.move(0, 0); await p.mouse.up();
  await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('.mini-pp', { timeout: 8000 }).catch(() => {});
  if(await p.$('.mini-pp')){
    await p.waitForTimeout(400); c = await pressed(p, '.mini-pp'); await p.mouse.move(c.x, c.y); await p.mouse.down();
    await p.waitForFunction(() => (m => m && parseFloat(m[1]) < .9205)(/matrix\(([^,]+)/.exec(getComputedStyle(document.querySelector('.mini-pp')).transform)), null, { timeout: 1500 }).catch(() => {});
    s = await look(p, '.mini-pp'); const ma = await p.evaluate(() => [document.querySelector('.mini-pp').matches(':active'), document.elementFromPoint(...(r => [r.left + r.width / 2, r.top + r.height / 2])(document.querySelector('.mini-pp').getBoundingClientRect())).className.baseVal ?? document.elementFromPoint(0,0).className].join('|')); ok('[' + ma + '] ' + 'mini-player Play presses .92 while playing (' + s.t + ')', sc(s.t) === 0.92);
    await p.mouse.move(0, 0); await p.mouse.up();
  } else ok('mini-player shown after leaving the playing dialog', false);
  await p.evaluate(() => clearInterval(window.__tu));
  const dd = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); window.__vib = []; const m = await import(document.querySelector('script[type=module]').src.replace(/js\/[^?]+/, 'js/core/tg.js')); m.buzz('tap'); m.buzz('ok'); m.buzz('select'); return window.__vib.join(); });
  ok('tap then ok (same light feel) = one tick; select stays separate (' + dd + ')', dd === 'tap,sel');
  await ctx.close();
});
