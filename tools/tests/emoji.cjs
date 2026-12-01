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
    await p.waitForSelector('#wem-open'); await p.waitForTimeout(600);
    ok(scheme + ': sheet has «Свой значок» empty row', await p.evaluate(() => /Свой значок/.test(document.querySelector('#wem-open').textContent) && !!document.querySelector('#wem-open .wem-c.dash')));
    await p.click('#wem-open'); await p.waitForSelector('.emp-e'); await p.waitForTimeout(300);
    const P = await p.evaluate(() => { const sh = document.querySelector('.modal-sheet'), gs = [...document.querySelectorAll('.emp-g')]; return { full: sh.classList.contains('emp-on') && getComputedStyle(sh.querySelector('.wc-body') || sh.querySelector('.wcard-w')).display === 'none',
      noKb: document.activeElement.id !== 'emp-q', tabs: document.querySelectorAll('#emp-tabs button').length, labels: [...document.querySelectorAll('.emp-l')].map(l => l.textContent).join('|'), n: document.querySelectorAll('.emp-e').length,
      cols: getComputedStyle(gs[0]).gridTemplateColumns.split(' ').length, cw: document.querySelector('.emp-e').getBoundingClientRect().width, title: document.querySelector('.emp-hd b').textContent }; });
    ok(scheme + ': panel fills the sheet, no keyboard, 8 tabs (no recent yet), 8 sections, 8 columns ≥ 42 px (' + P.n + ' emoji, «' + P.title + '»)', P.full && P.noKb && P.tabs === 8 && /^Смайлы и люди\|Животные/.test(P.labels) && P.n > 1500 && P.cols === 8 && P.cw >= 41.5);
    await p.click('#emp-tabs button[data-s="2"]'); await p.waitForTimeout(400);
    ok(scheme + ': tab «🍔» scrolls to «Еда и напитки» and becomes active', await p.evaluate(() => { const sc = document.querySelector('#emp-sc'), l = document.querySelector('#emp-s2'); return Math.abs(l.offsetTop - sc.offsetTop - sc.scrollTop) < 12 && document.querySelector('#emp-tabs button.on').dataset.s === '2'; }));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/emoji-panel-' + scheme + '.png' });
    await p.click('#emp-x'); await p.waitForTimeout(250);
    ok(scheme + ': «Отмена» returns the empty row', await p.evaluate(() => !!document.querySelector('#wem-open.wem-add') && !document.querySelector('.emp') && !document.querySelector('.modal-sheet.emp-on')));
    await p.click('#wem-open'); await p.waitForSelector('.emp-e');
    await p.evaluate(() => { window.__top = document.querySelector('.modal-sheet').getBoundingClientRect().top; });
    await p.fill('#emp-q', 'ыыыщщ'); await p.waitForTimeout(200);
    ok(scheme + ': nothing found message, sheet top does not move (AD panel r1-1)', await p.evaluate(() => /Ничего не нашли/.test(document.querySelector('#emp-sc').textContent) && document.querySelector('#emp-tabs').classList.contains('off') && Math.abs(document.querySelector('.modal-sheet').getBoundingClientRect().top - window.__top) < 1));
    await p.fill('#emp-q', 'Солнц'); await p.waitForTimeout(200);
    const fr = await p.evaluate(() => ({ t: document.querySelector('.emp-n').textContent, es: [...document.querySelectorAll('.emp-e')].map(b => b.dataset.e) }));
    ok(scheme + ': search «Солнц» → «Найдено N», ☀️ first (' + fr.es.slice(0, 6).join('') + ')', /^Найдено \d+/.test(fr.t.replace(/ /g, ' ')) && fr.es[0] === '☀️' && fr.es.length >= 3);
    await p.fill('#emp-q', 'ёж'); await p.waitForTimeout(200);
    ok(scheme + ': ё = е in search («ёж» → 🦔)', await p.evaluate(() => [...document.querySelectorAll('.emp-e')].some(b => b.dataset.e === '🦔')));
    await p.fill('#emp-q', 'солнц'); await p.waitForTimeout(200);
    await p.click('.emp-e[data-e="☀️"]'); await p.waitForTimeout(400);
    const a = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ga2_state') || '{}'), w = document.querySelector('#kh .kl[data-k="2"] .kw');
      return { em: s.emoji || {}, rec: s.emojiRecent || [], set: !!document.querySelector('button#wem-open.wem-c') && !!document.querySelector('#wem-rm') && !/Сменить/.test(document.querySelector('#wem').textContent), on: w.querySelector('.kem') && w.querySelector('.kem').textContent, n: document.querySelectorAll('#kh .kem').length, closed: !document.querySelector('.emp') }; });
    const key = Object.keys(a.em)[0];
    ok(scheme + ': tap sets it by lemma «' + key + '», panel collapses to the set row (circle + «Убрать», no «Сменить»)', key && a.em[key] === '☀️' && a.rec[0] === '☀️' && a.set && a.closed);
    ok(scheme + ': tapped word shows ☀️ live behind the sheet (' + a.n + ' in dialogue)', a.on === '☀️' && a.n >= 1);
    const g = await p.evaluate(() => [...document.querySelectorAll('#kh .kw')].filter(w => w.querySelector('.kem')).map(w => { const r = w.getClientRects(), k = w.querySelector('.kem').getBoundingClientRect(), t = w.dataset.t; return { one: r.length === 1, inside: k.top >= r[0].top - 2 && k.bottom <= r[0].bottom + 2, punct: !/[.,!?]$/.test(w.textContent) || /\p{Extended_Pictographic}️?[.,!?:;…»"]+$/u.test(w.textContent) || !/[.,!?]$/.test(t) }; }));
    ok(scheme + ': word + emoji on one line, emoji before punctuation', g.length && g.every(x => x.one && x.inside && x.punct));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/emoji-sheet-' + scheme + '.png' });
    await p.click('#wem-rm'); await p.waitForTimeout(300);
    ok(scheme + ': «Убрать» removes at once, «Вернуть» in the row', await p.evaluate(() => !document.querySelector('#kh .kem') && !!document.querySelector('#wem-undo')));
    await p.click('#wem-undo'); await p.waitForTimeout(300);
    ok(scheme + ': «Вернуть» brings it back', await p.evaluate(() => document.querySelectorAll('#kh .kem').length >= 1 && !!document.querySelector('#wem-rm')));
    await p.click('#wem-open'); await p.waitForSelector('.emp-e'); await p.waitForTimeout(200);
    ok(scheme + ': tap on the set circle opens the panel: «Твои значки» first with ☀️ ringed, 🕘 tab', await p.evaluate(() => document.querySelector('.emp-l').textContent === 'Твои значки' && document.querySelector('.emp-g .emp-e.on').dataset.e === '☀️' && document.querySelectorAll('#emp-tabs button').length === 9 && document.querySelector('#emp-tabs button.on').dataset.s === 'r'));
    await p.click('.emp-g .emp-e.on'); await p.waitForTimeout(300);
    await p.mouse.click(10, 60); await p.waitForTimeout(700);
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/emoji-text-' + scheme + '.png' });
    // tapping the emoji itself opens its word
    await p.evaluate(() => document.querySelector('#kh .kem').click());
    await p.waitForSelector('.modal-sheet'); await p.waitForTimeout(600);
    ok(scheme + ': tap on the emoji opens the word sheet with the emoji set', await p.evaluate(() => !!document.querySelector('#wem-rm') && document.querySelector('.wem .wem-c').textContent === '☀️'));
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
