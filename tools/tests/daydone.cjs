// DAY-DONE-SCREEN.md (owner 1.12, supersedes the Home/Play part of DAY-DONE.md A): after the 3 h goal Home shows the rest view
// (picture, «День закончен.», chip «3 ч · цель выполнена», no dialog card / Play / bar), every way into a dialog lands on the «rest» screen
// with «Повторить карточки», no mini-player; a new day (blocks of another date) brings the normal Home back.
const { run, dk, base, SCHEMES } = require('./lib.cjs');
const N = s => s.replace(/ /g, ' ');
run('daydone', async ({ ok, page }) => {
  for(const scheme of SCHEMES){
    const st = Object.assign(base(), { days: { [dk()]: { l: 11000, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 11000, f: 0, s: 0 }, heard: [], rec: {} } },
      blocks: { day: dk(), done: 6, cur: 0, breakUntil: 0, breakLong: true, pendingEnd: false, skips: 0 } });
    const [ctx, p] = await page(st, { scheme }); await p.waitForSelector('.rest'); await p.waitForTimeout(600);
    const h = await p.evaluate(() => { const i = document.querySelector('.rest .bscr-img'); return { img: i && i.complete && i.naturalWidth > 0, h: document.querySelector('.rest .bscr-h').innerText, chip: document.querySelector('.rest-chip').textContent,
      go: !!document.querySelector('#go'), bar: !!document.querySelector('#bstrip'), hdr: !document.querySelector('.hdr').hidden, ftr: !document.querySelector('.ftr').hidden, mini: !!document.querySelector('.mini'), sx: document.documentElement.scrollWidth <= innerWidth }; });
    ok(scheme + ': Home = rest view (picture, heading, chip), no Play / dialog card / bar / mini-player, header + footer stay', h.img && /День закончен\./.test(h.h) && /Приходи завтра/.test(N(h.h)) && N(h.chip) === '3 ч · цель выполнена' && !h.go && !h.bar && h.hdr && h.ftr && !h.mini && h.sx);
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/rest-home-' + scheme + '.png' });
    await p.click('.tab[data-tab="path"]'); await p.waitForSelector('.ti[data-i]'); await p.click('.ti[data-i]');
    await p.waitForSelector('.hub'); await p.click('[data-task="listen"]');   // the hub opens; its task screens are guarded (hub SPEC 1.12)
    await p.waitForSelector('.pop-card[data-k="rest"]'); await p.waitForTimeout(400);
    const r = await p.evaluate(() => ({ dlg: !!document.querySelector('.dlg'), hub: !!document.querySelector('.hub'), h: document.querySelector('.pop-h').innerText, p: document.querySelector('.pop-p').innerText, btn: document.querySelector('#pop-main').textContent, link: document.querySelector('#pop-link').textContent }));
    ok(scheme + ': hub task → rest popup over the hub «На сегодня всё. Отдыхай» (short copy) with «Хорошо» + link «Повторить карточки», no dialog', !r.dlg && r.hub && /На сегодня всё\. Отдыхай/.test(N(r.h)) && /Завтра продолжим\.$/.test(N(r.p)) && !/Прогуляйся/.test(r.p) && r.btn === 'Хорошо' && r.link === 'Повторить карточки');
    await p.click('#pop-x'); await p.waitForTimeout(400);
    ok(scheme + ': rest ✕ → closed, stays on the hub', !(await p.$('.pop')) && !!(await p.$('.hub')));
    await p.click('[data-task="listen"]'); await p.waitForSelector('.pop-card[data-k="rest"]');
    if(process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/rest-sheet-' + scheme + '.png' });
    await p.click('#pop-link'); await p.waitForTimeout(500);
    const c = await p.evaluate(() => ({ rest: !!document.querySelector('.pop'), tab: (document.querySelector('.tab[aria-current]') || {}).dataset }));
    ok(scheme + ': «Повторить карточки» opens cards review', !c.rest && c.tab && c.tab.tab === 'cards');
    const s = await p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')).blocks);
    ok(scheme + ': blocks not counted after the goal', s.done === 6 && s.cur === 0 && !s.pendingEnd);
    await ctx.close();
  }
  // new day: yesterday's finished blocks do not close today
  const y = Object.assign(base(), { blocks: { day: dk(-1), done: 6, cur: 0, breakUntil: 0, breakLong: true, pendingEnd: false, skips: 0 } });
  const [ctx, p] = await page(y); await p.waitForSelector('#go'); await p.waitForTimeout(300);
  ok('new day: normal Home with Play', !(await p.$('.rest')));
  await ctx.close();
});
