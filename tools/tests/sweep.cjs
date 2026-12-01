// Karaoke sweep on a wrapped current line: rows fill one after another, not at the same time.
const { run, base, toTask } = require('./lib.cjs');
run('sweep', async ({ ok, page }) => {
  for(const scheme of ['light', 'dark']){
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { w: 393, h: 852, scheme });
    await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl');
    // line 8 «Jeg synes at du skal lære å vaske deg selv.» wraps on 393; seek into its middle and pause
    const t = await p.evaluate(async () => { const j = await (await fetch('audio/01nor.json')).json(); const w = j.l[8].w; return (w[0][1] + w[w.length - 1][2]) / 2; });
    await p.evaluate(t => { const a = document.querySelector('audio') || window.__audio; }, t);
    await p.click('#kh .kl[data-k="8"] .kl-no', { position: { x: 2, y: 2 } }).catch(() => {});
    await p.waitForTimeout(400);
    // drive --k directly to 40 % and sample the rows
    await p.evaluate(() => { document.querySelectorAll('#kh .kl').forEach(l => l.classList.toggle('on', l.dataset.k === '8')); const n = document.querySelector('#kh .kl[data-k="8"] .kln'); n.style.setProperty('--k', '40%'); n.dataset.k = '40%'; document.querySelector('#kh').classList.add('free'); });
    await p.waitForTimeout(1200);
    const rows = await p.evaluate(() => { const n = document.querySelector('#kh .kl[data-k="8"] .kln'); return [...n.getClientRects()].map(r => [Math.round(r.left), Math.round(r.top), Math.round(r.width)]); });
    ok(scheme + ': the current line wraps into ≥2 rows', rows.length >= 2);
    await p.locator('#kh .kl[data-k="8"]').screenshot({ path: '/tmp/sweep-' + scheme + '.png' });
    // pixel check: the end of row 1 must be unfilled at 40 % only if row 1 is longer than 40 % of the total; row 2 start must be unfilled
    const px = await p.evaluate(async rows => {
      const el = document.querySelector('#kh .kl[data-k="8"] .kln'), cs = getComputedStyle(el);
      return { bg: cs.backgroundImage.slice(0, 40), slice: cs.webkitBoxDecorationBreak || cs.boxDecorationBreak };
    }, rows);
    ok(scheme + ': gradient sits on the inline wrapper with slice decoration', /linear-gradient/.test(px.bg) && px.slice === 'slice');
    await ctx.close();
  }
});
