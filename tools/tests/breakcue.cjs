// Home critique A1/A2 (AD 3.12): the block end is heard (chime + «Перерыв» RU, chime only EN / goal), the cue never counts as listening;
// a long-break offer closed with ✕ comes back after 5 more minutes of listening (here: 3 s via longLater).
const { run, dk, base } = require('./lib.cjs');
run('breakcue', async ({ ok, page }) => {
  const mk = (bl, lang = 'ru') => Object.assign(base(), { lang, days: {}, path: { '01nor': { stage: 'listen', sec: { l: 0, f: 0, s: 0 }, heard: [], rec: {}, last: 'listen' } },
    blocks: Object.assign({ day: dk(), done: 0, cur: 0, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0, len: 6, breakShortMs: 60000, breakLongMs: 60000 }, bl) });
  const listen = async p => { await p.waitForSelector('#go'); await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.click('[data-task="listen"]'); };
  for(const lang of ['ru', 'en']){
    const [ctx, p] = await page(mk({}, lang)); await listen(p);
    await p.waitForSelector('.pop-card[data-k=break]', { timeout: 20000 }).catch(() => {});
    const r = await p.evaluate(() => ({ cue: window.__gaCue || null, s: JSON.parse(localStorage.getItem('ga2_state')) }));
    await p.waitForTimeout(2500);
    const sec = await p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')).days);
    ok(lang + ': block end → break popup + cue ' + JSON.stringify(r.cue), !!r.cue && r.cue[0] === 'audio/ui/chime.wav' && (lang === 'ru' ? r.cue[1] === 'audio/ui/break-ru.mp3' && r.cue.length === 2 : r.cue.length === 1));
    ok(lang + ': the cue is not counted as listening (' + JSON.stringify([r.s.days, sec]) + ')', JSON.stringify(r.s.days) === JSON.stringify(sec));
    await ctx.close();
  }
  { const [ctx, p] = await page(mk({ done: 2, breakUntil: Date.now() - 2000 })); await p.waitForSelector('.pop-card[data-k=break-end]', { timeout: 8000 }).catch(() => {});
    ok('app reopened after the break ended → «Перерыв закончился», no error', !!(await p.$('.pop-card[data-k=break-end]')));
    await ctx.close(); }
  { const [ctx, p] = await page(mk({ done: 3, cur: 0, longLater: 3, len: 1800 })); await listen(p);
    await p.waitForSelector('.pop-card[data-k=long]', { timeout: 20000 }).catch(() => {});
    const b = await p.evaluate(() => JSON.parse(localStorage.getItem('ga2_state')).blocks);
    ok('long offer closed with ✕ → offered again after the set listening time (' + JSON.stringify([b.done, b.longLater, b.pendingEnd]) + ')', !!(await p.$('.pop-card[data-k=long]')) && b.done === 3 && b.longLater == null);
    await ctx.close(); }
});
