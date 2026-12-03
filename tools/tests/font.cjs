// Font SPEC stage D (AD 3.12): UI font Wix Madefor Text (Bricolage stays for nb), translations in its true italic 500 (.kl-tr, .wcard-tr).
const { run, base } = require('./lib.cjs');
run('font', async ({ ok, page }) => {
  const st = Object.assign(base(), { path: { '01nor': { stage: 'follow', last: 'follow', sec: { l: 1800, f: 100, s: 0 }, heard: [], rec: {} } } });
  const [ctx, p] = await page(st, { w: 393, h: 852 }); await p.waitForSelector('#go'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const b = await p.evaluate(() => ({ ff: getComputedStyle(document.body).fontFamily, no: getComputedStyle(document.documentElement).getPropertyValue('--f-no'),
    up: document.fonts.check('500 16px "Wix Madefor Text"'), it: document.fonts.check('italic 500 16px "Wix Madefor Text"'), cyr: document.fonts.check('500 16px "Wix Madefor Text"', 'Привет') }));
  ok('body uses Wix Madefor Text, nb stays Bricolage (' + JSON.stringify(b) + ')', /^"?Wix Madefor Text"?,/.test(b.ff) && /Bricolage Grotesque/.test(b.no) && !/Manrope/.test(b.ff + b.no) && b.up && b.cyr);
  await p.click('#go'); await p.waitForSelector('#kh .kl-tr', { state: 'attached' }); await p.waitForTimeout(600);
  const tr = await p.evaluate(async () => { await document.fonts.load('italic 500 16px "Wix Madefor Text"', 'абв'); const s = getComputedStyle(document.querySelector('#kh .kl-tr'));
    return { style: s.fontStyle, w: s.fontWeight, loaded: document.fonts.check('italic 500 16px "Wix Madefor Text"', 'абв') && [...document.fonts].some(f => /Wix Madefor Text/.test(f.family) && f.style === 'italic' && f.status === 'loaded') }; });
  ok('line translation (.kl-tr) is italic 500 and the true italic face loaded (' + JSON.stringify(tr) + ')', tr.style === 'italic' && tr.w === '500' && tr.loaded);
  const wc = await p.evaluate(() => { const d = document.createElement('div'); d.className = 'wcard-tr'; document.body.append(d); const s = getComputedStyle(d), r = { style: s.fontStyle, w: s.fontWeight }; d.remove(); return r; });
  ok('word card translation (.wcard-tr) is italic 500 (' + JSON.stringify(wc) + ')', wc.style === 'italic' && wc.w === '500');
  const more = await p.evaluate(() => { const h = document.createElement('div'); h.innerHTML = '<div class="rcard"><div class="rr">дом</div></div><div class="clist"><div class="crow"><span class="ctx-b"><b>hus</b><span>дом</span><em>et hus</em></span></div><div class="crow fold"><span class="ctx-b"><b>01</b><span>40 слов</span></span></div></div>'; document.body.append(h);
    const cs = sel => { const s = getComputedStyle(h.querySelector(sel)); return s.fontStyle + ' ' + s.fontWeight; }, r = { rr: cs('.rr'), word: cs('.crow:not(.fold) .ctx-b > span'), nb: cs('.crow:not(.fold) .ctx-b b'), ex: cs('.ctx-b em'), lesson: cs('.crow.fold .ctx-b > span') }; h.remove(); return r; });
  ok('review answer + Russian line of word rows italic 500; nb word, example and lesson rows upright (' + JSON.stringify(more) + ')',
    more.rr === 'italic 500' && more.word === 'italic 500' && /^normal/.test(more.nb) && /^normal/.test(more.ex) && /^normal/.test(more.lesson));
  await ctx.close();
});
