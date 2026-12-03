// ICONS SPEC 2.12: one sprite (js/core/icons.js), 2 px line on screen at every size, round caps/joins, sizes 16/20/24/28 only.
const fs = require('fs'), path = require('path');
const { run, base, toTask } = require('./lib.cjs');
const ROOT = path.resolve(__dirname, '../../js');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const ALLOWED = new Set(['core/icons.js', 'core/logo.js', 'core/ring.js']);
const audit = () => () => {
  const out = { bad: [], sizes: new Set(), n: 0, other: [] };
  for(const s of document.querySelectorAll('svg')){
    if(s.id === 'ic-sprite' || s.closest('#ic-sprite')) continue;
    if(!s.classList.contains('ic')){ if(!(s.classList.contains('rg') || s.closest('.logo,.mini-ring,.ob,.ob-ill') || s.getAttribute('role') === 'img')) out.other.push(s.parentElement.className); continue; }
    out.n++;
    const cs = getComputedStyle(s), w = s.getAttribute('width'), use = s.querySelector('use'), id = use && use.getAttribute('href').slice(1);
    const sym = id && document.getElementById(id);
    if(cs.strokeWidth !== '2px' || cs.strokeLinecap !== 'round' || cs.strokeLinejoin !== 'round' || !['16', '20', '24', '28'].includes(w) || !sym || sym.tagName !== 'symbol') out.bad.push([id, w, cs.strokeWidth, cs.strokeLinecap, cs.strokeLinejoin, !!sym].join(' '));
    out.sizes.add(w);
  }
  out.sizes = [...out.sizes].sort(); return out;
};
run('icons', async ({ ok, page }) => {
  // static: no <svg markup outside the three allowed modules
  const offenders = walk(ROOT).filter(f => f.endsWith('.js') && !f.includes(path.sep + 'data' + path.sep) && !ALLOWED.has(path.relative(ROOT, f).split(path.sep).join('/')) && /<svg/.test(fs.readFileSync(f, 'utf8')));
  ok('no <svg outside icons.js / logo.js / ring.js (' + offenders.map(f => path.relative(ROOT, f)).join(', ') + ')', !offenders.length);
  const st = Object.assign(base(), { path: { '01nor': { stage: 'follow', sec: { l: 900, f: 100, s: 0 }, heard: [], rec: {} } } });
  const [ctx, p] = await page(st, { w: 393, h: 852 });
  await p.waitForSelector('#go');
  // sprite: unique ids, every shape non-scaling
  const sp = await p.evaluate(() => { const ids = [...document.querySelectorAll('#ic-sprite symbol')].map(s => s.id), shapes = [...document.querySelectorAll('#ic-sprite symbol > *')];
    return { n: ids.length, uniq: new Set(ids).size, ns: shapes.every(s => s.getAttribute('vector-effect') === 'non-scaling-stroke'), sprites: document.querySelectorAll('#ic-sprite').length }; });
  ok('one sprite, ' + sp.n + ' symbols, no duplicate ids, every shape non-scaling-stroke', sp.sprites === 1 && sp.n > 15 && sp.uniq === sp.n && sp.ns);
  const check = async (where, pg = p) => { const a = await pg.evaluate(audit()); ok(where + ': ' + a.n + ' icons, all 2 px round, sizes ' + a.sizes.join('/') + (a.bad.length ? ' BAD ' + a.bad.join('; ') : '') + (a.other.length ? ' stray svg in ' + a.other.join(',') : ''), a.n > 0 && !a.bad.length && !a.other.length); };
  await check('home');
  // on-screen line thickness: a 16 px check must draw a 2 px line, not 16/24 × 2
  const lw = await p.evaluate(() => { const s = document.createElement('div'); s.innerHTML = '<svg class="ic" width="16" height="16"><use href="#i-x"/></svg><svg class="ic" width="28" height="28"><use href="#i-x"/></svg>'; document.body.appendChild(s);
    const out = [...s.querySelectorAll('svg')].map(v => getComputedStyle(v).strokeWidth); s.remove(); return out; });
  ok('stroke 2px at 16 and 28 (' + lw.join(',') + ')', lw.every(v => v === '2px'));
  await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.waitForTimeout(300); await check('hub');
  await p.click('[data-task="follow"]'); await p.waitForSelector('#play'); await p.waitForTimeout(800); await check('follow');
  await ctx.close();
  const [c2, q] = await page(st, { w: 375, h: 667, scheme: 'dark' });
  await q.waitForSelector('.tab'); await q.click('[data-tab="cards"]'); await q.waitForTimeout(500); await check('cards (dark 375)', q);
  await q.click('[data-tab="path"]'); await q.waitForTimeout(500); await check('path (dark 375)', q);
  await c2.close();
});
