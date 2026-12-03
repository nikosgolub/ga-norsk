// EASY-START §2 (AD 3.12): pronunciation check on «Говорить». Dock toggle (off by default, remembered, next to translate);
// off → a line tap sends nothing; on → line plays → «Слушаю…» → «Всё слышно» / «Не расслышал: 2 слова» with pen-underlined misses,
// same 20 px line height for both; no answer in 6 s → «нет сети» line; silence → «попробуй громче»; mic denied → toggle back off + «Нужен доступ к микрофону»; one-time hint.
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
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
const toSpeak = async p => { await p.waitForSelector('#go'); await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.click('[data-task="speak"]'); await p.waitForSelector('#kh .kl .kw'); await p.waitForTimeout(400); };
run('pron', async ({ ok, page }) => {
  let reply = 'Mamma, jeg er vaken!', delay = 0, n = 0;
  const route = p => p.route(/ga-stt\.nikosgolub\.workers\.dev/, async r => { n++; if(delay) await new Promise(x => setTimeout(x, delay)); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ text: reply, ms: 300 }) }).catch(() => {}); });
  const playLine = async (p, k = 0) => { await p.click('#kh .kl[data-k="' + k + '"] .kl-no'); await p.waitForFunction(k => !document.querySelector('#kh .kl[data-k="' + k + '"]').classList.contains('on'), k, { timeout: 8000 }); };
  const res = (p, k = 0) => p.evaluate(k => { const l = document.querySelector('#kh .kl[data-k="' + k + '"]'), r = l.querySelector('.pr-r'); return { t: r ? r.textContent.replace(/\s/g, ' ') : null, cls: r ? r.className : '', h: r ? r.getBoundingClientRect().height : 0, miss: [...l.querySelectorAll('.kw.miss')].map(w => { const o = l.querySelector('.kw:not(.miss)'), pr = document.createElement('i'); pr.style.color = 'var(--ink-3)'; l.appendChild(pr); const c3 = getComputedStyle(pr).color; pr.remove(); return w.textContent + (w.classList.contains('pen') ? '+pen' : '') + (getComputedStyle(w).color === c3 && (!o || getComputedStyle(o).color !== c3) ? '+faded' : ''); }) }; }, k);

  { const [ctx, p] = await page(st(), { init: fakeMic }); await route(p); await toSpeak(p);
    const d = await p.evaluate(() => { const dock = document.querySelector('.dock'), btns = [...dock.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width), h = document.querySelector('.sp-hint'), r = document.querySelector('.pr-row'), sw = document.querySelector('#pr'), k = document.querySelector('#kh .kl'), lab = r.querySelector('span'), cs = getComputedStyle(lab);
      return { btns: btns.map(b => b.id).join(), sw: sw.getAttribute('aria-checked') + ' ' + Math.round(sw.getBoundingClientRect().width) + 'x' + Math.round(sw.getBoundingClientRect().height), up: Math.round(r.getBoundingClientRect().top - h.getBoundingClientRect().bottom), down: Math.round(k.getBoundingClientRect().top - r.getBoundingClientRect().bottom), type: cs.fontSize + '/' + cs.lineHeight, label: lab.textContent, inDock: !!dock.querySelector('#pr') }; });
    ok('dock = translate + main mic only; switch row «Проверять произношение» 14/20 under the instruction, 52×32 off, 12 above / 24 below (' + JSON.stringify(d) + ')', d.btns === 'tr,play' && !d.inDock && d.sw === 'false 52x32' && d.up === 12 && d.down === 24 && d.type === '14px/20px' && d.label === 'Проверять произношение');
    await playLine(p); await p.waitForTimeout(1500);
    ok('off: a line tap plays and sends nothing, shows nothing (' + n + ')', n === 0 && !(await res(p)).t);
    await p.click('#pr'); await p.waitForTimeout(300);
    const on = await p.evaluate(() => { dispatchEvent(new Event('pagehide')); return [document.querySelector('#pr').getAttribute('aria-checked'), JSON.parse(localStorage.getItem('ga2_state')).pron]; });
    ok('toggle on → pressed + remembered (' + on + ')', on[0] === 'true' && on[1] === true);
    await playLine(p); await p.waitForSelector('#kh .pr-r.wait', { timeout: 3000 }); const w = await res(p);
    await p.evaluate(() => window.__speak()); await p.waitForSelector('#kh .pr-r.ok', { timeout: 8000 }); const a = await res(p);
    ok('on: line ends → «Слушаю…» (' + w.t + ', ' + w.h + ') → «Всё слышно», no misses, same 20 height (' + JSON.stringify(a) + ')', w.t === 'Слушаю…' && w.h === 20 && a.t === 'Всё слышно' && a.h === 20 && !a.miss.length && n === 1);
    reply = 'Mamma er';
    await playLine(p); const cleared = !(await res(p)).t || (await res(p)).cls.includes('wait');
    await p.evaluate(() => window.__speak()); await p.waitForSelector('#kh .pr-r.miss', { timeout: 8000 }); await p.waitForTimeout(300); const m = await res(p);
    ok('tap again = retry (old result cleared ' + cleared + ') → «Не расслышал: jeg, våken» (words named, E6), «jeg» «våken!» faded to --ink-3, no pen underline (' + JSON.stringify(m) + ')', cleared && m.t === 'Не расслышал: jeg, våken' && m.miss.join() === 'jeg+faded,våken!+faded');
    reply = 'Mamma jeg er våken'; await playLine(p); await p.evaluate(() => window.__speak()); await p.waitForSelector('#kh .pr-r.ok', { timeout: 8000 });
    ok('retry clears the fade', !(await res(p)).miss.length);
    delay = 7000; const n0 = n;
    await playLine(p); await p.evaluate(() => window.__speak()); await p.waitForTimeout(9500);
    { const r = await res(p); ok('no answer in 6 s → «Не получилось проверить — нет сети» on the result line, ink-2 (' + JSON.stringify(r) + ')', n === n0 + 1 && r.t === 'Не получилось проверить — нет сети' && r.cls.includes('err') && r.h === 20); }
    delay = 0; reply = ''; await playLine(p); await p.evaluate(() => window.__speak()); await p.waitForSelector('#kh .pr-r.err', { timeout: 8000 });
    { const r = await res(p); ok('empty transcript → «Не услышал тебя — попробуй громче» (' + JSON.stringify(r) + ')', r.t === 'Не услышал тебя — попробуй громче'); }
    reply = 'Mamma jeg er våken';
    delay = 0; const n1 = n;
    await playLine(p); await p.waitForTimeout(6500);
    { const r = await res(p); ok('silence after the line → nothing sent, «Не услышал тебя — попробуй громче» (' + JSON.stringify(r) + ')', n === n1 && r.t === 'Не услышал тебя — попробуй громче'); }
    await p.click('#pr'); await p.waitForTimeout(200);
    ok('toggle off → today\'s behaviour', (await p.getAttribute('#pr', 'aria-checked')) === 'false');
    await ctx.close(); }
  { const [ctx, p] = await page(st(), { init: st => { if(!localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(st)); navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('denied', 'NotAllowedError'); }; } }); await route(p); await toSpeak(p);
    await p.click('#pr'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => { const e = document.querySelector('.toast'); return e ? e.textContent : ''; });
    ok('mic denied → toggle back off + «Нужен доступ к микрофону» (' + t + ')', (await p.getAttribute('#pr', 'aria-checked')) === 'false' && /Нужен доступ к микрофону/.test(t));
    await ctx.close(); }
  { const s = st(); delete s.hints['pron-toggle']; const [ctx, p] = await page(s, { init: fakeMic }); await toSpeak(p); await p.waitForTimeout(1200);
    const txt = await p.evaluate(() => [...document.querySelectorAll('.hint')].map(h => h.textContent).join());
    ok('no one-time hint on the switch (' + txt + ')', !/Проверка произношения/.test(txt));
    await ctx.close(); }
  // idle copy wraps as in 2.42, no word orphan anywhere in the dock (owner 3.12)
  for(const scheme of SCHEMES) for(const [w, h] of SIZES){ const [ctx, p] = await page(st(), { w, h, scheme, init: fakeMic }); await toSpeak(p);
    const r = await p.evaluate(() => { const lines = []; document.querySelectorAll('.dock .sp-st, .dock .dmid *').forEach(el => { for(const n of el.childNodes){ if(n.nodeType !== 3) continue; const re = /\S+/g; let m; while((m = re.exec(n.data))){ const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const t = Math.round(g.getBoundingClientRect().top); (lines.find(l => l.t === t) || (lines.push({ t, w: [] }), lines[lines.length - 1])).w.push(m[0]); } } });
      return { text: document.querySelector('#spst').textContent.replace(/\s/g, ' '), lines: lines.map(l => l.w.join(' ')) }; });
    ok(scheme + ' ' + w + ': dock state «Говори вслух — время идёт», ≤2 lines, no single-word line (' + JSON.stringify(r.lines) + ')', r.text.replace(/\s/g, ' ') === 'Говори вслух — время идёт' && r.lines.length <= 2 && r.lines.every(l => l.split(' ').length > 1 || r.lines.length === 1));
    await ctx.close(); }
});
