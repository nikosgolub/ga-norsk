// SHEET-HEADER SPEC 2.12: no speed anywhere (owner rule: always the speaker's speed; saved 0.75 → 1); translate = 48 round button in the
// dock's left slot (blue when on, toggles translations without re-render); sheet header = cover 48 r12 + Norwegian title (ellipsis) + «Диалог N»
// + full-width hairline; no «Перевод» pill or «…» in the sheet. Follow and Speak, light/dark, 393/375.
const { run, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
run('header', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of SIZES) for(const task of ['follow', 'speak']){
    const T = scheme + ' ' + w + ' ' + task;
    const [ctx, p] = await page(Object.assign(base(), { rate: 0.75, path: { '01nor': { stage: 'speak', sec: { l: 900, f: 300, s: 0 }, heard: [], rec: {} } } }), { w, h, scheme });
    await p.waitForSelector('#go'); await toTask(p, task); await p.waitForSelector('#kh .kl', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(700);
    const r = await p.evaluate(async () => {
      const dock = document.querySelector('#dock'), kids = [...dock.children].map(c => c.id || c.className), tr = document.querySelector('#tr'), tb = tr.getBoundingClientRect();
      const hd = document.querySelector('.sh-hd'), cv = document.querySelector('.sh-cv').getBoundingClientRect(), nb = document.querySelector('.sh-nb'), sh = document.querySelector('.sheet').getBoundingClientRect(), hr = hd.getBoundingClientRect();
      const src = document.querySelector('script[type=module]').src, P = await import(src.replace(/js\/[^?]+/, 'js/core/player.js')), cur = P.current && P.current();
      return { kids, rate: !!document.querySelector('#rate,.pill-rate'), pill: !!document.querySelector('.tr-pill,#more,.sh-act'), first: kids[0] === 'tr', tr: [Math.round(tb.width), Math.round(tb.height), getComputedStyle(tr).borderRadius],
        cv: [Math.round(cv.width), Math.round(cv.height), getComputedStyle(document.querySelector('.sh-cv')).borderRadius], nbFs: getComputedStyle(nb).fontSize, ell: getComputedStyle(nb).textOverflow,
        cap: document.querySelector('.sh-tx small').textContent.replace(/\s+/g, ' '), line: getComputedStyle(hd).borderBottomWidth, full: Math.abs(hr.left - sh.left) < 1 && Math.abs(hr.right - sh.right) < 1,
        playRate: cur && cur.audio ? cur.audio.playbackRate : 1, saved: JSON.parse(localStorage.getItem('ga2_state')).rate, sx: document.documentElement.scrollWidth <= innerWidth };
    });
    ok(T + ': no speed control; dock starts with the 48 round translate button (' + r.kids.join(' ') + ')', !r.rate && r.first && r.tr[0] === 48 && r.tr[1] === 48 && r.tr[2] === '50%');
    ok(T + ': saved slow speed migrated → 1, audio at 1', r.saved === 1 && r.playRate === 1);
    ok(T + ': header = cover 48 r12 + title 15px ellipsis + «Диалог 1», full-width hairline, no pill/«…»', r.cv.join() === '48,48,12px' && r.nbFs === '15px' && r.ell === 'ellipsis' && r.cap === 'Диалог 1' && r.line === '1px' && r.full && !r.pill && r.sx);
    const n0 = await p.evaluate(() => document.querySelectorAll('#kh .kl').length);
    await p.click('#tr'); await p.waitForTimeout(600);
    const on = await p.evaluate(() => ({ kh: document.querySelector('#kh').classList.contains('tr-on'), bg: getComputedStyle(document.querySelector('#tr')).backgroundColor, ap: document.querySelector('#tr').getAttribute('aria-pressed'), n: document.querySelectorAll('#kh .kl').length }));
    ok(T + ': translate on → lines show translations, button blue, pressed, no re-render', on.kh && on.bg === 'rgb(125, 122, 255)' && on.ap === 'true' && on.n === n0);
    await p.click('#tr'); await p.waitForTimeout(250);
    ok(T + ': translate off again', !(await p.evaluate(() => document.querySelector('#kh').classList.contains('tr-on'))));
    await ctx.close();
  }
  // AD 2.12: Listen has no text → no translate button, track takes the space; the dock fade starts 24 px above the dock top (lines fade, not cut)
  for(const scheme of SCHEMES) for(const [w, h] of SIZES) for(const task of ['listen', 'follow', 'speak']){
    const T = scheme + ' ' + w + ' ' + task;
    const [ctx, p] = await page(Object.assign(base(), { path: { '01nor': { stage: 'speak', sec: { l: 900, f: 300, s: 0 }, heard: [], rec: {} } } }), { w, h, scheme });
    await p.waitForSelector('#go'); await toTask(p, task); await p.waitForSelector('#dock #play', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const d = document.querySelector('#dock').getBoundingClientRect(), a = getComputedStyle(document.querySelector('.dlg'), '::after');
      return { tr: !!document.querySelector('#tr'), fade: Math.round(d.top - (innerHeight - parseFloat(a.height))), first: document.querySelector('#dock').children[0].id || document.querySelector('#dock').children[0].className }; });
    if(task === 'listen') ok(T + ': no translate button, dock = track + Play (' + r.first + ')', !r.tr && r.first !== 'tr');
    ok(T + ': fade starts 24 px above the dock top (' + r.fade + ')', Math.abs(r.fade - 24) <= 1);
    await ctx.close();
  }
});
