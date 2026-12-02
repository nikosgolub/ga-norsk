// HOW-TO SPEC §1–2 (AD 2.12): first-meet hints show once, go away by doing the action (tap passes through) or by a tap
// elsewhere (swallowed); «Что нового» w1 only for onboarded users who haven't seen it; a new user never sees it.
const { run, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const fresh = extra => Object.assign(base(), { hints: {}, news: {}, path: { '01nor': { stage: 'speak', sec: { l: 900, f: 300, s: 0 }, heard: [], rec: {} } } }, extra);
const hintOn = p => p.waitForSelector('.hint.on', { timeout: 5000 }).then(() => true, () => false);
const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')) || {});
const flush = p => p.evaluate(() => dispatchEvent(new Event('pagehide')));
const open = async (p, task) => { await toTask(p, task); await p.waitForSelector('#kh .kl', { state: 'attached', timeout: 15000 }); };
run('hints', async ({ ok, page }) => {
  // «Что нового»: existing user → once, 3 rows, «Понятно» closes and remembers
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(fresh({ hints: { 'follow-word': true, 'follow-tr': true, 'speak-line': true } }), { w, h, scheme });
    await p.waitForSelector('#go');
    const shown = await p.waitForSelector('.pop-card[data-k="wn"]', { timeout: 4000 }).then(() => true, () => false);
    const r = shown && await p.evaluate(() => { const c = document.querySelector('.pop-card[data-k="wn"]'), b = c.getBoundingClientRect();
      return { rows: c.querySelectorAll('.wn-r').length, title: c.querySelector('.pop-h').textContent, fits: b.top >= 0 && b.bottom <= innerHeight, sx: document.documentElement.scrollWidth <= innerWidth }; });
    ok(T + ': «Что нового» on Home for an existing user, 3 rows, fits', shown && r.rows === 3 && r.title.replace(/\s/g, ' ') === 'Что нового' && r.fits && r.sx);
    await p.click('#pop-main'); await p.waitForTimeout(400);
    ok(T + ': «Понятно» closes it and marks w1', !(await p.$('.pop-card')) && (await st(p)).news.w1 === true);
    await flush(p); await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(1300);
    ok(T + ': not shown again', !(await p.$('.pop-card[data-k="wn"]')));
    await p.click('#abv'); await p.waitForSelector('.pop-card[data-k="wn"]', { timeout: 3000 }).catch(() => {});
    const R = await p.evaluate(() => { const rows = [...document.querySelectorAll('.wn-r small')].map(e => { const r = document.createRange(); r.selectNodeContents(e); const rs = [...r.getClientRects()]; return Math.max(...rs.map(x => x.right)); }), btn = document.querySelector('#pop-main').getBoundingClientRect(), card = document.querySelector('.pop-card').getBoundingClientRect(), v = document.querySelector('#abv');
      return { rows, full: btn.width > card.width - 60, ragged: Math.max(...rows) - Math.min(...rows) };
    }).catch(() => null);
    ok(T + ': version line reopens «Что нового» (already seen); «Понятно» full width; rows share one measure (' + (R && R.ragged.toFixed(0)) + ' px)', !!R && R.full && R.ragged < 60);
    const vh = await p.evaluate(() => 1);
    await ctx.close();
  }
  { // new user: method intro first, w1 marked at its end, never the popup
    const [ctx, p] = await page(fresh({ onboarded: false }));
    await p.waitForSelector('.ob'); await p.click('#skip'); await p.waitForSelector('#go'); await p.waitForTimeout(1300);
    ok('new user: no «Что нового» after the method intro, w1 marked', !(await p.$('.pop-card[data-k="wn"]')) && (await st(p)).news.w1 === true);
    await ctx.close();
  }
  // Follow: «tap a word» → outside tap is swallowed (back button does not navigate) and marks it seen
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(fresh({ news: { w1: true } }), { w, h, scheme });
    await p.waitForSelector('#go'); await open(p, 'follow');
    const on = await hintOn(p);
    const r = on && await p.evaluate(() => { const b = document.querySelector('.hint').getBoundingClientRect(), rg = document.querySelector('.hint-ring').getBoundingClientRect();
      return { txt: document.querySelector('.hint b').textContent, one: document.querySelectorAll('.hint').length, inV: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, ring: rg.width > 100,
        bg: getComputedStyle(document.querySelector('.hint')).backgroundColor }; });
    ok(T + ': follow-word hint shown, one bubble, ring on a line, dark bubble, inside the screen', on && /любое слово/.test(r.txt) && r.one === 1 && r.inV && r.ring && r.bg === 'rgb(20, 20, 20)');
    await p.click('#bk'); await p.waitForTimeout(400);
    ok(T + ': outside tap dismisses, does not pass through, marks seen', !(await p.$('.hint.on')) && !!(await p.$('#kh')) && (await st(p)).hints['follow-word'] === true);
    await ctx.close();
  }
  { // tap on a word = the action: passes through (sheet opens); next open → translate-button hint, tapping it turns translation on
    const [ctx, p] = await page(fresh({ news: { w1: true } }));
    await p.waitForSelector('#go'); await open(p, 'follow'); await hintOn(p);
    await p.evaluate(() => document.querySelector('#kh .kl .kw').click()); await p.waitForTimeout(500);
    ok('word tap passes through: word sheet opens, hint seen', !!(await p.$('.modal-sheet')) && (await st(p)).hints['follow-word'] === true);
    ok('no second hint on the same open', !(await p.$('.hint.on')));
    await p.evaluate(() => document.querySelector('.modal-bg').click()); await p.waitForTimeout(400);
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('[data-task="follow"]'); await p.waitForSelector('#kh .kl', { state: 'attached' });
    const on = await hintOn(p);
    ok('next open: translate-button hint, round ring', on && /Перевод фразы/.test(await p.textContent('.hint b')) && await p.evaluate(() => document.querySelector('.hint-ring').classList.contains('round')));
    await p.click('#tr'); await p.waitForTimeout(300);
    ok('tap on the translate button passes: translation on, hint seen', await p.evaluate(() => document.querySelector('#kh').classList.contains('tr-on')) && (await st(p)).hints['follow-tr'] === true && !(await p.$('.hint.on')));
    await ctx.close();
  }
  { // cards already exist → skip the word hint, show the translate hint right away
    const [ctx, p] = await page(fresh({ news: { w1: true }, cards: { list: [{ n: 'mamma', r: 'мама' }], sets: [] } }));
    await p.waitForSelector('#go'); await open(p, 'follow');
    ok('has cards: word hint skipped, translate hint shown', await hintOn(p) && /Перевод фразы/.test(await p.textContent('.hint b')));
    await ctx.close();
  }
  { // Speak: «tap a line»; with every hint seen nothing shows
    const [ctx, p] = await page(fresh({ news: { w1: true } }));
    await p.waitForSelector('#go'); await open(p, 'speak');
    ok('speak-line hint on the first Speak open', await hintOn(p) && /на.строку/.test(await p.textContent('.hint b')));
    await ctx.close();
    const [c2, p2] = await page(base());
    await p2.waitForSelector('#go'); await open(p2, 'follow'); await p2.waitForTimeout(1200);
    ok('all seen → no hint', !(await p2.$('.hint')));
    await c2.close();
  }
  { // word sheet: the icon hint on the 3rd open, not with an icon already set
    const [ctx, p] = await page(fresh({ news: { w1: true }, hints: { 'follow-word': true, 'follow-tr': true, wo: 2 } }));
    await p.waitForSelector('#go'); await open(p, 'follow'); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('#kh .kl .kw').click());
    ok('3rd word-sheet open → «Добавь значок» hint', await hintOn(p) && /Добавь значок/.test(await p.textContent('.hint b')));
    await ctx.close();
    const [c2, p2] = await page(fresh({ news: { w1: true }, emoji: { mamma: '👩' }, hints: { 'follow-word': true, 'follow-tr': true, wo: 5 } }));
    await p2.waitForSelector('#go'); await open(p2, 'follow'); await p2.waitForTimeout(800);
    await p2.evaluate(() => document.querySelector('#kh .kl .kw').click()); await p2.waitForTimeout(1200);
    ok('someone with an icon never gets it', !(await p2.$('.hint')));
    await c2.close();
  }
});
