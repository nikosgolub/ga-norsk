// HOW-TO SPEC §3 (AD 2.12): «Как пользоваться» guide — opens from the Home footer link and from the «Что нового» link; 7 cards with a
// 40 icon circle (20 glyph; «Кольцо дня» = our ring), title row centred on it, padding 16, title 16/20 + body 14/20, no horizontal scroll, no one-word last line; Back returns to Home. RU + EN, 375 + 393.
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
const st = extra => Object.assign(base(), { hints: { 'follow-word': true, 'follow-tr': true, 'speak-line': true }, news: { w1: true } }, extra);
const check = p => p.evaluate(() => {
  const cs = e => getComputedStyle(e), bad = [];
  const cards = [...document.querySelectorAll('.gd-c')];
  cards.forEach(c => {
    const R = e => e.getBoundingClientRect(), ic = c.querySelector('.gd-i'), g = ic.querySelector('svg'), b = c.querySelector('b'), s = c.querySelector('small'), x = c.querySelector('.gd-x');
    if(R(ic).width !== 40 || R(ic).height !== 40) bad.push('circle:' + c.dataset.k);
    if(!g || Math.round(R(g).width) !== 20) bad.push('glyph:' + c.dataset.k);
    if((c.dataset.k === 'ring') !== g.classList.contains('rg')) bad.push('ring:' + c.dataset.k);
    if(Math.round(R(x).left - R(ic).right) !== 12) bad.push('gap:' + c.dataset.k);
    if(Math.abs(R(b).top + R(b).height / 2 - (R(ic).top + 20)) > 0.5) bad.push('centre:' + c.dataset.k);
    if(cs(c).padding !== '16px') bad.push('pad:' + c.dataset.k);
    if(c.dataset.k === 'ring'){ const t = cs(g.querySelector('.trk')); if(t.strokeOpacity !== '0.25' || t.stroke !== cs(ic).color) bad.push('track'); }
    if(cs(b).fontSize + '/' + cs(b).lineHeight !== '16px/20px') bad.push('title:' + c.dataset.k);
    if(cs(s).fontSize + '/' + cs(s).lineHeight !== '14px/20px') bad.push('body:' + c.dataset.k);
    if(c.getBoundingClientRect().right > innerWidth) bad.push('overflow:' + c.dataset.k);
  });
  return { n: cards.length, bad, title: document.querySelector('.gd-t').textContent.replace(/\s/g, ' '), sx: document.documentElement.scrollWidth <= innerWidth };
});
run('guide', async ({ ok, page }) => {
  for(const lang of ['ru', 'en']) for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = lang + ' ' + scheme + ' ' + w;
    const [ctx, p] = await page(Object.assign(st(), { lang }), { w, h, scheme });
    await p.waitForSelector('#go');
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const link = (await p.textContent('#guide')).replace(/\s/g, ' ');
    ok(T + ': footer link «' + link.trim() + '» right after «Как это работает»', /Как пользоваться|How to use/.test(link) && await p.evaluate(() => document.querySelector('#how').nextElementSibling.id === 'guide'));
    await p.click('#guide'); await p.waitForSelector('.gd-c');
    const R = await check(p);
    ok(T + ': 7 cards, 40 circles + 20 glyphs, title on the circle centre, 16/20 + 14/20, no h-scroll (' + R.bad.slice(0, 3).join(' | ') + ')', R.n === 7 && !R.bad.length && R.sx && R.title === (lang === 'ru' ? 'Как пользоваться' : 'How to use'));
    await p.click('#bk'); await p.waitForSelector('#go', { timeout: 3000 }).catch(() => {});
    ok(T + ': Back returns to Home', !!(await p.$('#go')) && !(await p.$('.gd')));
    await ctx.close();
  }
  // «Что нового» link opens the guide and marks w1
  const [ctx, p] = await page(st({ news: {} }));
  await p.waitForSelector('.pop-card[data-k="wn"]', { timeout: 4000 });
  await p.click('#pop-link'); await p.waitForSelector('.gd-c', { timeout: 3000 }).catch(() => {});
  await p.evaluate(() => dispatchEvent(new Event('pagehide')));   // state saves are batched; flush before reading
  const w1 = await p.evaluate(() => (JSON.parse(localStorage.getItem('ga2_state')) || {}).news);
  await p.waitForTimeout(600);
  const G = !!(await p.$('.gd-c')), P = !!(await p.$('.pop-card'));
  ok('«Что нового» → «Как пользоваться ›» opens the guide, popup gone, w1 seen (' + [G, P, JSON.stringify(w1)] + ')', G && !P && w1 && w1.w1 === true);
  await ctx.close();
});
