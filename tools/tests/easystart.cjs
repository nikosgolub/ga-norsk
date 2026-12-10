// Owner 10.12 (Zamyatkin book): EASY-START removed — a day counts only at 3 h, Home line is always «цель 3 ч». Onboarding slides 2 and 4: new copy, title fits, no one-word last line at 375.
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
const ds = off => { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const st = (startOff, min) => Object.assign(base(), { startedAt: ds(startOff), days: min ? { [ds(0)]: { l: min * 60, f: 0, s: 0 } } : {} });
const line = p => p.evaluate(() => document.querySelector('#sline').textContent.replace(/\s/g, ' '));
const orphans = p => p.evaluate(() => [...document.querySelectorAll('.ob-p p, .ob-p')].filter(el => !el.querySelector('p')).filter(el => {   // last line = one word (nbsp-glued pairs count as two)
  const lines = new Map(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for(let tn; (tn = walk.nextNode());) for(const m of tn.textContent.matchAll(/[^ \t\n]+/g)){
    const r = document.createRange(); r.setStart(tn, m.index); r.setEnd(tn, m.index + m[0].length);
    const rc = r.getClientRects()[0]; if(!rc) continue; const top = Math.round(rc.top / 4);
    lines.set(top, (lines.get(top) || 0) + m[0].split(/\s/).length);
  }
  const k = [...lines.keys()].sort((a, b) => a - b); return k.length > 1 && lines.get(k[k.length - 1]) < 2;
}).map(el => el.textContent.slice(0, 40)));
run('easystart', async ({ ok, page }) => {
  for(const [off, min, want, T] of [[-2, 0, 'цель 3 ч', 'day 3, 0 min'], [-2, 12, 'цель 3 ч', 'day 3, 12 min'], [-19, 100, 'цель 3 ч', 'day 20, 100 min']]){
    const [ctx, p] = await page(st(off, min)); await p.waitForSelector('#sline');
    const l = await line(p); ok(T + ': «' + l + '» (no 10-min / easy-start line, owner 10.12)', l === want); await ctx.close();
  }
  { const [ctx, p] = await page(Object.assign(st(-2, 0), { lang: 'en' })); await p.waitForSelector('#sline');
    const l = await line(p); ok('EN day 3: «' + l + '»', l === 'goal 3 h'); await ctx.close(); }
  { const s = Object.assign(st(-1, 0), { days: { [ds(-1)]: { l: 3600, f: 0, s: 0 }, [ds(-2)]: { l: 10800, f: 0, s: 0 } } });
    const [ctx, p] = await page(s); await p.waitForSelector('#sline');
    const n = await p.evaluate(() => { const e = document.querySelector('#skpill b'); return e ? e.textContent : ''; });
    ok('streak counts only 3 h days: yesterday 1 h breaks it (chip «' + n + '»)', n === ''); await ctx.close(); }
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const [ctx, p] = await page(st(-2, 0), { w, h, scheme }); await p.waitForSelector('#go');
    await p.evaluate(() => { const e = document.querySelector('#how'); e.scrollIntoView(); e.click(); }); await p.waitForSelector('.ob-p');
    for(let k = 0; k < 4; k++){
      if(k) { await p.click('#next'); await p.waitForTimeout(350); }
      const txt = (await p.textContent('.ob-p')).replace(/\u2060/g, ''), o = await orphans(p), fit = await p.evaluate(() => { const h = document.querySelector('.ob .h1'); return h.scrollWidth <= h.clientWidth; });
      const copy = k === 1 ? /Первые 2–3 дня — без текста\. Первые диалоги занимают неделю-две и больше\./.test(txt.replace(/\s/g, ' ')) : k === 3 ? /^День засчитан, только если было три часа/.test(txt.replace(/\s/g, ' ')) : true;
      ok(`${scheme} ${w}: slide ${k + 1} copy, title fits, no one-word last line (${o.join(' | ')})`, copy && fit && !o.length);
    }
    await ctx.close();
  }
});
