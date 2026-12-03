// EASY-START SPEC §1 (AD 3.12, owner): first 14 days the Home day line says «день засчитан от 10 минут» → «день засчитан · цель 3 ч»
// after 10 min, never «минимум»; from day 15 the old lines. Onboarding slides 2 and 4: new copy, title fits, no one-word last line at 375.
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
  for(const [off, min, want, T] of [[-2, 0, 'день засчитан от 10 минут', 'day 3, 0 min'], [-2, 12, 'день засчитан · цель 3 ч', 'day 3, 12 min'], [-13, 100, 'день засчитан · цель 3 ч', 'day 14, 100 min'],
                                     [-19, 12, 'цель 3 ч, минимум 1,5 ч', 'day 20, 12 min'], [-14, 0, 'цель 3 ч, минимум 1,5 ч', 'day 15, 0 min']]){
    const [ctx, p] = await page(st(off, min)); await p.waitForSelector('#sline');
    const l = await line(p); ok(T + ': «' + l + '»', l === want); await ctx.close();
  }
  { const [ctx, p] = await page(Object.assign(st(-2, 0), { lang: 'en' })); await p.waitForSelector('#sline');
    const l = await line(p); ok('EN day 3: «' + l + '»', l === 'a day counts from 10 minutes'); await ctx.close(); }
  { const s = base(); delete s.startedAt; const [ctx, p] = await page(s); await p.waitForSelector('#sline');
    const r = await p.evaluate(() => { dispatchEvent(new Event('pagehide')); return (JSON.parse(localStorage.getItem('ga2_state')) || {}).startedAt; });
    ok('existing user without startedAt → starts today (' + r + '), easy line', r === (await p.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })) && (await line(p)) === 'день засчитан от 10 минут');
    await ctx.close(); }
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const [ctx, p] = await page(st(-2, 0), { w, h, scheme }); await p.waitForSelector('#go');
    await p.evaluate(() => { const e = document.querySelector('#how'); e.scrollIntoView(); e.click(); }); await p.waitForSelector('.ob-p');
    for(let k = 0; k < 4; k++){
      if(k) { await p.click('#next'); await p.waitForTimeout(350); }
      const txt = await p.textContent('.ob-p'), o = await orphans(p), fit = await p.evaluate(() => { const h = document.querySelector('.ob .h1'); return h.scrollWidth <= h.clientWidth; });
      const copy = k === 1 ? /Несколько дней не различать слова — нормально\./.test(txt.replace(/\s/g, ' ')) : k === 3 ? /^Первые две недели день засчитан уже от 10 минут/.test(txt.replace(/\s/g, ' ')) : true;
      ok(`${scheme} ${w}: slide ${k + 1} copy, title fits, no one-word last line (${o.join(' | ')})`, copy && fit && !o.length);
    }
    await ctx.close();
  }
});
