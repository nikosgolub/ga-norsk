// Dialog hub (SPEC.md step 1 + EXAM-SPEC §0, owner 1.12 option Б): Home «Продолжить» → hub (no autoplay); hub = cover, exam status line
// («Экзамен впереди» / «Осталось пересдать N» / «Диалог пройден»), exam card (exam.cjs), no «k из 3», no bar, no done checks; «Занятия»: 3 tasks, the one after the task used last is
// outlined with «Дальше», rest = chevron; + 2 optional. Task screens: no mode switch, no «Готово»; header = Back + «Полчаса N из 6» + ring.
const { run, dk, base, SIZES, SCHEMES } = require('./lib.cjs');
const N = s => String(s).replace(/\u00a0/g, ' ');
const ST = (p01) => Object.assign(base(), { days: { [dk()]: { l: 300, f: 0, s: 0 } }, path: { '01nor': p01 } });
run('hub', async ({ ok, page }) => {
  // AD 2.12 (2.34 follow-up): the three task rows stay equal height whichever row carries the «Дальше» pill, at 375 and 393
  for(const [w, h] of SIZES) for(const last of [null, 'listen', 'follow']){
    const pth = { stage: 'follow', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {} }; if(last) pth.last = last;
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': pth } }), { w, h });
    await p.waitForSelector('#go'); await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.waitForTimeout(400);
    const E = await p.evaluate(() => { const ts = [...document.querySelectorAll('.hb-task')].slice(0, 3); return { pill: ts.map(t => !!t.querySelector('.hub-pill')).indexOf(true), hs: ts.map(t => Math.round(t.getBoundingClientRect().height)) }; });
    ok(w + ' last=' + last + ': pill on row ' + E.pill + ', rows equal height (' + E.hs.join('/') + ')', E.pill >= 0 && E.hs.every(x => Math.abs(x - E.hs[0]) < 1));
    await ctx.close();
  }
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(ST({ stage: 'follow', sec: { l: 4000, f: 0, s: 0 }, heard: [], rec: {}, last: 'listen', at: 1 }), { scheme, w, h });
    await p.waitForSelector('#go'); await p.waitForTimeout(300);
    const H = await p.evaluate(() => ({ lab: document.querySelector('.ccard .lab').textContent + ' | ' + document.querySelector('.ccard .cap').textContent, btn: document.querySelector('#go').textContent }));
    ok(T + ': Home card «Слушать» (last used task), overline «01 · Слушать», title «Vekkerklokka…», no «из 3 заданий», button «Продолжить» (' + N(H.lab) + ')', /^01 · Слушать \| /.test(N(H.lab)) && /^Vekkerklokka/.test(N(await p.evaluate(() => document.querySelector('.ccard .ct').textContent))) && !/из 3/.test(N(H.lab)) && H.btn === 'Продолжить');
    await p.click('.ccard .ct'); await p.waitForSelector('.hub'); await p.waitForTimeout(400);
    const U = await p.evaluate(() => { const ts = [...document.querySelectorAll('.hb-task')], cv = document.querySelector('.hub-cv').getBoundingClientRect();
      return { audio: !document.querySelector('.mini'), ex: document.querySelector('.hub-ex') && document.querySelector('.hub-ex').textContent, noBar: !document.querySelector('.hub-bar') && !document.querySelector('.hub-prog') && !document.querySelector('.hb-chk'), noH: !/\d\s*(ч|мин)/.test(document.querySelector('.hub').textContent),
        sec: [...document.querySelectorAll('.hub-sec')].map(x => x.textContent).join('|'),
        tasks: ts.map(t => t.dataset.task + ':' + (t.querySelector('.hub-pill') ? 'next' : 'chev') + (t.classList.contains('rec') ? '+rec' : '')),
        cv: Math.abs(cv.width / cv.height - (innerHeight < 760 ? 8 / 3 : 1.6)) < 0.02 && Math.abs(cv.width - (innerWidth - 48)) < 2, h44: ts.every(t => t.getBoundingClientRect().height >= 44) && ts.slice(0, 3).every(t => Math.abs(t.getBoundingClientRect().height - ts[0].getBoundingClientRect().height) < 1), sx: document.documentElement.scrollWidth <= innerWidth,
        oneLine: [...document.querySelectorAll('.hb-tx small')].every(s => s.getBoundingClientRect().height < 24) }; });
    ok(T + ': hub: status «Экзамен впереди», no bar / count / checks / time, cover 16:10 (8:3 below 760 high) full width, sections «Занятия | Экзамен | Дополнительно»', N(U.ex) === 'Экзамен впереди' && U.noBar && U.noH && U.cv && U.sx && U.sec === 'Занятия|Экзамен|Дополнительно');
    ok(T + ': last used Слушать → Следить recommended, others chevron (' + U.tasks.join(' ') + ')', U.tasks.join(' ') === 'listen:chev follow:next+rec speak:chev exam:chev words:chev chips:chev' && U.h44);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/hub-' + scheme + '.png', fullPage: true });
    await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(600);
    const S = await p.evaluate(() => ({ seg3: !!document.querySelector('.seg3'), info: document.querySelector('#binfo').textContent, sw: !!document.querySelector('.seg-s, .roles, #trk'), done: !document.querySelector('#done'), plate: !!document.querySelector('#mnext, #chips') }));
    ok(T + ': Говорить opened from the hub: no top switch, info «Говорить · Полчаса 1 из 6», no speaking modes / progress bar (SPEAK-SPEC), no «Готово» at all', !S.seg3 && N(S.info) === 'Говорить · Полчаса 1 из 6' && !S.sw && S.done && !S.plate);
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.waitForTimeout(300);
    const A = await p.evaluate(() => ({ rec: document.querySelector('.hb-task.rec').dataset.task, st: JSON.parse(localStorage.getItem('ga2_state')).path['01nor'] }));
    ok(T + ': after Говорить → Слушать recommended (cycle), last saved, dialog not done', A.rec === 'listen' && A.st.last === 'speak' && A.st.stage !== 'done');
    await p.click('#bk'); await p.waitForSelector('.ccard'); await p.waitForTimeout(300);
    ok(T + ': Home card follows: «01 · Говорить»', /^01 · Говорить/.test(N(await p.evaluate(() => document.querySelector('.ccard .lab').textContent))));
    if(scheme === 'dark' && w === 393){                 // mini-player → the task it plays; Path row → hub
      await p.click('.ccard .ct'); await p.waitForSelector('.hub'); await p.click('[data-task="follow"]'); await p.waitForSelector('#kh .kl');
      await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Играть') a.click(); }); await p.waitForTimeout(500);
      await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('.mini');
      await p.click('.mini-t'); await p.waitForSelector('.dlg'); await p.waitForTimeout(300);
      ok('mini-player opens the task it plays (Следить)', await p.evaluate(() => !!document.querySelector('.m-follow:not(.m-speak)')));
      await p.click('#bk'); await p.waitForSelector('.tab[data-tab="path"]'); await p.click('.tab[data-tab="path"]'); await p.waitForSelector('.ti[data-i="1"]'); await p.click('.ti[data-i="1"]');
      await p.waitForSelector('.hub'); ok('Path row opens the hub; a fresh dialog recommends Слушать', await p.evaluate(() => document.querySelector('.hb-task.rec').dataset.task === 'listen'));
      await p.click('[data-task="listen"]'); await p.waitForSelector('.m-listen'); await p.waitForTimeout(400);
      if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/listen-' + scheme + '.png' });
      ok('Слушать from the hub: square cover, no switch, no «Готово»', await p.evaluate(() => !document.querySelector('.seg3') && !!document.querySelector('.m-listen .art') && !document.querySelector('#done')));
      await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForTimeout(400);
      if(!(await p.$('.ccard'))){ await p.click('.tab[data-tab="home"]'); await p.waitForSelector('.ccard'); }
      ok('Home follows the dialog used last (dialog 2 opened from the path)', /^02/.test(N(await p.evaluate(() => document.querySelector('.ccard .lab').textContent))));
    }
    await ctx.close();
  }
  // hub-fold SPEC 3.12: all three lessons above the fold on short screens, one-line hints, whichever row carries «Дальше»; dialog 29 (2-line title) too
  for(const [w, h] of [[375, 667], [393, 700]]) for(const [di, last] of [[0, 'speak'], [0, 'listen'], [0, 'follow'], [28, null]]){
    const id = di === 0 ? '01nor' : '29nor', pth = { stage: 'follow', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {} }; if(last) pth.last = last;
    const st = Object.assign(base(), { path: { [id]: pth } }); if(di) for(let k = 1; k <= 28; k++) st.path[String(k).padStart(2, '0') + 'nor'] = { stage: 'done', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {} };
    const [ctx, p] = await page(st, { w, h });
    await p.waitForSelector('.ccard'); await p.click('.tab[data-tab="path"]'); await p.waitForSelector('.ti[data-i="' + di + '"]');
    await p.$eval('.ti[data-i="' + di + '"]', e => e.scrollIntoView()); await p.click('.ti[data-i="' + di + '"]'); await p.waitForSelector('.hub'); await p.waitForTimeout(400);
    const F = await p.evaluate(() => { const sp = document.querySelector('[data-task=speak]').getBoundingClientRect(), t = document.querySelector('.hub-t').getBoundingClientRect();
      return { b: Math.round(sp.bottom + scrollY), ih: innerHeight, rec: (document.querySelector('.hb-task.rec') || {}).dataset?.task, h1: Math.round(t.height),
        one: [...document.querySelectorAll('.hb-task small')].every(s => s.getBoundingClientRect().height <= 20) }; });
    ok(w + '×' + h + ' dialog ' + (di + 1) + ' rec=' + F.rec + ' (h1 ' + F.h1 + '): «Говорить» bottom ' + F.b + ' ≤ ' + (F.ih - 16) + ', all hints one line', F.b <= F.ih - 16 && F.one);
    await ctx.close();
  }
  // a passed dialog (stage done): hub says «Диалог пройден» with a check and offers the next dialog
  const [c2, p2] = await page(ST({ stage: 'done', sec: { l: 100, f: 0, s: 0 }, heard: [], rec: {} }));
  await p2.waitForSelector('.ccard'); await p2.click('.tab[data-tab="path"]'); await p2.waitForSelector('.ti[data-i="0"]'); await p2.click('.ti[data-i="0"]'); await p2.waitForSelector('.hub');
  const D = await p2.evaluate(() => ({ ex: document.querySelector('.hub-ex').textContent, chk: !!document.querySelector('.hub-ex .hb-chk'), nx: document.querySelector('#hnext') && document.querySelector('#hnext').textContent, row: (() => { const b = document.querySelector('#hnext'), e = document.querySelector('.hb-task[data-task="exam"]'); return b && { rec: b.classList.contains('rec') && document.querySelectorAll('.hb-task.rec').length === 1, img: !!b.querySelector('.hb-ic img'), x: Math.round(b.getBoundingClientRect().left) === Math.round(e.getBoundingClientRect().left) && Math.round(b.getBoundingClientRect().width) === Math.round(e.getBoundingClientRect().width), sec: b.previousElementSibling.textContent, chev: !!b.querySelector('.hb-chev') && !b.querySelector('.hub-pill'), one: [b.querySelector('.hb-tx b'), b.querySelector('.hb-tx small')].every(e => e.getClientRects().length === 1) }; })() }));
  ok('passed dialog: «Диалог пройден» with a check, section «Дальше» + next-dialog row (' + N(D.nx) + ' | ' + JSON.stringify(D.row) + ')', N(D.ex) === 'Диалог пройден' && D.chk && /^02\s*På supermarked\s*В супермаркете, часть 1$/.test(N(D.nx)) && D.row.rec && D.row.img && D.row.x && /Дальше/i.test(D.row.sec) && D.row.chev);
  await p2.click('#hnext'); await p2.waitForFunction(() => /På supermarked/.test((document.querySelector('.hub-t') || {}).textContent || ''));
  ok('tap → next dialog hub', true);
  await c2.close();
});
