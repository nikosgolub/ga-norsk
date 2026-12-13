// Polyglot (owner-only, temporary): hidden gate, Home card, list, lesson, exercise (decoys, right/wrong, return at end), stats row, engine.
const { run, base } = require('./lib.cjs');
const V = require('fs').readFileSync(__dirname + '/../../js/core/build.js', 'utf8').match(/BUILD = '([^']+)'/)[1];   // same module instance as the app
run('poly', async ({ ok, page }) => {
  // gate off: no trace
  const [c0, p0] = await page(base(), { w: 393, h: 852, scheme: 'dark' }); await p0.waitForSelector('#go');
  ok('off: no Polyglot card on Home', !(await p0.$('.pl-card')));
  await p0.click('#abv', { delay: 1700 }); await p0.waitForSelector('.pl-card');
  ok('long-press on the version line turns it on (card appears), no «Что нового»', !(await p0.$('.pop')) && await p0.evaluate(() => JSON.parse(localStorage.ga2_state).poly === true));
  await p0.click('#abv', { delay: 1700 }); await p0.waitForFunction(() => !document.querySelector('.pl-card'));
  ok('long-press again turns it off', await p0.evaluate(() => JSON.parse(localStorage.ga2_state).poly === false));
  const e = await p0.evaluate(async V => { const E = await import('./js/poly/engine.js?v=' + V);
    const q = E.LESSONS[0].parts[0].q[0], m = E.makePool(q, 0), m4 = E.makePool({ no: 'Bilen min er ny' }, 4);
    return { n: E.LESSONS.length, tot: E.LESSONS.reduce((a, l) => a + l.parts.reduce((b, p) => b + p.q.length, 0), 0), extra: m.pool.length - m.target.length, marked: m.marked.size, mk4: [...m4.marked],
      exact: E.isCorrect(m.target, q.no), eq: E.isCorrect(['jeg', 'jobber', 'i', 'dag'], 'I dag jobber jeg'), v2bad: E.isCorrect(['i', 'dag', 'jeg', 'jobber'], 'I dag jobber jeg'), hint: E.v2Hint(['i', 'dag', 'jeg', 'jobber']),
      allPools: E.LESSONS.every(l => l.parts.every(p => p.q.every(q => { const x = E.makePool(q, 0); return E.isCorrect(x.target, q.no) && x.pool.length >= x.target.length; }))) }; }, V);
  ok('engine: 17 lessons, 1371 phrases (' + JSON.stringify(e) + ')', e.n === 17 && e.tot === 1371);
  ok('engine: decoys present; marker = lesson grammar only (min in «Bilen min er ny»)', e.extra > 0 && e.mk4.join() === '1');
  ok('engine: exact answer + equal order accepted, wrong V2 rejected with hint', e.exact && e.eq && !e.v2bad && e.hint === 'i dag');
  ok('engine: every phrase is solvable from its own chips', e.allPools);
  await c0.close();

  // on
  const st = Object.assign(base(), { poly: true });
  const [ctx, p] = await page(st, { w: 375, h: 667, scheme: 'light' }); await p.waitForSelector('.pl-card');
  ok('card points to lesson 1 part 1', /Урок\s1/.test(await p.textContent('.pl-card')) && /Часть\s1/.test(await p.textContent('.pl-card')));
  await p.click('#pl-all'); await p.waitForSelector('.pl-li');
  ok('list: 17 rows, first is current', (await p.$$('.pl-li')).length === 17 && await p.evaluate(() => document.querySelector('.pl-li').classList.contains('cur')));
  ok('list fits the width (no horizontal scroll)', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.click('.pl-li[data-l="4"]'); await p.waitForSelector('.pl-pt');
  ok('lesson page: 3 parts + CTA part 1', (await p.$$('.pl-pt')).length === 3 && /часть\s1/.test(await p.textContent('#pl-cta')));
  await p.click('#pl-cta'); await p.waitForSelector('.ch-pool [data-add]');
  ok('exercise: no speaker before the answer', !(await p.$('#snd')));
  // build the right answer from the engine
  const build = async right => {
    const words = await p.evaluate(async ([right, V]) => { const E = await import('./js/poly/engine.js?v=' + V); const st = JSON.parse(localStorage.ga2_state);
      const nz = t => t.replace(/\s+/g, ' ').trim(), q = nz(document.querySelector('.ch-q').textContent), ph = E.LESSONS[4].parts[0].q.find(x => nz(x.ru) === q); const w = E.sentenceWords(ph.no); return right ? w : w.slice().reverse(); }, [right, V]);
    for(const w of words){ const id = await p.evaluate(w => { const b = [...document.querySelectorAll('.ch-pool [data-add]:not([disabled])')].find(b => b.textContent === w); return b && b.dataset.add; }, w); await p.click('[data-add="' + id + '"]'); }
    await p.click('#check'); await p.waitForSelector('#next');
  };
  await build(true);
  ok('right: big sentence + speaker + all chips green', await p.evaluate(() => !!document.querySelector('.pl-big') && !!document.querySelector('#snd') && !document.querySelector('.ch-plate .bad')));
  ok('right: counted in progress', await p.evaluate(() => (JSON.parse(localStorage.ga2_state).pg.d['4.0'] || []).length === 1));
  await p.click('#next'); await p.waitForSelector('.ch-q');
  await build(false);
  ok('wrong: «вернётся в конце части»', /вернётся\sв\sконце/.test(await p.textContent('.chips')));
  await p.click('#next'); await p.waitForSelector('.ch-q');
  ok('no horizontal scroll in the exercise', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.click('#bk'); await p.waitForSelector('.pl-pt');
  ok('lesson page shows 1 of N on part 1', /^1\sиз/.test(await p.textContent('.pl-pt small')));
  await ctx.close();

  // stats row
  const s2 = Object.assign(base(), { poly: true, pg: { d: {}, t: {} } });
  const d = new Date(); s2.pg.t[d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')] = 600;
  const [c3, p3] = await page(s2, { w: 393, h: 852, scheme: 'dark' }); await p3.waitForSelector('#go');
  await p3.click('.tab[data-tab=stats]'); await p3.waitForSelector('.pl-st');
  ok('stats: Polyglot row with 10 min', /10\sмин/.test(await p3.textContent('.pl-st')));
  await c3.close();
});
