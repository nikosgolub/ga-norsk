// Task screens (hub SPEC 1.12, built on three-modes): header = Back + info row «Блок N из 6» with the ring (no switch);
// Слушать = square cover, title, translation, no text lines / bar; Говорить = text view, translation off, «Вместе / После диктора»;
// «После диктора» pauses after a line with «Твоя очередь» + 28 ring, tap skips; the wait counts as «Говорить» time; mini-player says «Говорить».
const { run, dk, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const N = s => String(s).replace(/ /g, ' ');
run('modes', async ({ ok, page }) => {
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w;
    const st = Object.assign(base(), { days: { [dk()]: { l: 300, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 300, f: 0, s: 0 }, heard: [], rec: {} } } });
    const [ctx, p] = await page(st, { scheme, w, h });
    await p.waitForSelector('#go'); await toTask(p, 'listen'); await p.waitForSelector('.dlg .listen'); await p.waitForTimeout(700);
    const L1 = await p.evaluate(() => { const art = document.querySelector('.m-listen .art').getBoundingClientRect();
      return { seg: !!document.querySelector('.seg3'), info: document.querySelector('#binfo').textContent, ring: !!document.querySelector('#tring .rg'),
        sq: Math.abs(art.width - art.height) < 2 && art.width <= innerWidth - 47 && (innerHeight < 800 || Math.abs(art.width - (innerWidth - 48)) < 2), below: document.querySelector('.hint1').getBoundingClientRect().bottom <= document.querySelector('#dock').getBoundingClientRect().top, r: getComputedStyle(document.querySelector('.m-listen .art')).borderRadius, lines: !!document.querySelector('#kh'), bar: !!document.querySelector('.listen #bstrip'), hint: !!document.querySelector('.hint1'), sx: document.documentElement.scrollWidth <= innerWidth }; });
    ok(T + ': header: no mode switch, info «Слушать · Блок 1 из 6» + ring', !L1.seg && N(L1.info) === 'Слушать · Блок 1 из 6' && L1.ring && L1.sx);
    ok(T + ': Слушать: square cover r32 (screen − 48, smaller on short screens), hint above the player, no text lines / block bar', L1.sq && L1.below && L1.r === '32px' && !L1.lines && !L1.bar && L1.hint);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/listen-' + scheme + '.png' });
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(800);
    const S = await p.evaluate(() => ({ tr: document.querySelector('#kh').classList.contains('tr-on'), sw: [...document.querySelectorAll('.seg-s button')].map(b => b.textContent + ':' + b.getAttribute('aria-checked')) }));
    ok(T + ': Говорить: text view, translation off, «Вместе» on by default', !S.tr && N(S.sw.join('|')) === 'Вместе:true|После диктора:false');
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/speak-' + scheme + '.png' });
    await p.click('.seg-s [data-s="after"]'); await p.waitForTimeout(200);
    if(scheme === 'light' && w === 393){
      await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Играть') a.click(); });
      await p.waitForSelector('#turn', { timeout: 20000 });
      const t1 = await p.evaluate(() => ({ look: document.querySelector('#play').getAttribute('aria-label'), txt: document.querySelector('#turn .turn-t').textContent, go: document.querySelector('#turn .turn-go').textContent, inLine: !!document.querySelector('#kh .kl.on #turn'), r: document.querySelector('#turn .rg').getBoundingClientRect().width, h: document.querySelector('#turn').getBoundingClientRect().height }));
      ok('после диктора: «Твоя очередь: повтори вслух» + «Дальше ›» under the current line, 28 ring, 44 row, player keeps «Пауза»', t1.look === 'Пауза' && t1.txt === 'Твоя очередь: повтори вслух' && N(t1.go) === 'Дальше ›' && t1.inLine && t1.r === 28 && t1.h >= 44);
      await p.click('#play'); await p.waitForTimeout(2500);
      const fr = await p.evaluate(() => ({ look: document.querySelector('#play').getAttribute('aria-label'), turn: !!document.querySelector('#turn') }));
      ok('после диктора: Pause freezes the countdown (turn stays, Play shown)', fr.look === 'Играть' && fr.turn);
      await p.click('#play'); await p.waitForTimeout(200);
      if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/turn-' + scheme + '.png' });
      await p.waitForSelector('#turn', { state: 'detached', timeout: 10000 }); await p.waitForTimeout(300);
      ok('после диктора: after the wait the next line plays', await p.evaluate(() => document.querySelector('#play').getAttribute('aria-label') === 'Пауза'));
      await p.waitForSelector('#turn', { timeout: 20000 }); await p.click('#turn'); await p.waitForTimeout(300);
      ok('после диктора: tap on the row skips the wait', await p.evaluate(() => !document.querySelector('#turn') && document.querySelector('#play').getAttribute('aria-label') === 'Пауза'));
      await p.waitForSelector('#turn', { timeout: 20000 });
      const k1 = await p.evaluate(() => +document.querySelector('#turn').closest('.kl').dataset.k);
      await p.click('#again'); await p.waitForTimeout(300);
      const ag = await p.evaluate(() => ({ turn: !!document.querySelector('#turn'), play: document.querySelector('#play').getAttribute('aria-label') }));
      await p.waitForSelector('#turn', { timeout: 20000 });
      const k2 = await p.evaluate(() => +document.querySelector('#turn').closest('.kl').dataset.k);
      ok('после диктора: «↺ Ещё раз» replays the line, the turn comes back on the same line (' + k1 + '→' + k2 + ')', !ag.turn && ag.play === 'Пауза' && k1 === k2);
      await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('.mini'); await p.waitForTimeout(400);
      const m = await p.evaluate(() => ({ cap: document.querySelector('.mini small').textContent, s: JSON.parse(localStorage.getItem('ga2_state')).days }));
      ok('mini-player caption «Диалог 1 · Говорить»; «Говорить» time counted (' + JSON.stringify(m.s) + ')', /Говорить/.test(m.cap) && Object.values(m.s)[0].s >= 1);
    }
    await ctx.close();
  }
});
