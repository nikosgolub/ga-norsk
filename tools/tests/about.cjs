// VERSION-FOOTER SPEC 1.12: the end of Home shows «Версия 2.N · <day> <mon>» and the link «Связаться с автором» → t.me/nikolaiholub,
// plus the path line ends at the last dot without a bg-coloured mask (it erased «а» in «Как это работает»). Centered, 44 px tap height, clear of the footer, both themes, 375 and 393.
const { run, base, SCHEMES } = require('./lib.cjs');
run('about', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of [[393, 852], [375, 667]]){
    const [c, p] = await page(base(), { scheme, w, h });
    await p.waitForSelector('#author');
    const toEnd = () => p.evaluate(() => document.querySelectorAll('*').forEach(x => { if(x.scrollHeight > x.clientHeight + 4) x.scrollTop = x.scrollHeight; }));
    await toEnd(); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {})))); await p.waitForTimeout(300); await toEnd(); await p.waitForTimeout(200);   // covers load late and grow the page
    const r = await p.evaluate(() => { const a = document.querySelector('#author'), b = a.getBoundingClientRect(), f = document.querySelector('.ftr').getBoundingClientRect();
      return { v: document.querySelector('.ab-v').textContent.replace(/ /g, ' '), href: a.href, h: b.height, clear: b.bottom <= f.top, mid: Math.abs(b.left + b.width / 2 - innerWidth / 2) < 2, sx: document.documentElement.scrollWidth <= innerWidth,
        label: document.querySelector('.ab-v').getAttribute('aria-label'),
        rail: (() => { const th = document.querySelector('.thread'), nds = th.querySelectorAll('.nd'), d = nds[nds.length - 1].getBoundingClientRect();
          const f = nds[0].getBoundingClientRect(), cs = getComputedStyle(th, '::before'), t = th.getBoundingClientRect();
          return Math.max(Math.abs(t.bottom - parseFloat(cs.bottom) - (d.top + d.height / 2)), Math.abs(t.top + parseFloat(cs.top) - (f.top + f.height / 2))); })(),
        mask: getComputedStyle(document.querySelector('.thread > :last-child'), '::before').content }; });
    ok(scheme + ' ' + w + ': version line «' + r.v + '»', /^Версия 2\.\d+ · \d{1,2} [а-я]{3}\.?( \d{4})? ›$/.test(r.v));
    ok(scheme + ' ' + w + ': link to the author', r.href === 'https://t.me/nikolaiholub/' || r.href === 'https://t.me/nikolaiholub');
    ok(scheme + ' ' + w + ': link 44 px tall, centered, above the footer, no side scroll', r.h >= 44 && r.mid && r.clear && r.sx);
    ok(scheme + ' ' + w + ': build id kept in the a11y label', /сборка [0-9a-f]{10}/.test(r.label));
    ok(scheme + ' ' + w + ': path line runs from the first dot centre to the last dot centre, no bg mask over «Как это работает» (owner bug 1.12)', r.rail <= 1 && (r.mask === 'none' || r.mask === 'normal'));
    await c.close();
  }
});
