// HOME-FOOT SPEC (AD 2.12, owner): «Как это работает» + «Как пользоваться» live in the centred Home footer (how → guide → author → version,
// links ≥ 44 high, no chevrons, no .link-row); list rows have no hanging indent — the subtitle starts under the number (Home, Path, Cards).
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
const CARDS = { list: [{ n: 'mamma', r: 'мама', d: '01nor' }, { n: 'vann', r: 'вода', d: '02nor' }], sets: [] };
const st = () => Object.assign(base(), { news: { w1: true }, cards: CARDS });
const flush = (p, sel, sub) => p.evaluate(([sel, sub]) => [...document.querySelectorAll(sel)].filter(r => r.querySelector('.dn') && r.querySelector(sub)).map(r => {
  const d = r.querySelector('.dn').getBoundingClientRect().left, s = r.querySelector(sub).getBoundingClientRect().left; return Math.round((s - d) * 10) / 10; }), [sel, sub]);
run('homefoot', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(st(), { w, h, scheme });
    await p.waitForSelector('#go');
    const F = await p.evaluate(() => { const a = document.querySelector('.about'), k = [...a.children];
      return { ids: k.map(e => e.id), noRow: !document.querySelector('.link-row'), h: k.slice(0, 3).map(e => e.getBoundingClientRect().height), chev: k.slice(0, 3).some(e => /›/.test(e.textContent)),   // stage C3: only the version line ends with «›»
        mid: k.every(e => { const r = e.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - innerWidth / 2) < 1; }) }; });
    ok(T + ': footer how → guide → author → abv (' + F.ids + '), no .link-row, links ≥ 44, centred, no chevrons on the links', F.ids.join() === 'how,guide,author,abv' && F.noRow && F.h.every(x => x >= 44) && F.mid && !F.chev);
    const H = await flush(p, '.thread .ti.nx', 'small');
    ok(T + ': Home rows: subtitle starts under the number (' + H + ')', H.length >= 2 && H.every(x => Math.abs(x) <= 0.5));
    await p.click('.tab[data-tab=path]'); await p.waitForSelector('.ti.nx small');
    const P = await flush(p, '.ti.nx', 'small');
    ok(T + ': Path rows: subtitle under the number (' + P.length + ' rows)', P.length >= 5 && P.every(x => Math.abs(x) <= 0.5));
    await p.click('.tab[data-tab=cards]'); await p.waitForSelector('.crow.fold');
    const C = await flush(p, '.crow.fold', '.ctx-b > span');
    ok(T + ': Cards rows: meta under the number (' + C + ')', C.length >= 1 && C.every(x => Math.abs(x) <= 0.5));
    await ctx.close();
  }
});
