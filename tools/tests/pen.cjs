// HOW-TO SPEC §4 (owner 2.12): a word with an own emoji sits in one .pen span (word + emoji glued, nowrap) with a hand-drawn underline;
// stroke shape stable per lemma, colour per theme, same in every karaoke state, replaced by the blue underline when the word is selected.
const { run, base, SCHEMES, toTask } = require('./lib.cjs');
const EM = { mamma: '👩', 'være': '🧍', 'våken': '☀️', hysj: '🤫', 'vær': '🌦️', stille: '🤐', sove: '😴', komme: '🚶', se: '👀', hjelpe: '✊', deg: '👉', vann: '💧', vaske: '🧼', selv: '🙋' };
const st = () => Object.assign(base(), { emoji: EM, path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } });

run('pen', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const T = scheme + ' 375';
    const [ctx, p] = await page(st(), { scheme, w: 375, h: 667 });
    await p.waitForSelector('#go'); await toTask(p); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { const a = document.querySelector('#play'); if(a && /Пауза|Pause/.test(a.getAttribute('aria-label') || '')) a.click(); });
    const R = await p.evaluate(dark => {
      const pens = [...document.querySelectorAll('#kh .pen')], col = dark ? 'F2A2F0' : 'C455C0', bad = [];
      pens.forEach(s => {
        const frags = s.getClientRects().length;   // one rect per line box the inline span occupies
        const cs = getComputedStyle(s), em = s.querySelector('.kem');
        if(frags !== 1) bad.push('wraps:' + s.textContent);
        if(!cs.backgroundImage.includes('%23' + col)) bad.push('colour:' + s.textContent);
        if(!em || s.lastElementChild !== em || /\s$/.test(s.firstChild.textContent)) bad.push('glue:' + s.textContent);
        if(/[.,!?:;…»]/.test(s.textContent)) bad.push('punct inside:' + s.textContent);
        if(s.getBoundingClientRect().height < 10) bad.push('hidden:' + s.textContent);
      });
      // same lemma → same stroke; neighbours on one line not all equal
      const by = {}; pens.forEach(s => { const k = s.closest('.kw').dataset.t.toLowerCase().replace(/[^\p{L}]/gu, ''); (by[k] || (by[k] = new Set())).add(s.classList[1]); });
      const stable = Object.values(by).every(v => v.size === 1), shapes = new Set(pens.map(s => s.classList[1])).size;
      return { n: pens.length, bad, stable, shapes };
    }, scheme === 'dark');
    ok(T + ': ' + R.n + ' pen spans, never wrap, word+emoji glued, punctuation outside, theme colour (' + R.bad.slice(0, 3).join(' | ') + ')', R.n >= 8 && R.bad.length === 0);
    ok(T + ': stroke stable per word, all 3 shapes in use', R.stable && R.shapes === 3);
    // karaoke: same stroke on the current line and on others
    const K = await p.evaluate(() => { const on = document.querySelector('#kh .kl.on .pen'), off = document.querySelector('#kh .kl:not(.on) .pen');
      return !!on && !!off && getComputedStyle(on).backgroundImage !== 'none' && getComputedStyle(off).backgroundImage !== 'none'; });
    ok(T + ': stroke on the current line and on the others', K);
    // selected word → blue underline only
    await p.evaluate(() => document.querySelector('#kh .pen').closest('.kw').click()); await p.waitForTimeout(500);
    const S = await p.evaluate(() => { const w = document.querySelector('#kh .kw.sel'); return !!w && !!w.querySelector('.pen') && getComputedStyle(w.querySelector('.pen')).backgroundImage === 'none' && getComputedStyle(w).textDecorationLine.includes('underline'); });
    ok(T + ': selected word shows only the blue underline', S);
    // word sheet / cards: no pen
    ok(T + ': no stroke inside the word sheet', await p.evaluate(() => !document.querySelector('.modal-sheet .pen')));
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/pen-' + scheme + '.png' });
    await ctx.close();
  }
});
