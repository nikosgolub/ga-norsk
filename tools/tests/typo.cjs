// Typography audit: every heading / big number / paragraph — no one-short-word last line, no line ending with a short word
// (preposition), no «число / единица» split. Screens: onboarding ×4, breaks ×3, home, listen, stats ×4, cards, dialog cards.
const { run, dk, base } = require('./lib.cjs');
const SEL = 'h1,h2,.h1,.pg-t,.bscr-h,.bscr-p,.pop-h,.pop-p,.lt,.sub,.stot,.scmp,.dtx .num,#sline,.ob .h1,.ob-p,.remind,.mut,.empty-t,.bl';
const audit = (p, tag) => p.evaluate(([sel, tag]) => {
  const bad = [];
  document.querySelectorAll(sel).forEach(el => {
    if(!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    const r = document.createRange(), words = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while((n = w.nextNode())){ const re = /\S+/g; let m; while((m = re.exec(n.data))){ r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const rc = r.getClientRects()[0]; if(rc) words.push([m[0], Math.round(rc.top)]); } }
    if(!words.length) return;
    const lines = []; words.forEach(([t, top]) => { const l = lines.find(x => Math.abs(x.top - top) < 4); if(l) l.w.push(t); else lines.push({ top, w: [t] }); });
    if(lines.length < 2) return;
    const last = lines[lines.length - 1].w;
    const txt = el.textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
    if(last.length === 1 && last[0].replace(/[^\p{L}\d]/gu, '').length <= 4) bad.push(tag + ' | orphan «' + last[0] + '» in: ' + txt);
    lines.slice(0, -1).forEach(l => { const e = l.w[l.w.length - 1]; if(/^(в|на|и|к|с|у|о|а|по|за|до|от|из|не|ты|я|но|что|как|для|при|без)$/i.test(e) || /^\d+$/.test(e)) bad.push(tag + ' | line ends with «' + e + '» in: ' + txt); });
  });
  return bad;
}, [SEL, tag]);
run('typo', async ({ ok, page }) => {
  const all = [];
  for(const [w, h] of [[393, 852], [375, 667]]){
    const T = w + '';
    // onboarding
    let [ctx, p] = await page(Object.assign(base(), { onboarded: false }), { w, h }); await p.waitForSelector('.ob'); await p.waitForTimeout(400);
    for(let k = 0; k < 4; k++){ all.push(...await audit(p, T + ' onboarding ' + (k + 1))); if(k < 3){ await p.click('#next'); await p.waitForTimeout(700); } }
    await ctx.close();
    // breaks
    for(const [bl, tag] of [[{ done: 2, pendingEnd: true }, 'short break'], [{ done: 3, pendingEnd: true, breakLong: true }, 'long break'], [{ done: 6, pendingEnd: true, breakLong: true }, 'goal']]){
      [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'listen', sec: { l: 60, f: 0, s: 0 }, heard: [], rec: {} } }, blocks: Object.assign({ day: dk(), done: 0, cur: 0, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0 }, bl) }), { w, h });
      await p.waitForSelector('.pop-card'); await p.waitForTimeout(500); all.push(...await audit(p, T + ' ' + tag)); await ctx.close();
    }
    // home, listen, stats, cards
    const days = {}; for(let o = 0; o > -10; o--) days[dk(o)] = { l: 4320 + o * 300, f: 0, s: 0 };
    [ctx, p] = await page(Object.assign(base(), { days, path: { '01nor': { stage: 'listen', sec: { l: 4400, f: 0, s: 0 }, heard: [], rec: {} } } }), { w, h });
    await p.waitForSelector('#go'); await p.waitForTimeout(500); all.push(...await audit(p, T + ' home'));
    await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.waitForTimeout(400); all.push(...await audit(p, T + ' hub')); await p.click('[data-task="listen"]'); await p.waitForSelector('.listen'); await p.waitForTimeout(500); all.push(...await audit(p, T + ' listen')); await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('#go');
    await p.click('.tab[data-tab=stats]'); await p.waitForSelector('.sseg'); for(const per of ['day', 'week', 'month', 'year']){ await p.click(`.sseg [data-p=${per}]`); await p.waitForTimeout(250); all.push(...await audit(p, T + ' stats ' + per)); }
    await p.click('.tab[data-tab=cards]'); await p.waitForSelector('.fold'); await p.waitForTimeout(300); all.push(...await audit(p, T + ' cards'));
    await p.click('.fold'); await p.waitForSelector('.cseg'); await p.waitForTimeout(300); all.push(...await audit(p, T + ' dialog cards'));
    await ctx.close();
  }
  all.forEach(x => console.log('  ' + x));
  ok('no orphans / bad breaks in headings and paragraphs (' + all.length + ' found)', all.length === 0);
});
