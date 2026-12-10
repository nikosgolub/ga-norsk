// «Собери реплику»: a word tap must not rebuild the screen (owner 10.12: every tap replayed the whole screen's rise animation).
const { run, base } = require('./lib.cjs');
run('chips', async ({ ok, page }) => {
  const [ctx, p] = await page(base(), { w: 393, h: 852, scheme: 'dark' }); await p.waitForSelector('#go');
  await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.click('[data-task="chips"]'); await p.waitForSelector('.ch-pool [data-add]');
  await p.evaluate(() => { window.__root = document.querySelector('.chips'); window.__prompt = document.querySelector('.ch-prompt'); window.__first = document.querySelector('.ch-pool [data-add]'); });
  const n = await p.evaluate(() => document.querySelectorAll('.ch-pool [data-add]').length);
  await p.click('.ch-pool [data-add]');
  const a = await p.evaluate(() => ({ root: document.querySelector('.chips') === window.__root, prompt: document.querySelector('.ch-prompt') === window.__prompt,
    pool: document.querySelector('.ch-pool [data-add]') === window.__first, used: window.__first.classList.contains('used') && window.__first.disabled,
    plate: document.querySelectorAll('.ch-plate [data-rm]').length, empty: document.querySelector('.ch-plate').classList.contains('empty') }));
  ok('tap keeps the screen, prompt and pool chips in place (' + JSON.stringify(a) + ')', a.root && a.prompt && a.pool);
  ok('tapped word is dimmed in the pool and appears on the plate', a.used && a.plate === 1 && !a.empty);
  await p.click('.ch-plate [data-rm]');
  const b = await p.evaluate(() => ({ root: document.querySelector('.chips') === window.__root, back: !window.__first.disabled && !window.__first.classList.contains('used'), empty: document.querySelector('.ch-plate').classList.contains('empty') }));
  ok('removing a word keeps the screen and returns the word to the pool', b.root && b.back && b.empty);
  for(let x = 0; x < n; x++){ const s = await p.$('.ch-pool [data-add]:not([disabled])'); if(!s) break; await s.click(); }
  ok('Check enables once the line is full', await p.evaluate(() => !document.querySelector('#check').disabled));
  await p.click('#check'); await p.waitForSelector('#next, #again');
  ok('Check still redraws to the result', await p.evaluate(() => !!document.querySelector('.ch-msg')));
  await ctx.close();
});
