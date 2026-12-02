// HOW-TO SPEC §1–2 (AD 2.12): first-meet hints show once, go away by doing the action (tap passes through) or by a tap
// elsewhere (swallowed); «Что нового» w1 only for onboarded users who haven't seen it; a new user never sees it.
const { run, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const fresh = extra => Object.assign(base(), { hints: {}, news: {}, path: { '01nor': { stage: 'speak', sec: { l: 900, f: 300, s: 0 }, heard: [], rec: {} } } }, extra);
const hintOn = p => p.waitForSelector('.hint.on', { timeout: 5000 }).then(() => true, () => false);
const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')) || {});
const flush = p => p.evaluate(() => dispatchEvent(new Event('pagehide')));
const open = async (p, task) => { await toTask(p, task); await p.waitForSelector('#kh .kl', { state: 'attached', timeout: 15000 }); };
// WN-GRID SPEC 2.12: standard compact button, 24/28 title, 32 circle + 16 glyph, 16/20 + 14/20 rows, gaps ∈ {12,16,24}, padding 24
const geo = p => p.evaluate(() => {
  const c = document.querySelector('.pop-card[data-k="wn"]'); if(!c) return null;
  const R = e => e.getBoundingClientRect(), cs = e => getComputedStyle(e), bad = [], need = (n, v, ok) => { if(!ok) bad.push(n + '=' + v); };
  const cr = R(c), btn = document.querySelector('#pop-main'), br = R(btn), h = c.querySelector('.pop-h'), rows = [...c.querySelectorAll('.wn-r')];
  need('btnW', br.width, br.width < cr.width - 48 && br.width >= 160 && Math.abs(br.left + br.width / 2 - (cr.left + cr.width / 2)) < 1);
  need('pad', cs(c).padding, cs(c).padding === '24px 24px 12px');
  need('title', cs(h).fontSize + '/' + cs(h).lineHeight + '/' + cs(h).fontWeight, cs(h).fontSize === '24px' && cs(h).lineHeight === '28px' && cs(h).fontWeight === '700');
  const x = R(document.querySelector('.pop-x i')), hr = R(h);
  need('titleOnX', (hr.top + 14) - (x.top + x.height / 2), Math.abs(hr.top + 14 - (x.top + x.height / 2)) < 1);
  need('title→rows', R(rows[0]).top - hr.bottom, Math.round(R(rows[0]).top - hr.bottom) === 16);
  need('rows→btn', br.top - R(rows[2]).bottom, Math.round(br.top - R(rows[2]).bottom) === 24);
  const lk = document.querySelector('#pop-link'), lr = lk && R(lk);   // HOW-TO §3: «Как пользоваться ›» link row (40 high) under the button
  need('link', lk && lk.textContent, !!lk && /Как.пользоваться|How to use/.test(lk.textContent));
  if(lk){ need('btn→link', lr.top - br.bottom, Math.round(lr.top - br.bottom) === 4); need('link→bottom', cr.bottom - lr.bottom, Math.round(cr.bottom - lr.bottom) === 12); }
  rows.forEach((r, i) => {
    const ic = r.querySelector('.wn-i'), g = ic.querySelector('svg'), t = r.querySelector('.wn-t'), b = r.querySelector('b'), sm = r.querySelector('small');
    need('circle' + i, R(ic).width, R(ic).width === 32 && R(ic).height === 32);
    need('glyph' + i, R(g).width, R(g).width === 16);
    need('icon→text' + i, R(t).left - R(ic).right, Math.round(R(t).left - R(ic).right) === 12);
    need('rowTitle' + i, cs(b).fontSize + '/' + cs(b).lineHeight, cs(b).fontSize === '16px' && cs(b).lineHeight === '20px' && cs(b).fontWeight === '700');
    need('rowText' + i, cs(sm).fontSize + '/' + cs(sm).lineHeight, cs(sm).fontSize === '14px' && cs(sm).lineHeight === '20px' && cs(sm).fontWeight === '500');
    need('titleOnCircle' + i, R(b).top + 10 - (R(ic).top + 16), Math.abs(R(b).top + 10 - (R(ic).top + 16)) < 1);
    if(i) need('rowGap' + i, R(r).top - R(rows[i - 1]).bottom, Math.round(R(r).top - R(rows[i - 1]).bottom) === 16);
  });
  return { bad };
});
// one-word last line: split the text into words, group by line top, the last line must hold ≥ 2 words
const orphans = p => p.evaluate(() => [...document.querySelectorAll('.wn-r small')].filter(sm => {
  const tn = sm.firstChild, txt = tn.textContent, lines = [];
  for(const m of txt.matchAll(/\S+/g)){ const r = document.createRange(); r.setStart(tn, m.index); r.setEnd(tn, m.index + m[0].length);
    const top = Math.round(r.getClientRects()[0].top); let l = lines.find(x => Math.abs(x.top - top) < 4); if(!l) lines.push(l = { top, n: 0 }); l.n++; }
  return lines.length > 1 && lines[lines.length - 1].n < 2;
}).map(sm => sm.textContent));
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
    await p.waitForFunction(() => { const c = document.querySelector('.pop-card[data-k="wn"]'); return c && getComputedStyle(c).transform === 'none' && !c.getAnimations().length; }, null, { timeout: 5000 }).catch(() => {}); const R = await geo(p);
    ok(T + ': version line reopens «Что нового»; on the grid (' + JSON.stringify(R && R.bad) + ')', !!R && R.bad.length === 0);
    for(const lang of ['ru', 'en']){
      await p.evaluate(l => { const s = JSON.parse(localStorage.getItem('ga2_state')); s.lang = l; localStorage.setItem('ga2_state', JSON.stringify(s)); }, lang);
      await p.reload(); await p.waitForSelector('#go'); await p.click('#abv'); await p.waitForSelector('.pop-card[data-k="wn"]', { timeout: 3000 }).catch(() => {});
      const o = await orphans(p);
      ok(T + ' ' + lang + ': no row ends on a one-word line (' + o.join(' | ') + ')', o.length === 0);
      await flush(p);
    }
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
