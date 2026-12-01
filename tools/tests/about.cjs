// VERSION-FOOTER SPEC 1.12: the end of Home shows «Версия 2.N · <day> <mon>» and the link «Связаться с автором» → t.me/nikolaiholub,
// centered, 44 px tap height, clear of the footer, both themes, 375 and 393.
const { run, base, SCHEMES } = require('./lib.cjs');
run('about', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of [[393, 852], [375, 667]]){
    const [c, p] = await page(base(), { scheme, w, h });
    await p.waitForSelector('#author');
    await p.evaluate(() => document.querySelectorAll('*').forEach(x => { if(x.scrollHeight > x.clientHeight + 4) x.scrollTop = x.scrollHeight; }));
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const a = document.querySelector('#author'), b = a.getBoundingClientRect(), f = document.querySelector('.ftr').getBoundingClientRect();
      return { v: document.querySelector('.ab-v').textContent.replace(/ /g, ' '), href: a.href, h: b.height, clear: b.bottom <= f.top, mid: Math.abs(b.left + b.width / 2 - innerWidth / 2) < 2, sx: document.documentElement.scrollWidth <= innerWidth,
        label: document.querySelector('.ab-v').getAttribute('aria-label') }; });
    ok(/^Версия 2\.\d+ · \d{1,2} [а-я]{3}\.?( \d{4})?$/.test(r.v), scheme + ' ' + w + ': version line «' + r.v + '»');
    ok(r.href === 'https://t.me/nikolaiholub/' || r.href === 'https://t.me/nikolaiholub', scheme + ' ' + w + ': link to the author');
    ok(r.h >= 44 && r.mid && r.clear && r.sx, scheme + ' ' + w + ': link 44 px tall, centered, above the footer, no side scroll');
    ok(/сборка [0-9a-f]{10}/.test(r.label), scheme + ' ' + w + ': build id kept in the a11y label');
    await c.close();
  }
});
