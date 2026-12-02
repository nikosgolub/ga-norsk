// Boot guard (AD live check 1.12): a JS module that fails to load (Pages 503) must not leave a blank page.
// One failure → silent reload, app opens. Failing every time → «Не удалось загрузить» + «Обновить» (RU/EN, light/dark), no page errors.
const { run, base, SCHEMES } = require('./lib.cjs');
const URL = process.env.APP_URL || 'http://localhost:8765/';
run('bootfail', async ({ ok, b }) => {
  const open = async (fails, { scheme = 'light', lang = 'ru' } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 375, height: 667 }, colorScheme: scheme });
    const p = await ctx.newPage(); let n = 0;
    await p.addInitScript(s => { if(!localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(s)); }, Object.assign(base(), { lang, news: { w1: true } }));
    await p.route(/\/js\/data\/words\.js/, r => n++ < fails ? r.fulfill({ status: 503, body: 'Service Unavailable' }) : r.continue());
    await p.goto(URL); return [ctx, p, () => n];
  };
  { const [ctx, p, n] = await open(1);
    const home = await p.waitForSelector('#go', { timeout: 15000 }).then(() => true, () => false);
    ok('one 503 → reloads once, Home opens (' + n() + ' requests)', home && n() === 2 && !(await p.$('#bootfail')));
    ok('retry flag cleared after a good boot', await p.evaluate(() => sessionStorage.getItem('ga_boot_retry') === null));
    await ctx.close(); }
  for(const scheme of SCHEMES) for(const lang of ['ru', 'en']){
    const [ctx, p, n] = await open(99, { scheme, lang });
    const shown = await p.waitForSelector('#bootfail', { timeout: 15000 }).then(() => true, () => false);
    const r = shown && await p.evaluate(() => { const b = document.querySelector('#bootre'), r = b.getBoundingClientRect(), bg = getComputedStyle(document.body).backgroundColor;
      return { t: document.querySelector('#bootfail b').textContent.replace(/\s/g, ' '), btn: b.textContent, h: r.height, mid: Math.abs(r.left + r.width / 2 - innerWidth / 2) < 1, bg }; });
    const T = scheme + ' ' + lang;
    ok(T + ': fails twice → error screen «' + (r && r.t) + '» + «' + (r && r.btn) + '», 48 high, centred (' + n() + ' requests)', shown && n() === 2 && r.h === 48 && r.mid &&
      (lang === 'ru' ? r.t === 'Не удалось загрузить' && r.btn === 'Обновить' : r.btn === 'Reload') && (scheme === 'dark' ? r.bg === 'rgb(20, 20, 20)' : r.bg === 'rgb(244, 242, 238)'));
    if(scheme === 'light' && lang === 'ru'){   // «Обновить» tries again; the network is back → app opens
      await p.unroute(/\/js\/data\/words\.js/); await p.click('#bootre');
      ok('«Обновить» after the network is back → Home', await p.waitForSelector('#go', { timeout: 15000 }).then(() => true, () => false));
    }
    await ctx.close();
  }
});
