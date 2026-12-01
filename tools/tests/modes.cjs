// Three modes (design-review/2026-12-01-three-modes/SPEC.md): header = 3-segment switch full width + info row «Блок N из 6 · ещё M мин» with the ring;
// Слушать = square cover, title, translation, no text lines / bar; Говорить = text view, translation off, «Вместе с диктором / После диктора»;
// «После диктора» pauses after a line with «Твоя очередь» + 28 ring, tap skips; the wait counts as «Говорить» time; mini-player says «Говорить».
const { run, dk, base, SIZES, SCHEMES } = require('./lib.cjs');
const N = s => String(s).replace(/ /g, ' ');
run('modes', async ({ ok, page }) => {
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w;
    const st = Object.assign(base(), { days: { [dk()]: { l: 300, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 300, f: 0, s: 0 }, heard: [], rec: {} } } });
    const [ctx, p] = await page(st, { scheme, w, h });
    await p.waitForSelector('#go'); await p.click('#go'); await p.waitForSelector('.dlg .seg3'); await p.waitForTimeout(700);
    const L1 = await p.evaluate(() => { const s = document.querySelector('.seg3'), bs = [...s.querySelectorAll('button')], art = document.querySelector('.m-listen .art').getBoundingClientRect();
      return { labels: bs.map(b => b.textContent), one: bs.every(b => b.getBoundingClientRect().height < 50), wide: s.getBoundingClientRect().width >= innerWidth - 50, info: document.querySelector('#binfo').textContent, ring: !!document.querySelector('#tring .rg'),
        sq: Math.abs(art.width - art.height) < 2 && Math.abs(art.width - (innerWidth - 48)) < 2, r: getComputedStyle(document.querySelector('.m-listen .art')).borderRadius, lines: !!document.querySelector('#kh'), bar: !!document.querySelector('.listen #bstrip'), hint: !!document.querySelector('.hint1'), sx: document.documentElement.scrollWidth <= innerWidth }; });
    ok(T + ': header: 3 segments on one line, full width, info «Блок 1 из 6 · ещё M мин» + ring', L1.labels.join('|') === 'Слушать|Следить|Говорить' && L1.one && L1.wide && /Блок 1 из 6 · ещё \d+ мин/.test(N(L1.info)) && L1.ring && L1.sx);
    ok(T + ': Слушать: square cover r32 (screen − 48), no text lines, no block bar, first-visit hint', L1.sq && L1.r === '32px' && !L1.lines && !L1.bar && L1.hint);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/listen-' + scheme + '.png' });
    await p.click('.seg3 [data-m="speak"]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(800);
    const S = await p.evaluate(() => ({ tr: document.querySelector('#kh').classList.contains('tr-on'), sw: [...document.querySelectorAll('.seg-s button')].map(b => b.textContent + ':' + b.getAttribute('aria-checked')), stage: JSON.parse(localStorage.getItem('ga2_state')).path['01nor'].stage }));
    ok(T + ': Говорить: text view, translation off, «Вместе с диктором» on by default, stage saved', !S.tr && N(S.sw.join('|')) === 'Вместе с диктором:true|После диктора:false' && S.stage === 'speak');
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/speak-' + scheme + '.png' });
    await p.click('.seg-s [data-s="after"]'); await p.waitForTimeout(200);
    if(scheme === 'light' && w === 393){
      await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Играть') a.click(); });
      await p.waitForSelector('#turn', { timeout: 20000 });
      const t1 = await p.evaluate(() => ({ paused: document.querySelector('#play').getAttribute('aria-label') === 'Играть', txt: document.querySelector('#turn').textContent, inLine: !!document.querySelector('#kh .kl.on #turn'), tk: document.querySelector('#turn').closest('.kl').dataset.k, on: (document.querySelector('#kh .kl.on')||{dataset:{}}).dataset.k, cur: document.querySelector('#cur').textContent, r: document.querySelector('#turn .rg').getBoundingClientRect().width }));
      ok('после диктора: audio paused, «Твоя очередь: повтори вслух» under the current line with a 28 ring', t1.paused && t1.txt === 'Твоя очередь: повтори вслух' && t1.inLine && t1.r === 28);
      if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/turn-' + scheme + '.png' });
      await p.waitForSelector('#turn', { state: 'detached', timeout: 10000 }); await p.waitForTimeout(300);
      ok('после диктора: after the wait the next line plays', await p.evaluate(() => document.querySelector('#play').getAttribute('aria-label') === 'Пауза'));
      await p.waitForSelector('#turn', { timeout: 20000 }); await p.click('#turn'); await p.waitForTimeout(300);
      ok('после диктора: tap on the row skips the wait', await p.evaluate(() => !document.querySelector('#turn') && document.querySelector('#play').getAttribute('aria-label') === 'Пауза'));
      await p.click('#bk'); await p.waitForSelector('.mini'); await p.waitForTimeout(400);
      const m = await p.evaluate(() => ({ cap: document.querySelector('.mini small').textContent, s: JSON.parse(localStorage.getItem('ga2_state')).days }));
      ok('mini-player caption «Диалог 1 · Говорить»; «Говорить» time counted (' + JSON.stringify(m.s) + ')', /Говорить/.test(m.cap) && Object.values(m.s)[0].s >= 1);
    }
    await ctx.close();
  }
});
