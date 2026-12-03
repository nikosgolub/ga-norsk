// Font-dialogs SPEC stage E (AD 3.12): hub Speak hint copy; Speak session button = Play/Pause glyphs (no mic); one timer (no dock count-up);
// hints and translations ≥ 4.5:1; header countdown aria «До перерыва: m:ss» (a visible caption truncated titles); missed words named, «и ещё N» after 3.
const { run, base, SCHEMES } = require('./lib.cjs');
const lum = c => { const v = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(x => { x = +x / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
run('dlge', async ({ ok, page }) => {
  const st = Object.assign(base(), { path: { '01nor': { stage: 'follow', last: 'follow', sec: { l: 1800, f: 100, s: 0 }, heard: [], rec: {} } } });
  for(const scheme of SCHEMES){
    const [ctx, p] = await page(st, { w: 375, h: 667, scheme }); await p.waitForSelector('#go');
    await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.waitForTimeout(400);
    const hint = await p.evaluate(() => (document.querySelector('[data-task="speak"]') || {}).textContent || '');
    ok(scheme + ': hub Speak hint «Говори сам, вслух. Диктор — по нажатию на строку.» (' + hint.replace(/\s/g, ' ') + ')', hint.replace(/\s/g, ' ').includes('Говори сам, вслух. Диктор — по нажатию на строку.'));
    await p.click('[data-task="follow"]'); await p.waitForSelector('#play'); await p.waitForTimeout(600);
    const fol = await p.evaluate(() => { const a = window.__gaAudio(); if(a && !a.paused) a.pause(); return new Promise(r => setTimeout(() => r({ play: document.querySelector('#play').innerHTML }), 300)); });
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(900);
    const s = await p.evaluate(() => { const bg = el => { for(let n = el; n; n = n.parentElement){ const c = getComputedStyle(n).backgroundColor; if(!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return getComputedStyle(document.body).backgroundColor; };
      const pair = sel => { const e = document.querySelector(sel); return e ? [getComputedStyle(e).color, bg(e)] : null; };
      const t = document.querySelector('#tring'), cap = t.querySelector('small');
      return { pause: document.querySelector('#play').innerHTML, lab: document.querySelector('#play').getAttribute('aria-label'), dock: document.querySelector('#spst').textContent, hint: pair('.sp-hint'),
        cap: cap ? cap.textContent.replace(/\s/g, ' ') : '', capFs: cap ? getComputedStyle(cap).fontSize + '/' + getComputedStyle(cap).lineHeight : '', aria: t.getAttribute('aria-label').replace(/\s/g, ' '), slotR: t.getBoundingClientRect().right, vw: innerWidth }; });
    await p.click('#play'); await p.waitForTimeout(300);
    const playSvg = await p.evaluate(() => document.querySelector('#play').innerHTML);
    ok(scheme + ': Speak button is Play/Pause like Follow (pause on, play when paused), no mic glyph', s.lab === 'Пауза' && playSvg === fol.play && s.pause !== playSvg);
    ok(scheme + ': one timer — the dock names the state, no m:ss count (' + s.dock.replace(/\s/g, ' ') + ')', !/\d:\d\d/.test(s.dock));
    const r = ratio(...s.hint);
    ok(scheme + ': Speak hint contrast ≥ 4.5 (' + r.toFixed(2) + ')', r >= 4.5);
    ok(scheme + ': header countdown named for screen readers «До перерыва: m:ss» (' + s.aria + ')', /^До перерыва: \d+:\d\d$/.test(s.aria));
    if(scheme === 'light'){
      await p.click('[data-task]').catch(() => {});
      const tx = await p.evaluate(async () => { const v = (document.querySelector('script[type=module]').src.match(/\?v=\w+/) || [''])[0]; const m = await import('/js/features/pron.js' + v);
        return [m.resultText(['hus', 'gammel']), m.resultText(['a', 'b', 'c', 'd', 'e']), m.resultText([])].map(x => x.replace(/\s/g, ' ')); });
      ok('result line names missed words, «и ещё N» after 3 (' + tx.join(' | ') + ')', tx[0] === 'Не расслышал: hus, gammel' && tx[1] === 'Не расслышал: a, b, c и ещё 2' && tx[2] === 'Всё слышно');
      await p.click('#tr').catch(() => {}); await p.waitForTimeout(300);
      const tr = await p.evaluate(() => { const e = document.querySelector('#kh .kl-tr'); return e ? [getComputedStyle(e).color, getComputedStyle(document.querySelector('.sheet') || document.body).backgroundColor] : null; });
      if(tr) ok('translation line contrast ≥ 4.5 (' + ratio(...tr).toFixed(2) + ')', ratio(...tr) >= 4.5);
    }
    await ctx.close();
  }
});
