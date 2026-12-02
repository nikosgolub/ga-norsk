// HOW-TO SPEC §3 (AD 2.12): «Как пользоваться» guide — opens from the Home-end link and from the «Что нового» link; 7 cards with a
// loaded 64×76 thumbnail, title 16/20 + body 14/20, no horizontal scroll, no one-word last line; Back returns to Home. RU + EN, 375 + 393.
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
const st = extra => Object.assign(base(), { hints: { 'follow-word': true, 'follow-tr': true, 'speak-line': true }, news: { w1: true } }, extra);
const check = p => p.evaluate(async () => {
  document.querySelectorAll('.gd img').forEach(i => i.loading = 'eager');
  await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  const cs = e => getComputedStyle(e), bad = [];
  const cards = [...document.querySelectorAll('.gd-c')];
  cards.forEach(c => {
    const im = c.querySelector('img'), r = im.getBoundingClientRect(), b = c.querySelector('b'), s = c.querySelector('small');
    if(!im.complete || !im.naturalWidth) bad.push('img:' + c.dataset.k);
    if(Math.round(r.width) !== 64 || Math.round(r.height) !== 76) bad.push('thumb:' + c.dataset.k + ' ' + r.width + '×' + r.height);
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
    ok(T + ': Home-end link «' + link.trim() + '» under «Как это работает»', /Как пользоваться|How to use/.test(link) && await p.evaluate(() => document.querySelector('#how').nextElementSibling.id === 'guide'));
    await p.click('#guide'); await p.waitForSelector('.gd-c');
    const R = await check(p);
    ok(T + ': 7 cards, thumbs loaded 64×76, 16/20 + 14/20, no h-scroll (' + R.bad.slice(0, 3).join(' | ') + ')', R.n === 7 && !R.bad.length && R.sx && R.title === (lang === 'ru' ? 'Как пользоваться' : 'How to use'));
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
