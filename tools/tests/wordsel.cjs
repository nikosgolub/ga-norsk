// Tapped word highlighted (#7D7AFF dark / #5A57E0 light, underline 3) while the sheet is open; its blurred line becomes sharp; both reset on close.
const { run, base, SCHEMES } = require('./lib.cjs');
run('wordsel', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { scheme });
    await p.waitForSelector('#go'); await p.click('#go'); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { const w = document.querySelector('#kh .kl[data-k="2"] .kw'); w.click(); });
    await p.waitForSelector('.modal-sheet'); await p.waitForTimeout(1300);
    const r = await p.evaluate(() => { const w = document.querySelector('#kh .kl[data-k="2"] .kw'), cs = getComputedStyle(w); return { c: cs.webkitTextFillColor || cs.color, u: cs.textDecorationLine, f: getComputedStyle(w.closest('.kl')).filter }; });
    ok(scheme + ': word highlighted + underline, line sharp while the sheet is open', r.c === (scheme === 'light' ? 'rgb(90, 87, 224)' : 'rgb(125, 122, 255)') && /underline/.test(r.u) && (r.f === 'none' || parseFloat((r.f.match(/blur\(([^p]+)px/) || [0, 9])[1]) < 0.1));
    const h = await p.evaluate(() => { const bg = document.querySelector('.modal-bg'), l = document.querySelector('#kh .kl[data-k="2"]').getBoundingClientRect(), cs = getComputedStyle(bg); const t = parseFloat(bg.style.getPropertyValue('--ht')), b = parseFloat(bg.style.getPropertyValue('--hb')); return { cover: t <= l.top && b >= l.bottom, mask: /gradient/.test(cs.webkitMaskImage || cs.maskImage) }; });
    ok(scheme + ': scrim leaves the tapped line undimmed (UPDATE 1.12 A)', h.cover && h.mask);
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/wordsel-' + scheme + '.png' });
    await p.mouse.click(10, 60); await p.waitForTimeout(600);
    const a = await p.evaluate(() => { const w = document.querySelector('#kh .kl[data-k="2"] .kw'); return { sel: w.classList.contains('sel'), peek: w.closest('.kl').classList.contains('peek') }; });
    ok(scheme + ': highlight removed when the sheet closes', !a.sel && !a.peek);
    await ctx.close();
  }
});
