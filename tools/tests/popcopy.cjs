// AD SCALE review 2.12: no popup paragraph (and no «Что нового» row) ends on a one-word last line — at 375 and 393, RU and EN.
// Fix by rewriting the copy, never with nbsp patches. Popups come from the ga.cjs frames (same states the AD reviews).
const path = require('path');
const { run, base, SIZES } = require('./lib.cjs');
const cfg = require(path.resolve(process.env.HOME, 'AI Agents/Architect/tools/shots/ga.cjs'));
const FRAMES = ['pop-break', 'pop-break-end', 'pop-long', 'pop-goal', 'whatsnew'];
const orphans = p => p.evaluate(() => [...document.querySelectorAll('.pop-card .pop-p, .pop-card .pop-note, .pop-card .wn-r small')].filter(el => {
  const lines = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for(let tn; (tn = walk.nextNode());) for(const m of tn.textContent.matchAll(/[^ \t\n]+/g)){   // nbsp-glued groups («без\u00a0экрана.») are one unit: they can't break apart
    const r = document.createRange(); r.setStart(tn, m.index); r.setEnd(tn, m.index + m[0].length);
    const rc = r.getClientRects()[0]; if(!rc) continue;
    const top = Math.round(rc.top); let l = lines.find(x => Math.abs(x.top - top) < 4); if(!l) lines.push(l = { top, n: 0, glue: false });
    if(!l.glue) l.n++; l.glue = m[0].replace(/[^\p{L}]/gu, '').length <= 3 && !/[.,!?:;…—]$/.test(m[0]);
  }
  // a last line holding a single unbreakable unit is an orphan
  // a short word (≤ 3 letters: «без», «the», «of») belongs to the next one, so «без экрана.» / «the screen.» alone count as one unit
  return lines.length > 1 && lines.sort((a, b) => a.top - b.top)[lines.length - 1].n < 2;
}).map(el => el.textContent));
run('popcopy', async ({ ok, page }) => {
  for(const lang of ['ru', 'en']) for(const [w, h] of SIZES) for(const f of FRAMES){
    const [ctx, p] = await page(Object.assign(cfg.state(), { lang }), { w, h });
    await cfg.ready(p); await cfg.screens[f](p); await p.waitForTimeout(500);
    const has = await p.$('.pop-card');
    const o = has ? await orphans(p) : ['(no popup)'];
    ok(`${f} ${lang} ${w}: no one-word last line (${o.join(' | ')})`, o.length === 0);
    await ctx.close();
  }
});
