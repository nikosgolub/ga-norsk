// WORD-AUDIO SPEC 1.12: review card «Слово» / «Фраза» chips (layout, active state, word mp3 by hash, phrase still plays),
// word sheet speaker right of the headword (44, centred, plays the tapped form), every tap at the speaker's own speed (owner 2.12: no slow repeat, no hint toast).
const { run, base, SCHEMES, SIZES, toTask } = require('./lib.cjs');
run('wordaudio', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { scheme, w, h });
    const reqs = []; p.on('request', r => { if(/audio\/w\//.test(r.url())) reqs.push(r.url()); });
    await p.waitForSelector('#go');
    // review card
    await p.click('.tab[data-tab=cards]'); await p.waitForSelector('.fold'); await p.click('.fold'); await p.waitForSelector('.cseg'); await p.click('#rev'); await p.waitForSelector('#show');
    const c = await p.evaluate(() => { const b = [...document.querySelectorAll('.sndrow .sndc')], r = b.map(x => x.getBoundingClientRect()), row = document.querySelector('.sndrow').getBoundingClientRect(), card = document.querySelector('.rcard').getBoundingClientRect();
      return { labels: b.map(x => x.textContent), h: r.map(x => x.height), gap: r[1] ? Math.round(r[1].left - r[0].right) : -1, centred: Math.abs((r[0].left + r[r.length - 1].right) / 2 - (card.left + card.right) / 2) < 2, old: !!document.querySelector('.rcard .spk.under'), word: b[0].dataset.word }; });
    ok(T + ': review card has «Слово» + «Фраза» chips, 40 high, gap 8, centred, no old speaker', c.labels.join() === 'Слово,Фраза' && c.h.every(x => x === 40) && c.gap === 8 && c.centred && !c.old);
    await p.evaluate(() => { const b = document.querySelector('.sndc[data-word]'); window.__lit = ''; new MutationObserver(() => { if(b.classList.contains('on')) window.__lit = getComputedStyle(b).getPropertyValue('background-color') + '|' + b.getAttribute('aria-pressed'); }).observe(b, { attributes: true }); b.style.transition = 'none'; });
    await p.click('.sndc[data-word]'); await p.waitForTimeout(150);
    const hash = await p.evaluate(async t => { const m = await import('./js/features/wordhash.js'); return m.wordHash(m.wordText(t)); }, c.word);
    const on = await p.evaluate(() => window.__lit);
    ok(T + ': «Слово» requests audio/w/<hash of «' + c.word + '»>.mp3 and turns blue', reqs.some(u => u.includes('audio/w/' + hash + '.mp3')) && /^rgb\(125, 122, 255\)\|true$/.test(on));
    ok(T + ': card stays on the front (chip tap does not flip)', !!(await p.$('#show')));
    await p.waitForTimeout(600); const air = await p.evaluate(() => { const t = document.querySelector('.toast'), b = document.querySelector('#show'); return t && b ? Math.round(b.getBoundingClientRect().top - t.getBoundingClientRect().bottom) : 99; });
    ok(T + ': hint toast keeps ≥16 px above «Показать перевод» (got ' + air + ')', air >= 16 || air === 99 && !(await p.$('.toast')));
    await p.click('.sndc[data-ctx]'); await p.waitForTimeout(400);
    const ph = await p.evaluate(() => ({ ctx: document.querySelector('.sndc[data-ctx]').classList.contains('on'), word: document.querySelector('.sndc[data-word]').classList.contains('on') }));
    ok(T + ': «Фраза» turns blue and stops the word', ph.ctx && !ph.word);
    await p.click('#bk'); await p.waitForSelector('.cseg'); await p.click('.tab[data-tab=home]'); await p.waitForSelector('#go');
    // word sheet in a dialog
    await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(600);
    const tapped = await p.evaluate(() => { const x = document.querySelector('#kh .kl[data-k="2"] .kw'); x.click(); return x.textContent; });
    await p.waitForSelector('#wc-snd'); await p.waitForTimeout(500);
    const s = await p.evaluate(() => { const b = document.querySelector('#wc-snd').getBoundingClientRect(), wd = document.querySelector('.wcard-hd .wcard-w').getBoundingClientRect(), sh = document.querySelector('.modal-sheet').getBoundingClientRect();
      return { w: b.width, h: b.height, right: Math.abs(b.right - (sh.right - parseFloat(getComputedStyle(document.querySelector('.modal-sheet')).paddingRight))) < 2, mid: Math.abs((b.top + b.bottom) / 2 - (wd.top + wd.bottom) / 2) < 3, after: b.left > wd.right }; });
    ok(T + ': sheet speaker 44×44, right edge, centred on the headword', s.w === 44 && s.h === 44 && s.right && s.mid && s.after);
    const n0 = reqs.length; await p.click('#wc-snd'); await p.waitForTimeout(150);
    const h2 = await p.evaluate(async t => { const m = await import('./js/features/wordhash.js'); return m.wordHash(m.wordText(t)); }, tapped);
    ok(T + ': sheet speaker plays the tapped form «' + tapped.trim() + '»', reqs.slice(n0).some(u => u.includes(h2)));
    await ctx.close();
  }
  // long multi-word headword does not overflow next to the button; slow repeat; hint once
  const [ctx, p] = await page(base(), { w: 375, h: 667 }); await p.waitForSelector('#go');
  const r = await p.evaluate(async () => {
    const wc = await import('./js/features/wordcard.js'); wc.openSheet('<div class="wcard-hd"><div class="wcard-w" lang="nb">å kle på seg</div><button class="wc-snd" id="wc-snd">x</button></div>');
    await new Promise(r => setTimeout(r, 400));
    const b = document.querySelector('#wc-snd').getBoundingClientRect(), sh = document.querySelector('.modal-sheet');
    return { inside: b.right <= sh.getBoundingClientRect().right, sx: sh.scrollWidth <= sh.clientWidth + 1, w: b.width };
  });
  ok('«å kle på seg» + speaker fit at 375', r.inside && r.sx && r.w === 44);
  const rates = await p.evaluate(async () => {
    const wa = await import('./js/features/wordaudio.js'), out = [];
    const orig = window.Audio; window.Audio = function(src){ const a = new orig(src); out.push(a); return a; };
    wa.playWord('en mamma'); wa.playWord('en mamma'); wa.playWord('en mamma');
    window.Audio = orig; return { r: out.map(a => a.playbackRate), toast: document.querySelectorAll('.toast').length };
  });
  ok('taps 1/2/3 → always rate 1, no «медленнее» hint', rates.r.join() === '1,1,1' && rates.toast === 0);
  await p.waitForTimeout(2800);
  const miss = await p.evaluate(async () => { const wa = await import('./js/features/wordaudio.js'); speechSynthesis.getVoices = () => [{ lang: 'en-US' }]; wa.playWord('zzqx'); await new Promise(r => setTimeout(r, 600)); const t = document.querySelector('.toast'); return t ? t.textContent : ''; });
  ok('missing file + no Norwegian voice → toast «Озвучки для этого слова пока нет», no English voice', /Озвучки для этого слова пока нет/.test(miss));
  await ctx.close();
});
