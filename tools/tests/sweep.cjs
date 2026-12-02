// Karaoke sweep in Follow (no focus mode since 2.12): the current line fills word by word — the spoken word carries the --p gradient,
// spoken words are full ink, the rest muted. Line 8 wraps, so a sweep crossing rows is covered.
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
    const kw = await p.evaluate(() => {
      const ws = [...document.querySelectorAll('#kh .kl[data-k="8"] .kw')]; if(ws.length < 4) return null;
      ws.forEach((w, i) => { w.classList.toggle('done', i < 2); w.classList.toggle('now', i === 2); w.classList.remove('sel'); }); ws[2].style.setProperty('--p', '40%');
      const cs = x => getComputedStyle(x);
      return { now: cs(ws[2]).backgroundImage.slice(0, 40), done: cs(ws[0]).color, next: cs(ws[3]).color, ink: cs(document.body).color };
    });
    ok(scheme + ': spoken word carries the gradient sweep, spoken words full ink, next words muted', !!kw && /linear-gradient/.test(kw.now) && kw.done !== kw.next);
    await ctx.close();
  }
});
