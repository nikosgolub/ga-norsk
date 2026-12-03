// TITLE-ROW SPEC 2.12 (replaces COLLAPSE): Follow/Speak have no sheet header; the top row = title 15/700 (no «· N») + «Диалог N» under it,
// ring + timer on the right with the timer digits on the title's text baseline; the sheet starts ~24 px above the first line; the longest
// title fits at 375 in Telegram (native Back, our Back hidden). Listen keeps its own layout.
const { run, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const LONG = 'Hvordan var det da du var liten?';
const measure = p => p.evaluate(() => {
  const mk = el => { const m = document.createElement('span'); m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; el.appendChild(m); const y = m.getBoundingClientRect().bottom; m.remove(); return y; };
  const tt = document.querySelector('#dtt'), b = tt.querySelector('b'), sm = tt.querySelector('small'), tb = document.querySelector('#tring b'), top = document.querySelector('.dlg-top').getBoundingClientRect();
  const sh = document.querySelector('.sheet').getBoundingClientRect(), first = (document.querySelector('.sheet-in > .pr-row') || document.querySelector('#kh .kl')).getBoundingClientRect();
  return { hd: !!document.querySelector('.sh-hd'), txt: b.textContent, cap: sm.textContent.replace(/\s+/g, ' '), fs: getComputedStyle(b).fontSize, fw: getComputedStyle(b).fontWeight, cfs: getComputedStyle(sm).fontSize,
    d: Math.abs(mk(b) - mk(tb)), rowH: Math.round(top.height), pad: Math.round(first.top - sh.top), ell: b.scrollWidth > b.clientWidth, gapR: Math.round(document.querySelector('#tring').getBoundingClientRect().left - b.getBoundingClientRect().right) };
});
run('titlerow', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of SIZES) for(const task of ['follow', 'speak']) for(const tg of [false, true]){
    const T = scheme + ' ' + w + ' ' + task + (tg ? ' tg' : '');
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'speak', sec: { l: 900, f: 300, s: 900 }, heard: [], rec: {} } } }), { w, h, scheme });
    await p.waitForSelector('#go'); await toTask(p, task); await p.waitForSelector('#kh .kl', { state: 'attached', timeout: 15000 }); await p.waitForSelector('#tring b'); await p.waitForTimeout(500);
    if(tg) await p.evaluate(() => document.documentElement.classList.add('tg-native'));
    const a = await measure(p);
    ok(T + ': no sheet header; title 15/700 without «· N» + «01 · <ru title>» 12/16 (SCALE.md) (' + JSON.stringify(a) + ')', !a.hd && !/·/.test(a.txt) && a.fs === '15px' && a.fw === '700' && /^01 · Будильник/.test(a.cap) && a.cfs === '12px');
    ok(T + ': timer digits on the title baseline (Δ ' + a.d.toFixed(2) + ')', a.d <= 0.5);
    ok(T + ': row height 44 (+48 top padding), first line (Speak: the pronunciation switch row) ~24 px below the sheet top (' + a.rowH + ', ' + a.pad + ')', a.rowH === 92 && a.pad >= 20 && a.pad <= 30);
    if(tg && w === 375){
      await p.evaluate(t => { document.querySelector('#dtt b').textContent = t; }, LONG); await p.waitForTimeout(50);
      const c = await measure(p);
      ok(T + ': longest title not ellipsized, clear of the ring (' + c.gapR + ')', !c.ell && c.gapR >= 12);
    }
    await ctx.close();
  }
  const [ctx, p] = await page(base());
  await p.waitForSelector('#go'); await toTask(p, 'listen'); await p.waitForSelector('.dlg .listen');
  ok('Listen: no title row title', !(await p.$('#dtt')));
  await ctx.close();
});
