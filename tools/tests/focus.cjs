// Follow without blur (owner 2.12: focus mode removed). No filter on any line, no focus/«…» switch, big type 33px,
// non-current lines muted by colour only, the current line keeps its emphasis, the sheet is the surface colour.
const { run, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
run('focus', async ({ ok, page }) => {
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(Object.assign(base(), { focusLines: true, path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } }), { w, h, scheme });
    await p.waitForSelector('#go'); await toTask(p, 'follow'); await p.waitForSelector('#kh .kl.on', { state: 'attached', timeout: 15000 }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      const ls = [...document.querySelectorAll('#kh .kl')], on = document.querySelector('#kh .kl.on'), off = ls.find(l => l !== on && !l.classList.contains('past'));
      const ink = el => getComputedStyle(el.querySelector('.kl-no')).color;
      return { blur: ls.filter(l => getComputedStyle(l).filter !== 'none').length, focus: document.querySelector('#kh').classList.contains('focus') || !!document.querySelector('.fxm'),
        more: !!document.querySelector('#more'), big: ls.every(l => getComputedStyle(l.querySelector('.kl-no')).fontSize === '33px'),
        muted: off ? ink(off) !== ink(on) : true, sheet: getComputedStyle(document.querySelector('.sheet')).backgroundColor, surf: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() };
    });
    ok(T + ': no blur on any line (' + r.blur + '), no focus mode even with the old saved setting, no «…» switch', r.blur === 0 && !r.focus && !r.more);
    ok(T + ': every line 33px, non-current lines muted by colour, sheet = surface', r.big && r.muted && r.sheet === (r.surf === '#FFFFFF' ? 'rgb(255, 255, 255)' : 'rgb(31, 31, 36)'));
    await ctx.close();
  }
});
