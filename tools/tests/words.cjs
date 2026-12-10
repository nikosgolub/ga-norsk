// WORD-COUNT SPEC 1.12: learned-word pill in the Home header (hidden at 0, Russian plurals), sheet with the breakdown, «Мои слова» → Cards on «Знаю».
const { run, base, SCHEMES, dk } = require('./lib.cjs');
const N = s => s.replace(/ /g, ' ');
run('words', async ({ ok, page }) => {
  // plurals (pure): same rule as the pill
  const ww = n => { const k = n % 10, h = n % 100; return h >= 11 && h <= 14 ? 'слов' : k === 1 ? 'слово' : k >= 2 && k <= 4 ? 'слова' : 'слов'; };
  ok('plural rule 1/2/5/21/334/111', [1, 2, 5, 21, 334, 111].map(n => n + ' ' + ww(n)).join(',') === '1 слово,2 слова,5 слов,21 слово,334 слова,111 слов');
  for(const scheme of SCHEMES) for(const [w, h] of [[393, 852], [375, 667]]){
    const T = scheme + ' ' + w;
    const [c, p] = await page(base(), { scheme, w, h });
    await p.waitForSelector('#go');
    ok(T + ': no pill at 0 words', !(await p.$('#wpill')));
    await c.close();
    // dialog 1 exam passed + 2 own «Знаю» words (one of them also in dialog 1 → counted once)
    const st = Object.assign(base(), { path: { '01nor': { stage: 'listen', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {}, exam: { passed: true, n: 10, lines: {}, miss: {} } } }, knownWords: ['takk', 'mamma'],
      wordsLog: { [Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5) - 8]: 3 } });
    const [c2, p2] = await page(st, { scheme, w, h });
    await p2.waitForSelector('#wpill');
    const r = await p2.evaluate(() => { const b = document.querySelector('#wpill').getBoundingClientRect(), hd = document.querySelector('.hdr'), kids = [...hd.children].map(e => e.className || e.tagName);
      return { t: document.querySelector('#wpill').textContent, h: b.height, one: [...hd.children].every(e => e.getBoundingClientRect().height <= 48), order: kids.join('|'), fits: hd.scrollWidth <= hd.clientWidth + 1 }; });
    const n = parseInt(r.t, 10);
    ok(T + ': pill «' + N(r.t) + '» with the right plural', n > 2 && N(r.t) === n + ' ' + ww(n));
    ok(T + ': pill before the streak, nothing wraps, header fits', /wpill/.test(r.order) && r.fits && r.one);
    await p2.click('#wpill'); await p2.waitForSelector('.ws'); await p2.waitForTimeout(350);
    const s = await p2.evaluate(() => ({ n: document.querySelector('.ws-n').textContent, rows: [...document.querySelectorAll('.ws-r')].map(r => r.textContent), btn: document.querySelector('#ws-go').getBoundingClientRect().height }));
    ok(T + ': sheet number = pill, rows exam / known / week', N(s.n) === N(r.t) && s.rows.length === 3 && /Отмечено «Знаю»1$/.test(s.rows[1]) && /За эту неделю\+\d+/.test(s.rows[2]) && s.btn >= 44);
    await p2.click('#ws-go'); await p2.waitForTimeout(400);
    const tab = await p2.evaluate(() => document.querySelector('.ftr [aria-current=page]') && document.querySelector('.ftr [aria-current=page]').dataset.tab);
    ok(T + ': «Мои слова» opens Cards', tab === 'cards');
    if(await p2.$('.fold')){ await p2.click('.fold'); await p2.waitForSelector('.cseg'); ok(T + ': folder opens on «Знаю»', await p2.evaluate(() => document.querySelector('.cseg [data-t=known]').getAttribute('aria-selected') === 'true')); }
    await c2.close();
  }
  // worst case at 375: «334 слова» + 12-day streak — one line, theme button whole (44), streak drops the word «дней»
  const days = {}; for(let i = 1; i <= 12; i++) days[dk(-i)] = { l: 10800, f: 0, s: 0 };   // a day counts only at 3 h (owner 10.12)
  const [c3, p3] = await page(Object.assign(base(), { days, knownWords: Array.from({ length: 334 }, (_, i) => 'zz' + i) }), { w: 375, h: 667 });
  await p3.waitForSelector('#wpill');
  const z = await p3.evaluate(() => { const hd = document.querySelector('.hdr'); return { fits: hd.scrollWidth <= hd.clientWidth + 1, th: document.querySelector('#th').getBoundingClientRect().width, st: document.querySelector('.hdr .streak:not(.wpill)').innerText.trim() }; });
  ok('375 worst case: header fits, theme 44, streak «' + z.st + '»', z.fits && z.th === 44 && z.st === '12');
  await c3.close();
});
