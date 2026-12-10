// EASY-START §3 (AD 3.12): morning reminder. Worker logic (send minute, due window, skip counted/sent, 403 → drop) + app: offer popup once
// after the first counted day, write access declined → stays off silently, Stats switch + time, /done once a day, sync turns off a dropped sub.
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
const path = require('path');
const ds = off => { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const st = extra => Object.assign(base(), { days: { [ds(-1)]: { l: 900, f: 0, s: 0 } } }, extra);
run('remind', async ({ ok, page }) => {
  const W = await import(path.join(__dirname, '../../worker/remind/index.js'));
  ok('07:30 at UTC+1 → 06:30 UTC; 00:10 at UTC+2 wraps to 22:10', W.utcMinute('07:30', 60) === 390 && W.utcMinute('00:10', 120) === 1330);
  ok('due window (m-0 … m+14], wraps at midnight', W.due(450, 450) && W.due(450, 464) && !W.due(450, 465) && !W.due(450, 449) && W.due(1435, 5));
  { const now = Date.UTC(2026, 11, 3, 6, 30), kv = new Map(), sent = [];
    const md = o => Object.assign({ m: 390, tz: 60, s: '', d: '' }, o);
    kv.set('r:1', md()); kv.set('r:2', md({ d: '2026-12-03' })); kv.set('r:3', md({ s: '2026-12-03' })); kv.set('r:4', md()); kv.set('r:5', md({ m: 400 }));
    const env = { BOT_TOKEN: 'x', SUBS: { list: async () => ({ keys: [...kv].map(([name, metadata]) => ({ name, metadata })), list_complete: true }), put: async (k, v, o) => kv.set(k, o.metadata), delete: async k => kv.delete(k) } };
    const f0 = globalThis.fetch; globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body); sent.push(b); return { status: b.chat_id === '4' ? 403 : 200 }; };
    const n = await W.tick(env, now); globalThis.fetch = f0;
    ok('cron: due user gets the message + «Открыть» web_app button; counted / already sent / not due skipped; 403 → removed (' + sent.map(x => x.chat_id) + ')',
      n === 1 && sent.map(x => x.chat_id).join() === '1,4' && /^Доброе утро! Первый час — матрице, соцсети подождут\. Gå!$/.test(sent[0].text) && sent[0].reply_markup.inline_keyboard[0][0].web_app.url === 'https://nikosgolub.github.io/ga-norsk/' && kv.get('r:1').s === '2026-12-03' && !kv.has('r:4'));
  }
  ok('wording by local time + language: 07:30 morning, 13:00 / 20:00 day text, EN', /^Доброе утро/.test(W.textFor({ m: 390, tz: 60 })) && W.textFor({ m: 720, tz: 60 }) === 'Пора на матрицу: сегодня ещё не набралось трёх часов. Gå!' && W.textFor({ m: 1140, tz: 60 }) === W.textFor({ m: 720, tz: 60 }) && W.textFor({ m: 660, tz: 60, l: 'en' }) === "Time for the matrix: today's three hours aren't done yet. Gå!" && /^Доброе утро/.test(W.textFor({ m: 1380, tz: 120 })));
  const calls = [];
  let write = true, stateOn = true;
  const init = s => { if(!localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(s)); window.__gaInit = 'query_id=test'; window.__gaWrite = async () => window.__write; window.__write = true; };
  const route = p => p.route(/ga-remind\.nikosgolub\.workers\.dev/, r => { const u = new URL(r.request().url()); calls.push([u.pathname, r.request().postDataJSON()]); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(u.pathname === '/state' ? { on: stateOn } : { on: true, ok: true }) }); });
  const saved = p => p.evaluate(() => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('ga2_state')).remind || {}; });

  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const T = scheme + ' ' + w;
    const [ctx, p] = await page(st(), { w, h, scheme, init }); await route(p); await p.waitForSelector('#go');
    const pop = await p.waitForSelector('.pop-card[data-k=rm]', { timeout: 4000 }).catch(() => null);
    const g = pop && await p.evaluate(() => { const c = document.querySelector('.pop-card[data-k=rm]'), t = s => c.querySelector(s).textContent.replace(/\s/g, ' '), R = c.getBoundingClientRect(); return { h: t('.pop-h'), p: t('.pop-p'), m: t('#pop-main'), l: t('#pop-link'), tv: c.querySelector('#rm-pt').value, fit: R.top >= 0 && R.bottom <= innerHeight }; });
    ok(T + ': offer after the first counted day (' + JSON.stringify(g) + ')', g && g.h === 'Напоминать о занятиях?' && g.p === 'Первый час после пробуждения — лучший для матрицы.' && g.m === 'Напоминать' && g.tv === '07:30' && g.l === 'Не нужно' && g.fit);
    if(scheme === 'light' && w === 393){
      calls.length = 0; await p.fill('#rm-pt', '06:15'); await p.click('#pop-main'); await p.waitForTimeout(500);
      const r = await saved(p), sub = calls.find(c => c[0] === '/sub');
      ok('time 06:15 + «Напоминать» → write access → /sub 06:15 + device offset → on (' + JSON.stringify([r, sub]) + ')', r.on === true && r.asked && sub && sub[1].t === '06:15' && r.t === '06:15' && sub[1].tz === await p.evaluate(() => -new Date().getTimezoneOffset()));
    }
    await ctx.close();
  }
  { const [ctx, p] = await page(st(), { init }); await route(p); await p.waitForSelector('.pop-card[data-k=rm]', { timeout: 4000 });
    await p.evaluate(() => { window.__write = false; }); calls.length = 0; await p.click('#pop-main'); await p.waitForTimeout(500);
    const r = await saved(p);
    ok('write access declined → stays off, nothing sent, no message (' + JSON.stringify(r) + ')', !r.on && r.asked && !calls.some(c => c[0] === '/sub') && !(await p.$('.toast')) && !(await p.$('.pop-card')));
    await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(1500);
    ok('asked once → never offered again', !(await p.$('.pop-card[data-k=rm]')));
    await ctx.close(); }
  { const [ctx, p] = await page(st({ days: {} }), { init }); await route(p); await p.waitForSelector('#go'); await p.waitForTimeout(1500);
    ok('no counted day yet → no offer', !(await p.$('.pop-card[data-k=rm]'))); await ctx.close(); }
  { const [ctx, p] = await page(st({ days: {} })); await p.waitForSelector('#go'); await p.click('.tab[data-tab=stats]'); await p.waitForSelector('.stot');
    ok('outside Telegram: no reminder setting in Stats', !(await p.$('#rm-sw'))); await ctx.close(); }
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){
    const [ctx, p] = await page(st({ remind: { asked: true } }), { w, h, scheme, init }); await route(p); await p.waitForSelector('#go');
    await p.click('.tab[data-tab=stats]'); await p.waitForSelector('#rm-sw');
    const off = await p.evaluate(() => [document.querySelector('#rm-sw').getAttribute('aria-checked'), !!document.querySelector('.rm-tr.off #rm-t'), (() => { const r = document.querySelector('#rm-sw').getBoundingClientRect(); return r.width + 'x' + r.height; })()]);
    await p.waitForTimeout(600);   // the screen's staggered rise animates opacity
    const row = await p.evaluate(() => { document.querySelector('.rm-tr').scrollIntoView({ block: 'center' }); const r = document.querySelector('.rm-tr').getBoundingClientRect(), i = document.querySelector('#rm-t').getBoundingClientRect(), v = document.querySelector('.rm-v').textContent;
      return { hit: document.elementFromPoint(r.left + 10, r.top + r.height / 2) === document.querySelector('#rm-t'), h: r.height, cover: Math.abs(i.width - r.width) < 1 && Math.abs(i.height - r.height) <= 1, op: getComputedStyle(document.querySelector('.rm-v')).opacity, v }; });
    ok(scheme + ' ' + w + ': switch off → time row still visible, 50%, ≥44 tall, the input covers the whole row (' + JSON.stringify(row) + ')', row.hit && row.h >= 44 && row.cover && row.op === '0.5' && row.v === '07:30');
    if(scheme === 'light' && w === 393){
      calls.length = 0; await p.fill('#rm-t', '08:10'); await p.dispatchEvent('#rm-t', 'change'); await p.waitForTimeout(400);
      ok('off: picking a time saves it, shows it, does not turn the reminder on or call the worker', (await saved(p)).t === '08:10' && !(await saved(p)).on && !calls.length && (await p.textContent('.rm-v')) === '08:10');
      await p.fill('#rm-t', '07:30'); await p.dispatchEvent('#rm-t', 'change');
    }
    calls.length = 0; await p.click('#rm-sw'); await p.waitForSelector('.rm-tr:not(.off) #rm-t');
    const on = await p.evaluate(() => [document.querySelector('#rm-sw').getAttribute('aria-checked'), document.querySelector('#rm-t').value, document.documentElement.scrollWidth <= innerWidth]);
    ok(scheme + ' ' + w + ': Stats switch 52×32 off, dimmed time row → on: /sub, time row 07:30 (' + off + ' | ' + on + ')', off.join() === 'false,true,52x32' && on[0] === 'true' && on[1] === '07:30' && on[2] && calls.some(c => c[0] === '/sub'));
    if(scheme === 'light' && w === 393){
      calls.length = 0; await p.fill('#rm-t', '06:45'); await p.dispatchEvent('#rm-t', 'change'); await p.waitForTimeout(400);
      ok('time change → /sub 06:45 (' + JSON.stringify(calls) + ')', calls.some(c => c[0] === '/sub' && c[1].t === '06:45') && (await saved(p)).t === '06:45');
      calls.length = 0; await p.click('#rm-sw'); await p.waitForTimeout(400);
      ok('switch off → /unsub, time row stays (dimmed)', calls.some(c => c[0] === '/unsub') && !!(await p.$('.rm-tr.off #rm-t')) && (await saved(p)).on === false);
    }
    await ctx.close();
  }
  { calls.length = 0; const [ctx, p] = await page(st({ remind: { on: true, asked: true, t: '07:30' }, days: { [ds(0)]: { l: 3600, f: 0, s: 0 } } }), { init }); await route(p); calls.length = 0; await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(1200);
    ok('on + today 1 h (< 3 h) → no /done (a day counts only at 3 h, owner 10.12)', !calls.some(c => c[0] === '/done')); await ctx.close(); }
  { calls.length = 0; const [ctx, p] = await page(st({ remind: { on: true, asked: true, t: '07:30', tz: 999 }, days: { [ds(0)]: { l: 10800, f: 0, s: 0 } } }), { init }); await route(p); calls.length = 0; await p.reload(); await p.waitForSelector('.hdr'); await p.waitForTimeout(1200);
    const done = calls.filter(c => c[0] === '/done').length, re = calls.some(c => c[0] === '/sub');
    await p.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await p.waitForTimeout(300);
    ok('on + today ≥ 3 h → /done once; offset changed → re-/sub (' + JSON.stringify(calls.map(c => c[0])) + ')', done === 1 && re && (await saved(p)).done === ds(0));
    await ctx.close(); }
  { stateOn = false; const [ctx, p] = await page(st({ remind: { on: true, asked: true, t: '07:30' } }), { init }); await route(p); await p.reload(); await p.waitForSelector('#go'); await p.waitForTimeout(1200);
    ok('worker dropped the sub (bot blocked) → switch shows off after sync', (await saved(p)).on === false); await ctx.close(); stateOn = true; }
});
