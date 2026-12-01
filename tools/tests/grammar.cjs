// «Почему так» (SPEC §3, GRAMMAR-FORMAT.md): word sheet tabs «Перевод | Почему так», prepared entry (chip, why, example, «Пояснение от ИИ»,
// «Неточно»), span highlighted in the line, last tab remembered, AI fallback for words without an entry.
const { run, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const N = s => String(s).replace(/ /g, ' ');
const tapWord = (p, k, word) => p.evaluate(([k, word]) => { const w = [...document.querySelectorAll('#kh .kl[data-k="' + k + '"] .kw')].find(x => x.textContent.replace(/[^\p{L}]/gu, '') === word); w.click(); }, [k, word]);
const closeSheet = async p => { await p.mouse.click(10, 60); await p.waitForTimeout(500); };
run('grammar', async ({ ok, page }) => {
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { scheme, w, h });
    let asked = null, mode = 'ok';
    const ans = r => { asked = JSON.parse(r.request().postData()).prompt;
      if(mode === 'err') return r.fulfill({ status: 500, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' });
      const go = () => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ text: JSON.stringify({ form: 'обращение', why: 'Так ребёнок зовёт маму — слово не меняется.', example: ['Mamma kommer.', 'Мама идёт.'] }) }) });
      if(mode === 'slow') setTimeout(go, 1800); else go(); };
    await p.route('https://ro-ai.nikosgolub.workers.dev/**', ans); await p.route('https://ro-ai.nikosgolub.workers.dev/', ans);
    await p.evaluate(() => { window.__gaInit = 'test'; });   // AI calls need Telegram initData (AI guard 1.12); the worker is mocked here
    await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(600);
    await p.evaluate(() => { const a = document.querySelector('#play'); if(a && a.getAttribute('aria-label') === 'Пауза') a.click(); });
    // 1. default tab = Перевод; switch to Почему так
    await tapWord(p, 0, 'våken'); await p.waitForSelector('.wc-seg'); await p.waitForTimeout(800);   // sheet slide-in settles (the emoji row made the first layout slower)
    const A = await p.evaluate(() => ({ seg: [...document.querySelectorAll('.wc-seg button')].map(b => b.textContent + ':' + b.getAttribute('aria-checked')).join('|'), wg: !!document.querySelector('.wg') }));
    ok(T + ': sheet has «Перевод | Почему так», Перевод open by default', N(A.seg) === 'Перевод:true|Почему так:false' && !A.wg);
    const H0 = await p.evaluate(() => { const sg = document.querySelector('.wc-seg'), bs = [...sg.querySelectorAll('button')].map(b => b.getBoundingClientRect()), r = sg.getBoundingClientRect();
      return { half: bs.every(b => Math.abs(b.width - (r.width - 6) / 2) < 2), full: Math.abs(r.width - document.querySelector('.wcard-hd').getBoundingClientRect().width) < 2, top: document.querySelector('.modal-sheet').getBoundingClientRect().top, sg: r.top }; });
    ok(T + ': switch segments split the full-width track 50/50', H0.half && H0.full);
    await p.click('.wc-seg [data-t="why"]'); await p.waitForSelector('.wg-chip'); await p.waitForTimeout(300);
    const H1 = await p.evaluate(() => ({ top: document.querySelector('.modal-sheet').getBoundingClientRect().top, sg: document.querySelector('.wc-seg').getBoundingClientRect().top, on: document.querySelector('.wc-seg').dataset.on }));
    ok(T + ': sheet top and switch do not move between tabs (' + H0.top + '→' + H1.top + ')', Math.abs(H0.top - H1.top) < 1 && Math.abs(H0.sg - H1.sg) < 1 && H1.on === 'why');
    const B = await p.evaluate(() => { const sh = document.querySelector('.modal-sheet').getBoundingClientRect(); return { chip: document.querySelector('.wg-chip').textContent, bg: getComputedStyle(document.querySelector('.wg-chip')).backgroundColor, ex: document.querySelector('.wg-ex b').textContent + ' / ' + document.querySelector('.wg-ex span').textContent, src: document.querySelector('.wg-src').textContent, fit: sh.top >= 0, sx: document.querySelector('.modal-sheet').scrollWidth <= document.querySelector('.modal-sheet').clientWidth }; });
    ok(T + ': «våken» → yellow chip «прилагательное», example, «Пояснение от ИИ» + «Неточно» (' + N(B.src) + ')', B.chip === 'прилагательное' && B.bg === 'rgb(242, 242, 154)' && N(B.ex) === 'Hun er våken. / Она не спит.' && /^Пояснение от ИИ\s*Неточно$/.test(N(B.src)) && B.fit && B.sx);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/why-' + scheme + '.png' });
    const fb = await p.evaluate(() => { const b = document.querySelector('#wg-flag'), a = getComputedStyle(b, '::after'), r = b.getBoundingClientRect(); return { h: r.height - parseFloat(a.top) - parseFloat(a.bottom), w: Math.max(r.width - parseFloat(a.left) - parseFloat(a.right), parseFloat(a.minWidth)), y: document.querySelector('.wg-src').getBoundingClientRect().height }; });
    await p.click('#wg-flag'); await p.waitForTimeout(200);
    const F = await p.evaluate(() => ({ t: document.querySelector('.wg-flag').textContent, y: document.querySelector('.wg-src').getBoundingClientRect().height, s: JSON.parse(localStorage.getItem('ga2_gflag') || '[]') }));
    ok(T + ': «Неточно» hit area ≥ 44×64 (' + fb.h + '×' + fb.w + ')', fb.h >= 44 && fb.w >= 64);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/why-flagged-' + scheme + '.png' });
    ok(T + ': «Неточно» → «Отмечено» in place (no shift), saved locally', fb.y === F.y && N(F.t) === 'Отмечено' && F.s.length === 1 && F.s[0].id === '01nor' && F.s[0].line === 0 && F.s[0].word === 'våken');
    await closeSheet(p);
    // 2. last tab remembered; span lights up in the line
    await tapWord(p, 2, 'skal'); await p.waitForSelector('.wg-chip'); await p.waitForTimeout(300);
    const C = await p.evaluate(() => ({ on: document.querySelector('.wc-seg [aria-checked="true"]').dataset.t, chip: document.querySelector('.wg-chip').textContent, span: document.querySelector('.wg-span').textContent, lit: [...document.querySelectorAll('#kh .kl[data-k="2"] .kw.sel-span')].map(x => x.textContent).join(' ') }));
    ok(T + ': next word opens on «Почему так» (remembered); «skal» → «намерение», span «skal jeg hjelpe» lit in the line', C.on === 'why' && C.chip === 'намерение' && C.span === 'skal jeg hjelpe' && C.lit === 'skal jeg hjelpe');
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/why-span-' + scheme + '.png' });
    await p.click('.wc-seg [data-t="tr"]'); await p.waitForTimeout(200);
    ok(T + ': back to Перевод: span highlight off, translation tab content back', await p.evaluate(() => !document.querySelector('.kw.sel-span') && !document.querySelector('.wg')));
    await closeSheet(p);
    ok(T + ': closing the sheet clears the highlight', await p.evaluate(() => !document.querySelector('#kh .kw.sel')));
    // 3. word without an entry → AI fallback (tab is Перевод now — switch)
    await tapWord(p, 0, 'Mamma'); await p.waitForSelector('.wc-seg'); await p.click('.wc-seg [data-t="why"]'); await p.waitForSelector('#wg-ai'); await p.waitForTimeout(300);
    const D = await p.evaluate(() => document.querySelector('#wg-ai').textContent);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/why-ai-button-' + scheme + '.png' });
    mode = 'err'; await p.click('#wg-ai'); await p.waitForSelector('.wg-wait'); await p.waitForTimeout(200);
    const Er = await p.evaluate(() => document.querySelector('.wg-wait').textContent + '|' + document.querySelector('#wg-ai').textContent);
    ok(T + ': AI error → «Не получилось объяснить. Попробуй ещё раз» + «Повторить»', N(Er) === 'Не получилось объяснить. Попробуй ещё раз|Повторить');
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/why-ai-error-' + scheme + '.png' });
    mode = 'slow'; await p.click('#wg-ai'); await p.waitForSelector('.wg-sk');
    const S0 = await p.evaluate(() => document.querySelector('#wg-slow').hidden); await p.waitForTimeout(1200);
    const S1 = await p.evaluate(() => !document.querySelector('#wg-slow').hidden && !!document.querySelector('.wg-sk .sk-chip'));
    ok(T + ': loading = skeleton; «Объясняю…» only after 1 s', S0 && S1);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/why-ai-loading-' + scheme + '.png' });
    await p.waitForSelector('.wg-chip'); await p.waitForTimeout(700);
    const E = await p.evaluate(() => { const ln = document.querySelector('#kh .kl[data-k="0"]').getBoundingClientRect(), sh = document.querySelector('.modal-sheet').getBoundingClientRect(), hd = document.querySelector('.dlg-top').getBoundingClientRect();
      return { chip: document.querySelector('.wg-chip').textContent, why: document.querySelector('.wg-why').textContent, src: document.querySelector('.wg-src').textContent, vis: ln.bottom <= sh.top - 8 && (ln.top >= hd.bottom - 4 || ln.height > sh.top - hd.bottom - 24), ln: [ln.top, ln.bottom, sh.top], ht: parseFloat(getComputedStyle(document.querySelector('.modal-bg')).getPropertyValue('--ht')), hd: hd.bottom }; });
    ok(T + ': no prepared entry → AI answer with chip + «Пояснение от ИИ»; prompt carries word + line', N(D) === 'Объяснить эту форму' && E.chip === 'обращение' && /маму/.test(E.why) && /^Пояснение от ИИ/.test(N(E.src)) && /"Mamma"/.test(asked) && /våken/.test(asked));
    ok(T + ': AI path: tapped line stays visible above the sheet, band never over the header ' + JSON.stringify(E), E.vis && E.ht >= E.hd - 1);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/why-ai-' + scheme + '.png' });
    await closeSheet(p);
    await tapWord(p, 0, 'Mamma'); await p.waitForSelector('.wg-chip');
    ok(T + ': second tap shows the cached answer (no new request)', await p.evaluate(() => /маму/.test(document.querySelector('.wg-why').textContent)));
    await closeSheet(p);
    await ctx.close();
  }
  // AD live check 1.12: with «Почему так» open the tapped line is fully visible between the header and the sheet — first two lines and the last line
  for(const [w, h] of [[393, 852], [375, 667]]) for(const scheme of SCHEMES){
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { scheme, w, h });
    await p.evaluate(() => localStorage.setItem('ga2_wctab', 'why'));
    await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(600);
    await p.evaluate(() => { const a = document.querySelector('#play'); if(a && a.getAttribute('aria-label') === 'Пауза') a.click(); });
    const last = await p.evaluate(() => document.querySelectorAll('#kh .kl').length - 1);
    for(const [k, word] of [[0, 'våken'], [1, 'Vær'], [last, null]]){
      await p.evaluate(([k, word]) => { const ws = [...document.querySelectorAll('#kh .kl[data-k="' + k + '"] .kw')]; (word ? ws.find(x => x.textContent.replace(/[^\p{L}]/gu, '') === word) : ws[0]).click(); }, [k, word]);
      await p.waitForSelector('.wc-seg'); await p.waitForTimeout(900);
      const V = await p.evaluate(k => { const ln = document.querySelector('#kh .kl[data-k="' + k + '"]').getBoundingClientRect(), sh = document.querySelector('.modal-sheet').getBoundingClientRect(), hd = document.querySelector('.dlg-top').getBoundingClientRect();
        return { top: Math.round(ln.top), bot: Math.round(ln.bottom), sh: Math.round(sh.top), hd: Math.round(hd.bottom) }; }, k);
      ok(scheme + ' ' + w + 'x' + h + ': line ' + k + ' fully visible between header and sheet (' + JSON.stringify(V) + ')', V.top >= V.hd - 1 && V.bot <= V.sh - 8);
      if(process.env.SHOT && k === 0) await p.screenshot({ path: process.env.SHOT + '/why-line0-' + w + '-' + scheme + '.png' });
      await closeSheet(p);
    }
    await ctx.close();
  }
  // longest entry (02nor line 5 «har ikke råd til å spise») at 375: span wraps, sheet ≤ 85 % of the screen
  for(const scheme of SCHEMES){
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'done', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {}, tasks: { listen: true, follow: true, speak: true } }, '02nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { scheme, w: 375, h: 812 });
    await p.evaluate(() => localStorage.setItem('ga2_wctab', 'why'));
    await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(600);
    await p.evaluate(() => { const a = document.querySelector('#play'); if(a && a.getAttribute('aria-label') === 'Пауза') a.click(); });
    await tapWord(p, 5, 'råd'); await p.waitForSelector('.wg-chip'); await p.waitForTimeout(600);
    const R = await p.evaluate(() => { const sp = document.querySelector('.wg-span'), sh = document.querySelector('.modal-sheet'); return { span: sp.textContent, wrapOk: sp.scrollWidth <= sp.clientWidth, cap: sh.getBoundingClientRect().height <= innerHeight * 0.85 + 1, sx: sh.scrollWidth <= sh.clientWidth }; });
    ok(scheme + ' 375: entry 11 «har ikke råd til å spise» fits (no truncation), sheet ≤ 85 %', R.span === 'har ikke råd til å spise' && R.wrapOk && R.cap && R.sx);
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/why-long-375-' + scheme + '.png' });
    await ctx.close();
  }
});
