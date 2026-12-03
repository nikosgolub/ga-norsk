// Core UI checks: footer C, header/timer, stats switch, cards folders + compact buttons, Listen reminder, Follow end band, speaker chips.
const { run, dk, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
run('ui', async ({ ok, page }) => {
  const st = Object.assign(base(), { days: { [dk()]: { l: 900, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 900, f: 0, s: 0 }, heard: [], rec: {} }, '02nor': { stage: 'follow', sec: { l: 100, f: 0, s: 0 }, heard: [], rec: {} } },
    blocks: { day: dk(), done: 1, cur: 900, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0 } });
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w, [ctx, p] = await page(st, { w, h, scheme });
    await p.waitForSelector('#go'); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const tabs = [...document.querySelectorAll('.tab')].map(t => { const r = t.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), t.hasAttribute('aria-current'), getComputedStyle(t).backgroundColor]; }); return { tabs, l: Math.round(document.querySelector('.tab').getBoundingClientRect().left) }; });
    ok(T + ': footer C — 4 tabs, active blue capsule 44 high, inactive ≥52×44 (C5: label under the icon), margin 16', f.tabs.length === 4 && f.tabs.filter(t => t[2]).length === 1 && f.tabs.find(t => t[2])[3] === 'rgb(125, 122, 255)' && f.tabs.filter(t => !t[2]).every(t => t[0] >= 52 && t[1] === 44) && f.l === 16);
    const hb = await p.evaluate(() => { const bk = document.querySelector('#bstrip .bstrip'); return { bar: !!bk && bk.getBoundingClientRect().height === 8, lab: document.querySelectorAll('.bs-lab span').length === 2, pie: (() => { const r = document.querySelector('.day .rg'), n = document.querySelector('.dtx'); return !!r && r.getBoundingClientRect().width === 72 && r.querySelector('.arc').getAttribute('stroke-width') === '9' && n.getBoundingClientRect().left - r.getBoundingClientRect().right >= 15.5 && !r.querySelector('line'); })() }; });
    ok(T + ': Home: one 3 h bar (14 high) with labels, day ring 72/9 without tick, 16 px gap to the number (SCALE.md)', hb.bar && hb.lab && hb.pie);
    ok(T + ': Home «Продолжить» compact, left in the card', await p.evaluate(() => { const r = document.querySelector('#go').getBoundingClientRect(); return r.height === 44 && r.width < innerWidth * 0.6 && r.left > 40; }));
    await toTask(p, 'listen'); await p.waitForSelector('.dlg'); await p.waitForTimeout(700);
    const l = await p.evaluate(() => { const tr = document.querySelector('#tring'), pl = getComputedStyle(document.querySelector('#play')); return { t: /^\d+:\d\d$/.test(tr.textContent.replace(/\u00a0/g, " ")), box: getComputedStyle(tr).backgroundColor, bg: pl.backgroundColor, fg: pl.color, rem: /Слушай, пока губы/.test(document.querySelector('.hint1') ? document.querySelector('.hint1').textContent.replace(/\u00a0/g, " ") : ''), nudge: !!document.querySelector('.nudge,#toFollow,.go-text') }; });
    ok(T + ': Listen: m:ss timer without container, blue Play with dark glyph, first-visit hint, no nudge/3 h button', l.t && l.box === 'rgba(0, 0, 0, 0)' && l.bg === 'rgb(125, 122, 255)' && l.fg === 'rgb(20, 20, 20)' && l.rem && !l.nudge);
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('[data-task=follow]'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(400);
    await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Пауза') a.click(); }); await p.waitForTimeout(800);
    await p.evaluate(() => { const s = document.querySelector('#sc'); s.dispatchEvent(new Event('touchstart')); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(500);
    const e = await p.evaluate(() => { const m = document.querySelector('.mastered').getBoundingClientRect(), sh = document.querySelector('.sheet').getBoundingClientRect(), d = document.querySelector('#dock').getBoundingClientRect(), kl = [...document.querySelectorAll('#kh .kl')].pop().getBoundingClientRect(), whos = [...document.querySelectorAll('.kl-who')].map(x => getComputedStyle(x).backgroundColor); return { full: Math.round(m.width) === Math.round(sh.width), gap: Math.round(d.top - kl.bottom), grip: !!document.querySelector('.grip'), plate: !!document.querySelector('#mnext, #chips'), ear: document.querySelectorAll('.kl-ear').length, whos }; });
    ok(T + ': Follow end: full-width band, last line ≥24 above the player, no grabber, no «Диалог освоен» plate (moved to the hub), no heard circles', e.full && e.gap >= 24 && !e.grip && !e.plate && !e.ear);
    ok(T + ': speaker chips colored (pink, yellow)', e.whos[0] === 'rgb(242, 162, 240)' && e.whos[1] === 'rgb(242, 242, 154)');
    await p.click('#bk'); await p.waitForSelector('.hub'); await p.click('#bk'); await p.waitForSelector('#go');
    await p.click('.tab[data-tab=stats]'); await p.waitForSelector('.sseg'); await p.waitForTimeout(300);
    ok(T + ': stats period switch = full-width 48 pill with background, 4 equal parts', await p.evaluate(() => { const e = document.querySelector('.sseg'), bs = [...e.querySelectorAll('button')].map(b => b.getBoundingClientRect().width); return e.getBoundingClientRect().height === 48 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && bs.every(x => Math.abs(x - bs[0]) < 2); }));
    await p.click('.tab[data-tab=cards]'); await p.waitForSelector('.fold'); await p.waitForTimeout(500);
    const c = await p.evaluate(() => ({ on: document.querySelectorAll('.fold:not(.soon)').length, soon: document.querySelectorAll('.fold.soon').length, rev: (() => { const r = document.querySelector('#rev').getBoundingClientRect(); return [r.height, Math.abs(r.left - (innerWidth - r.right)) <= 2, r.width < innerWidth * 0.6]; })() }));
    ok(T + ': Cards: started folders active, others inactive, «Повторить» compact centered', c.on === 2 && c.soon >= 20 && c.rev[0] === 44 && c.rev[1] && c.rev[2]);
    await p.click('.fold'); await p.waitForSelector('.cseg'); await p.click('#rev'); await p.waitForSelector('#show'); await p.click('#show'); await p.waitForSelector('#yes');
    ok(T + ': review «Не помню» + «Помню» side by side, compact', await p.evaluate(() => { const a = document.querySelector('#no').getBoundingClientRect(), b = document.querySelector('#yes').getBoundingClientRect(); return a.height === 44 && a.right < b.left && Math.abs(a.left - (innerWidth - b.right)) <= 2; }));
    await ctx.close();
  }
});
