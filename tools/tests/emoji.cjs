// Own emoji per word (EMOJI-SPEC 1.12): set from the word sheet, shown after every form of the lemma in the dialogue text,
// word + emoji never split across lines, tap on the emoji still opens the word, «Убрать» + «Вернуть», card front + list rows.
const { run, base, SCHEMES, toTask } = require('./lib.cjs');
const st = extra => Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }, extra || {});

run('emoji', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const [ctx, p] = await page(st(), { scheme });
    await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { const a = document.querySelector('#play'); if(a && /Пауза|Pause/.test(a.getAttribute('aria-label') || '')) a.click(); });
    await p.evaluate(() => document.querySelector('#kh .kl[data-k="2"] .kw').click());
    await p.waitForSelector('#wem-add'); await p.waitForTimeout(600);
    ok(scheme + ': sheet has «Свой значок» empty row', await p.evaluate(() => /Свой значок/.test(document.querySelector('#wem-add').textContent) && !!document.querySelector('#wem-add .wem-c.dash')));
    await p.click('#wem-add'); await p.waitForTimeout(300);
    ok(scheme + ': first time → only «Другой…», hidden input focused', await p.evaluate(() => !document.querySelector('.wem-e') && !!document.querySelector('#wem-other') && document.activeElement && document.activeElement.id === 'wem-in'));
    await p.click('#wem-x'); await p.waitForTimeout(250);
    ok(scheme + ': picker «Отмена» returns the empty row (AD r2-1)', await p.evaluate(() => !!document.querySelector('#wem-add') && !document.querySelector('.wem-pick')));
    await p.click('#wem-add'); await p.waitForTimeout(300);
    await p.fill('#wem-in', 'k'); await p.waitForTimeout(200);
    ok(scheme + ': a letter is rejected with a hint', await p.evaluate(() => /Выбери эмодзи/.test(document.querySelector('.wem').textContent.replace(/ /g, ' ')) && !document.querySelector('#kh .kem')));
    await p.fill('#wem-in', '☀️x'); await p.waitForTimeout(400);
    const a = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ga2_state') || '{}'), w = document.querySelector('#kh .kl[data-k="2"] .kw');
      return { em: s.emoji || {}, rec: s.emojiRecent || [], set: !!document.querySelector('#wem-chg') && !!document.querySelector('#wem-rm'), on: w.querySelector('.kem') && w.querySelector('.kem').textContent, n: document.querySelectorAll('#kh .kem').length }; });
    const key = Object.keys(a.em)[0];
    ok(scheme + ': first emoji grapheme stored by lemma «' + key + '», sheet shows Сменить/Убрать', key && a.em[key] === '☀️' && a.rec[0] === '☀️' && a.set);
    ok(scheme + ': tapped word shows ☀️ live behind the sheet (' + a.n + ' in dialogue)', a.on === '☀️' && a.n >= 1);
    const g = await p.evaluate(() => [...document.querySelectorAll('#kh .kw')].filter(w => w.querySelector('.kem')).map(w => { const r = w.getClientRects(), k = w.querySelector('.kem').getBoundingClientRect(), t = w.dataset.t; return { one: r.length === 1, inside: k.top >= r[0].top - 2 && k.bottom <= r[0].bottom + 2, punct: !/[.,!?]$/.test(w.textContent) || /\p{Extended_Pictographic}️?[.,!?:;…»"]+$/u.test(w.textContent) || !/[.,!?]$/.test(t) }; }));
    ok(scheme + ': word + emoji on one line, emoji before punctuation', g.length && g.every(x => x.one && x.inside && x.punct));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/emoji-sheet-' + scheme + '.png' });
    await p.click('#wem-rm'); await p.waitForTimeout(300);
    ok(scheme + ': «Убрать» removes at once, «Вернуть» in the row', await p.evaluate(() => !document.querySelector('#kh .kem') && !!document.querySelector('#wem-undo')));
    await p.click('#wem-undo'); await p.waitForTimeout(300);
    ok(scheme + ': «Вернуть» brings it back', await p.evaluate(() => document.querySelectorAll('#kh .kem').length >= 1 && !!document.querySelector('#wem-chg')));
    await p.click('#wem-chg'); await p.waitForTimeout(300);
    ok(scheme + ': «Сменить» shows «Твои значки» with the used emoji', await p.evaluate(() => /Твои значки/.test(document.querySelector('.wem').textContent) && [...document.querySelectorAll('.wem-e')].map(b => b.dataset.e).join() === '☀️'));
    await p.click('.wem-e'); await p.waitForTimeout(300);
    await p.mouse.click(10, 60); await p.waitForTimeout(700);
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/emoji-text-' + scheme + '.png' });
    // tapping the emoji itself opens its word
    await p.evaluate(() => document.querySelector('#kh .kem').click());
    await p.waitForSelector('.modal-sheet'); await p.waitForTimeout(600);
    ok(scheme + ': tap on the emoji opens the word sheet with the emoji set', await p.evaluate(() => !!document.querySelector('#wem-chg') && document.querySelector('.wem .wem-c').textContent === '☀️'));
    await p.mouse.click(10, 60); await p.waitForTimeout(600);
    await ctx.close();

    // Cards: list rows + front of the review card (seed an emoji on every word of the first dialogue)
    const [c1, q] = await page(st(), { scheme });
    await q.waitForSelector('#go'); await q.click('.tab[data-tab=cards]'); await q.waitForSelector('.fold'); await q.click('.fold'); await q.waitForSelector('.cseg'); await q.waitForTimeout(300);
    const keys = await q.evaluate(() => [...document.querySelectorAll('.crow b')].map(b => b.textContent.replace(/^(å|en|ei|et) /, '').toLowerCase()));
    await c1.close();
    const em = {}; keys.forEach(k => { em[k] = '🐟'; });
    const [c2, r] = await page(st({ emoji: em }), { scheme });
    await r.waitForSelector('#go'); await r.click('.tab[data-tab=cards]'); await r.waitForSelector('.fold'); await r.click('.fold'); await r.waitForSelector('.cseg'); await r.waitForTimeout(300);
    const l = await r.evaluate(() => { const c = document.querySelector('.crow .cem'); return { n: document.querySelectorAll('.crow .cem').length, rows: document.querySelectorAll('.crow').length, fs: c && getComputedStyle(c).fontSize }; });
    ok(scheme + ': «Слова диалога» rows show the emoji 20 px after the word (' + l.n + '/' + l.rows + ')', l.n === l.rows && l.n > 0 && l.fs === '20px');
    if(process.env.SHOT) await r.screenshot({ path: process.env.SHOT + '/emoji-list-' + scheme + '.png' });
    const rev = await r.$('#rev');
    if(rev){
      await rev.click(); await r.waitForSelector('#show'); await r.waitForTimeout(300);
      const f = await r.evaluate(() => { const e = document.querySelector('.rem'), q = document.querySelector('.rq'); return e && { fs: getComputedStyle(e).fontSize, above: e.getBoundingClientRect().bottom <= q.getBoundingClientRect().top + 4, mid: Math.abs((e.getBoundingClientRect().left + e.getBoundingClientRect().right) / 2 - (q.getBoundingClientRect().left + q.getBoundingClientRect().right) / 2) < 3 }; });
      ok(scheme + ': card front: 56 px emoji centered above the word', f && f.fs === '56px' && f.above && f.mid);
      if(process.env.SHOT) await r.screenshot({ path: process.env.SHOT + '/emoji-card-' + scheme + '.png' });
      await r.click('#show'); await r.waitForSelector('#yes'); await r.waitForTimeout(200);
      ok(scheme + ': card back: emoji not repeated', await r.evaluate(() => !document.querySelector('.rem')));
    } else ok(scheme + ': review button present in the dialogue words', false);
    await c2.close();
    // lemma binding across forms: «er» → være, «Kom,» → komme; emoji stays painted (focus mode clips text fill)
    const [c3, f] = await page(st({ emoji: { 'være': '🐟', komme: '☀️' } }), { scheme });
    await f.waitForSelector('#go'); await toTask(f); await f.waitForSelector('#kh .kl', { state: 'attached', timeout: 15000 }); await f.waitForTimeout(800);
    const fm = await f.evaluate(() => { const ws = [...document.querySelectorAll('#kh .kw')].filter(w => w.querySelector('.kem')); return { t: ws.map(w => w.textContent).join('|'), fill: ws.map(w => getComputedStyle(w.querySelector('.kem')).webkitTextFillColor) }; });
    ok(scheme + ': every form of the lemma gets it (' + fm.t + ')', /er🐟/.test(fm.t) && /Kom☀️,/.test(fm.t) && fm.fill.every(c => c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent'));
    await c3.close();
  }
});
