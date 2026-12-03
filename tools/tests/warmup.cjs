// EASY-START §3 (AD 3.12): warm-up popup at Speak entry — once a day, 4 steps, 64 ring + 60 s timer, Start → Done, Skip, «Больше не показывать»
// persists; never on Listen/Follow; no one-word last line; fits 375.
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
const st = w => Object.assign(base(), { warmup: w || {}, hints: Object.assign(base().hints, { 'speak-line': true }) });
const toSpeak = async p => { await p.waitForSelector('#go'); await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl'); };
const saved = p => p.evaluate(() => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('ga2_state')).warmup; });
run('warmup', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(st(), { w, h, scheme }); await toSpeak(p);
    const pop = await p.waitForSelector('.pop-card[data-k=wu]', { timeout: 3000 }).catch(() => null);
    const g = pop && await p.evaluate(() => {
      const c = document.querySelector('.pop-card[data-k=wu]'), R = e => e.getBoundingClientRect(), r = c.querySelector('.wu-r .rg');
      return { n: c.querySelectorAll('.wu-l li').length, title: c.querySelector('.pop-h').textContent.replace(/\s/g, ' '), ring: Math.round(R(r).width), t: c.querySelector('#wu-t').textContent,
        main: c.querySelector('#pop-main').textContent, link: !c.querySelector('#pop-link'), gap: Math.round(R(c.querySelector('#wu-off')).top - R(c.querySelector('#pop-main')).bottom), off: c.querySelector('#wu-off').textContent.replace(/\s/g, ' '),
        fit: R(c).bottom <= innerHeight && R(c).top >= 0 && c.scrollHeight <= c.clientHeight };
    });
    ok(T + ': popup on Speak entry, 4 steps, 64 ring at 1:00, Начать, no Пропустить, «Больше не показывать» 12 under the button, fits (' + JSON.stringify(g) + ')',
      g && g.n === 4 && g.title === 'Разминка, 1 минута' && g.ring === 64 && g.t === '1:00' && g.main === 'Начать' && g.link && g.gap === 12 && g.off === 'Больше не показывать' && g.fit);
    if(w === 393 && scheme === 'light'){
      await p.click('#pop-main'); await p.waitForTimeout(1300);
      const r = await p.evaluate(() => [document.querySelector('#wu-t').textContent, document.querySelector('#pop-main').textContent, document.querySelector('.wu-r .arc').getAttribute('stroke-dashoffset') < document.querySelector('.wu-r .rg').dataset.c]);
      ok('Начать → timer runs (' + r + '), button «Готово»', r[0] === '0:59' && r[1] === 'Готово' && r[2]);
      await p.click('#wu-off'); await p.click('#pop-main'); await p.waitForTimeout(300);
      const s = await saved(p);
      ok('«Больше не показывать» + Готово → closed, off stored (' + JSON.stringify(s) + ')', !(await p.$('.pop-card[data-k=wu]')) && s.off === true);
    }
    await ctx.close();
  }
  { // once a day; Skip keeps it on for tomorrow; Listen/Follow never show it
    const [ctx, p] = await page(st()); await toSpeak(p); await p.waitForSelector('.pop-card[data-k=wu]');
    await p.click('#pop-x'); await p.waitForTimeout(300);
    const s = await saved(p);
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(700);
    ok('✕ → closed; second Speak entry today: no popup; off not set (' + JSON.stringify(s) + ')', !(await p.$('.pop-card[data-k=wu]')) && !s.off && !!s.day);
    await ctx.close();
  }
  { const [ctx, p] = await page(st({ day: '2026-01-01' })); await p.waitForSelector('#go'); await p.click('.ccard .cv'); await p.waitForSelector('.hub');
    for(const t of ['listen', 'follow']){ await p.click('[data-task="' + t + '"]'); await p.waitForTimeout(800); ok(t + ': no warm-up', !(await p.$('.pop-card[data-k=wu]'))); await p.click('#bk'); await p.waitForSelector('.hub'); }
    await p.click('[data-task="speak"]'); const y = await p.waitForSelector('.pop-card[data-k=wu]', { timeout: 3000 }).catch(() => null);
    ok('shown yesterday → shows again today', !!y); await ctx.close(); }
  { const [ctx, p] = await page(st({ off: true })); await toSpeak(p); await p.waitForTimeout(800); ok('off → never', !(await p.$('.pop-card[data-k=wu]'))); await ctx.close(); }
});
