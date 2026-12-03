// HOME-CRITIQUE stage C (AD 3.12): Cards badge label «N карточек на повтор» + «N на повтор» in Cards; «Что нового» row «Перевод на панели плеера»;
// footer «Про метод» and «›» after the version; popup focus (title on open, Tab trapped, page behind inert, focus back on close);
// inactive tabs carry 12/16 labels that fit at 375.
const { run, base, SCHEMES } = require('./lib.cjs');
run('homec', async ({ ok, page }) => {
  const st = () => Object.assign(base(), { path: { '01nor': { stage: 'follow', last: 'follow', sec: { l: 1800, f: 100, s: 0 }, heard: [], rec: {} } } });
  for(const scheme of SCHEMES){
    const [ctx, p] = await page(st(), { w: 375, h: 667, scheme }); await p.waitForSelector('#go'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => { const f = document.querySelector('.ftr').getBoundingClientRect();
      return [...document.querySelectorAll('.tab')].map(b => { const r = b.getBoundingClientRect(), l = b.querySelector('.ti-l'), s = getComputedStyle(l);
        return { on: b.hasAttribute('aria-current'), fs: s.fontSize + '/' + s.lineHeight, vis: +s.opacity > .9 && l.scrollWidth <= l.clientWidth + 1 && l.getBoundingClientRect().width > 10, inBar: r.left >= f.left && r.right <= f.right && r.bottom <= f.bottom, label: b.getAttribute('aria-label') }; }); });
    ok(scheme + ': inactive tabs show a 12/16 label that fits at 375 (' + JSON.stringify(t.map(x => x.fs + (x.vis ? '' : ' CLIPPED') + (x.inBar ? '' : ' OUT'))) + ')',
      t.filter(x => !x.on).every(x => x.fs === '12px/16px' && x.vis && x.inBar) && t.every(x => x.inBar));
    for(const tab of ['path', 'cards', 'stats']){
      await p.click('.tab[data-tab=' + tab + ']'); await p.waitForTimeout(500);
      const fit = await p.evaluate(() => { const f = document.querySelector('.ftr').getBoundingClientRect(); return [...document.querySelectorAll('.tab')].every(b => { const r = b.getBoundingClientRect(), l = b.querySelector('.ti-l'); return r.left >= f.left + 15 && r.right <= f.right - 15 && l.scrollWidth <= l.clientWidth + 1; }); });
      ok(scheme + ': all tabs and labels fit at 375 with «' + tab + '» active', fit);
    }
    await p.click('.tab[data-tab=home]'); await p.waitForSelector('#go'); await p.waitForTimeout(400);
    const cl = t.find(x => /Карточки/.test(x.label)) || {};
    ok(scheme + ': Cards tab label names the due count (' + cl.label + ')', /^Карточки, \d+ карточ(ка|ки|ек) на повтор$/.test(cl.label || ''));
    if(scheme === 'light'){
      const foot = await p.evaluate(() => ({ how: document.querySelector('#how').textContent.replace(/\s/g, ' '), ch: !!document.querySelector('#abv .ab-ch'), col: getComputedStyle(document.querySelector('#abv .ab-ch')).color === getComputedStyle(document.querySelector('#abv')).color }));
      ok('footer: «Про метод», version line ends with «›» in ink-2 (' + JSON.stringify(foot) + ')', foot.how === 'Про метод' && foot.ch && foot.col);
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(300);
      await p.focus('#abv'); await p.keyboard.press('Enter'); await p.waitForSelector('.pop-card'); await p.waitForTimeout(400);
      const f = await p.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, inert: ['#app', '.hdr', '.ftr'].every(s => document.querySelector(s).inert), row: [...document.querySelectorAll('.wn-r b')].map(b => b.textContent.replace(/\s/g, ' ')) }));
      ok('«Что нового»: focus on the title, page behind inert, row «Перевод на панели плеера» (' + JSON.stringify(f) + ')', f.focus === 'pop-h' && f.inert && f.row.includes('Перевод на панели плеера'));
      const seen = new Set(); for(let k = 0; k < 8; k++){ await p.keyboard.press('Tab'); seen.add(await p.evaluate(() => document.activeElement.closest('.pop-card') ? (document.activeElement.id || document.activeElement.className) : 'OUTSIDE')); }
      ok('Tab stays inside the popup (' + [...seen].join(',') + ')', !seen.has('OUTSIDE') && seen.size >= 2);
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      const back = await p.evaluate(() => ({ id: document.activeElement && document.activeElement.id, inert: ['#app', '.hdr', '.ftr'].some(s => document.querySelector(s).inert) }));
      ok('closing returns focus to the version button and lifts inert (' + JSON.stringify(back) + ')', back.id === 'abv' && !back.inert);
      await p.click('.tab[data-tab=cards]'); await p.waitForTimeout(600);
      const sub = await p.evaluate(() => (document.querySelector('.pg-s') || {}).textContent || '');
      ok('Cards subtitle says «N на повтор» (' + sub + ')', /\d+ на повтор/.test(sub));
    }
    await ctx.close();
  }
});
