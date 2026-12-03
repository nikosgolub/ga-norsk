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
  await ctx.close();
});
