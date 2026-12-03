// EASY-START §2 (AD 3.12): pronunciation check on «Говорить». Dock toggle (off by default, remembered, next to translate);
// off → a line tap sends nothing; on → line plays → «Слушаю…» → «Всё слышно» / «Не расслышал: 2 слова» with pen-underlined misses,
// same 20 px line height for both; no answer in 6 s → dropped silently; mic denied → toggle back off + «Нужен доступ к микрофону»; one-time hint.
const { run, base } = require('./lib.cjs');
const st = extra => Object.assign(base(), extra);
const fakeMic = st => {
  if(st && !localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(st));
  navigator.mediaDevices.getUserMedia = async () => {
    const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); await c.resume();
    o.frequency.value = 220; o.connect(g); g.connect(d); o.start(); window.__tone = g;
    g.gain.value = 0; return d.stream;
  };
  window.__speak = ms => { window.__tone.gain.value = 0.5; setTimeout(() => { window.__tone.gain.value = 0; }, ms || 1200); };   // the «user» says something for 1.2 s
};
const toSpeak = async p => { await p.waitForSelector('#go'); await p.click('#go'); await p.waitForSelector('.hub'); await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl .kw'); await p.waitForTimeout(400); };
run('pron', async ({ ok, page }) => {
  let reply = 'Mamma, jeg er vaken!', delay = 0, n = 0;
  const route = p => p.route(/ga-stt\.nikosgolub\.workers\.dev/, async r => { n++; if(delay) await new Promise(x => setTimeout(x, delay)); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ text: reply, ms: 300 }) }).catch(() => {}); });
  const playLine = async (p, k = 0) => { await p.click('#kh .kl[data-k="' + k + '"] .kl-no'); await p.waitForFunction(k => !document.querySelector('#kh .kl[data-k="' + k + '"]').classList.contains('on'), k, { timeout: 8000 }); };
  const res = (p, k = 0) => p.evaluate(k => { const l = document.querySelector('#kh .kl[data-k="' + k + '"]'), r = l.querySelector('.pr-r'); return { t: r ? r.textContent.replace(/\s/g, ' ') : null, cls: r ? r.className : '', h: r ? r.getBoundingClientRect().height : 0, miss: [...l.querySelectorAll('.kw.miss')].map(w => w.textContent + (w.classList.contains('pen') ? '+pen' : '')) }; }, k);

  { const [ctx, p] = await page(st(), { init: fakeMic }); await route(p); await toSpeak(p);
    const d = await p.evaluate(() => { const a = document.querySelector('#tr').getBoundingClientRect(), b = document.querySelector('#pr').getBoundingClientRect(); return { pressed: document.querySelector('#pr').getAttribute('aria-pressed'), gap: Math.round(b.left - a.right), w: b.width }; });
    ok('dock: toggle right of translate, 48, 8 apart, off by default (' + JSON.stringify(d) + ')', d.pressed === 'false' && d.gap === 8 && d.w === 48);
    const lines = await p.evaluate(() => { const e = document.querySelector('#spst'); return Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)); });
    ok('idle dock copy «Нажми и говори» on ≤2 lines (' + lines + ')', /Нажми\sи\sговори/.test(await p.textContent('#spst')) && lines <= 2);
    await playLine(p); await p.waitForTimeout(1500);
    ok('off: a line tap plays and sends nothing, shows nothing (' + n + ')', n === 0 && !(await res(p)).t);
    await p.click('#pr'); await p.waitForTimeout(300);
    const on = await p.evaluate(() => { dispatchEvent(new Event('pagehide')); return [document.querySelector('#pr').getAttribute('aria-pressed'), JSON.parse(localStorage.getItem('ga2_state')).pron]; });
    ok('toggle on → pressed + remembered (' + on + ')', on[0] === 'true' && on[1] === true);
    await playLine(p); await p.waitForSelector('#kh .pr-r.wait', { timeout: 3000 }); const w = await res(p);
    await p.evaluate(() => window.__speak()); await p.waitForSelector('#kh .pr-r.ok', { timeout: 8000 }); const a = await res(p);
    ok('on: line ends → «Слушаю…» (' + w.t + ', ' + w.h + ') → «Всё слышно», no misses, same 20 height (' + JSON.stringify(a) + ')', w.t === 'Слушаю…' && w.h === 20 && a.t === 'Всё слышно' && a.h === 20 && !a.miss.length && n === 1);
    reply = 'Mamma er';
    await playLine(p); const cleared = !(await res(p)).t || (await res(p)).cls.includes('wait');
    await p.evaluate(() => window.__speak()); await p.waitForSelector('#kh .pr-r.miss', { timeout: 8000 }); const m = await res(p);
    ok('tap again = retry (old result cleared ' + cleared + ') → «Не расслышал: 2 слова», «jeg» «våken!» pen-underlined (' + JSON.stringify(m) + ')', cleared && m.t === 'Не расслышал: 2 слова' && m.miss.join() === 'jeg+pen,våken!+pen');
    reply = 'Mamma jeg er våken'; await playLine(p); await p.evaluate(() => window.__speak()); await p.waitForSelector('#kh .pr-r.ok', { timeout: 8000 });
    ok('retry clears the underlines', !(await res(p)).miss.length);
    delay = 7000; const n0 = n;
    await playLine(p); await p.evaluate(() => window.__speak()); await p.waitForTimeout(9500);
    ok('no answer in 6 s → dropped silently (' + JSON.stringify(await res(p)) + ')', n === n0 + 1 && !(await res(p)).t);
    delay = 0; const n1 = n;
    await playLine(p); await p.waitForTimeout(6500);
    ok('silence after the line → nothing sent, nothing shown', n === n1 && !(await res(p)).t);
    await p.click('#pr'); await p.waitForTimeout(200);
    ok('toggle off → today\'s behaviour', (await p.getAttribute('#pr', 'aria-pressed')) === 'false');
    await ctx.close(); }
  { const [ctx, p] = await page(st(), { init: st => { if(!localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(st)); navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('denied', 'NotAllowedError'); }; } }); await route(p); await toSpeak(p);
    await p.click('#pr'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => { const e = document.querySelector('.toast'); return e ? e.textContent : ''; });
    ok('mic denied → toggle back off + «Нужен доступ к микрофону» (' + t + ')', (await p.getAttribute('#pr', 'aria-pressed')) === 'false' && /Нужен доступ к микрофону/.test(t));
    await ctx.close(); }
  { const s = st(); delete s.hints['pron-toggle']; const [ctx, p] = await page(s, { init: fakeMic }); await toSpeak(p);
    const h = await p.waitForSelector('.hint', { timeout: 3000 }).catch(() => null);
    const txt = h ? (await h.textContent()).replace(/\s/g, ' ') : '';
    ok('one-time hint on the toggle (' + txt + ')', /Проверка произношения/.test(txt));
    await ctx.close(); }
});
