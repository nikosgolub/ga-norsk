// Dialog hub (design-review/2026-12-01-hub/SPEC.md, step 1): Home «Продолжить» → hub (no autoplay); hub = cover, «k из 3», bar, 3 tasks
// (done = check, recommended = outline + «Дальше», rest = chevron) + 2 optional; task screens have no mode switch, header = Back + «Блок N из 6» + ring;
// «Готово» appears after 30 s of activity, closes the task, returns to the hub; 3/3 → dialog done, next dialog current; old stage migrates once.
const { run, dk, base, SIZES, SCHEMES } = require('./lib.cjs');
const N = s => String(s).replace(/\u00a0/g, ' ');
const ST = (p01) => Object.assign(base(), { days: { [dk()]: { l: 300, f: 0, s: 0 } }, path: { '01nor': p01 } });
run('hub', async ({ ok, page }) => {
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w;
    // migration: old stage «follow» → Слушать done, Следить recommended
    const [ctx, p] = await page(ST({ stage: 'follow', sec: { l: 4000, f: 0, s: 0 }, heard: [], rec: {} }), { scheme, w, h });
    await p.waitForSelector('#go'); await p.waitForTimeout(300);
    const H = await p.evaluate(() => ({ lab: document.querySelector('.ccard .lab').textContent + ' | ' + document.querySelector('.ccard .cap').textContent, btn: document.querySelector('#go').textContent }));
    ok(T + ': Home card «Диалог 1 · Следить», «1 из 3 заданий» (no per-dialog time, owner 1.12), button «Продолжить»', N(H.lab) === 'Диалог 1 · Следить | 1 из 3 заданий' && H.btn === 'Продолжить');
    await p.click('.ccard .ct'); await p.waitForSelector('.hub'); await p.waitForTimeout(400);   // the card body opens the hub too
    const U = await p.evaluate(() => { const ts = [...document.querySelectorAll('.hb-task')], cv = document.querySelector('.hub-cv').getBoundingClientRect();
      return { audio: !document.querySelector('.mini'), prog: document.querySelector('.hub-prog span').textContent, spans: document.querySelectorAll('.hub-prog span').length, noH: !/\d\s*(ч|мин)/.test(document.querySelector('.hub').textContent), bar: [...document.querySelectorAll('.hub-bar i')].map(i => i.className === 'f' ? 1 : 0).join(''),
        tasks: ts.map(t => t.dataset.task + ':' + (t.querySelector('.hb-chk') ? 'done' : t.querySelector('.hub-pill') ? 'next' : 'chev') + (t.classList.contains('rec') ? '+rec' : '')),
        cv: Math.abs(cv.width / cv.height - 1.6) < 0.02 && Math.abs(cv.width - (innerWidth - 48)) < 2, h44: ts.every(t => t.getBoundingClientRect().height >= 44) && ts.slice(0, 3).every(t => Math.abs(t.getBoundingClientRect().height - ts[0].getBoundingClientRect().height) < 1), sx: document.documentElement.scrollWidth <= innerWidth,
        oneLine: [...document.querySelectorAll('.hb-tx small')].every(s => s.getBoundingClientRect().height < 24) }; });
    ok(T + ': hub progress «1 из 3» and no time, bar 100, cover 16:10 full width', N(U.prog) === '1 из 3 обязательных заданий' && U.spans === 1 && U.noH && U.bar === '100' && U.cv && U.sx);
    ok(T + ': tasks: Слушать done, Следить recommended, Говорить chevron, 2 optional (' + U.tasks.join(' ') + ')', U.tasks.join(' ') === 'listen:done follow:next+rec speak:chev words:chev chips:chev' && U.h44);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/hub-' + scheme + '.png', fullPage: true });
    await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(600);
    const S = await p.evaluate(() => ({ seg3: !!document.querySelector('.seg3'), info: document.querySelector('#binfo').textContent, sw: [...document.querySelectorAll('.seg-s button')].map(b => b.textContent).join('|'), done: document.querySelector('#done').hidden, plate: !!document.querySelector('#mnext, #chips') }));
    ok(T + ': Говорить opened from the hub: no top switch, info «Говорить · Блок 1 из 6», «Вместе | После диктора | По ролям», no «Диалог освоен» plate, «Готово» hidden at first', !S.seg3 && N(S.info) === 'Говорить · Блок 1 из 6' && N(S.sw) === 'Вместе|После диктора|По ролям' && S.done && !S.plate);
    if(scheme === 'light' && w === 393){
      await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Играть') a.click(); });
      await p.waitForSelector('#done:not([hidden])', { timeout: 40000 });
      const D = await p.evaluate(() => { const b = document.querySelector('#done').getBoundingClientRect(), dk = document.querySelector('#dock').getBoundingClientRect(); return { above: b.bottom <= dk.top, mid: Math.abs(b.left + b.width / 2 - innerWidth / 2) < 2, w: b.width, h: b.height }; });
      ok("«Готово» after 30 s of playing: compact, centered right above the player, 44 high (" + JSON.stringify(D) + ")", D.above && D.mid && D.w < 200 && D.h === 44);
      if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/speak-done-' + scheme + '.png' });
      await p.click('#done'); await p.waitForSelector('.hub'); await p.waitForTimeout(300);
      const A = await p.evaluate(() => ({ t: [...document.querySelectorAll('.hb-task')].slice(0, 3).map(t => !!t.querySelector('.hb-chk')).join(), rec: document.querySelector('.hb-task.rec').dataset.task, paused: true }));
      ok('«Готово» → back on the hub, Говорить done, Следить still recommended', A.t === 'true,false,true' && A.rec === 'follow');
      await p.click('[data-task="follow"]'); await p.waitForSelector('#kh .kl');
      await p.waitForSelector('#done:not([hidden])', { timeout: 40000 }); await p.click('#done'); await p.waitForTimeout(500);
      const F = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ga2_state')).path['01nor']; return { st: s.stage, t: s.tasks, scr: !!document.querySelector('.hub'), bar: [...document.querySelectorAll('.hub-bar i.f')].length, prog: document.querySelector('.hub-prog span').textContent, nx: document.querySelector('#hnext') && document.querySelector('#hnext').textContent, pop: !!document.querySelector('[data-task=follow] .hb-chk.pop') }; });
      ok('3/3 → dialog done (stage done), hub: 3 segments, «Диалог пройден», the closed check pops, button «Диалог 2 ›»', F.st === 'done' && F.t.listen && F.t.follow && F.t.speak && F.scr && F.bar === 3 && F.prog === 'Диалог пройден' && N(F.nx) === 'Диалог 2 ›' && F.pop);
      await p.waitForTimeout(500); if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/hub-done-' + scheme + '.png', fullPage: true });
      await p.click('#bk'); await p.waitForSelector('.ccard'); await p.waitForTimeout(300);
      ok('Home: dialog 2 is current, «Диалог 2 · Слушать», «Начать»', N(await p.evaluate(() => document.querySelector('.ccard .lab').textContent + '|' + document.querySelector('#go').textContent)) === 'Диалог 2 · Слушать|Начать');
    }
    if(scheme === 'dark' && w === 393){                 // mini-player → the task it plays; Path row → hub
      await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Играть') a.click(); }); await p.waitForTimeout(500);
      await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('.mini');
      await p.click('.mini-t'); await p.waitForSelector('.dlg'); await p.waitForTimeout(300);
      ok('mini-player opens the task it plays (Говорить)', await p.evaluate(() => !!document.querySelector('.seg-s')));
      await p.click('#bk'); await p.waitForSelector('.tab[data-tab="path"]'); await p.click('.tab[data-tab="path"]'); await p.waitForSelector('.ti[data-i="1"]'); await p.click('.ti[data-i="1"]');
      await p.waitForSelector('.hub'); ok('Path row opens the hub', true);
      await p.click('[data-task="listen"]'); await p.waitForSelector('.m-listen'); await p.waitForTimeout(400);
      if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/listen-' + scheme + '.png' });
      ok('Слушать from the hub: square cover, no switch', await p.evaluate(() => !document.querySelector('.seg3') && !!document.querySelector('.m-listen .art')));
    }
    await ctx.close();
  }
  // cloud merge keeps tasks done on either device (OR per flag)
  const [c2, p2] = await page(ST({ stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {}, tasks: { listen: false, follow: true, speak: false } }));
  await p2.waitForSelector('#go');
  ok('saved tasks are used as is (no re-migration from stage): «Слушать», «1 из 3»', N(await p2.evaluate(() => document.querySelector('.ccard .lab').textContent + ' | ' + document.querySelector('.ccard .cap').textContent)) === 'Диалог 1 · Слушать | 1 из 3 заданий');
  await c2.close();
});
