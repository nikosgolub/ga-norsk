#!/usr/bin/env node
// WN-GRID SPEC §2 (AD 2.12): scale audit — every ga.cjs frame at 393 light; collects computed font-size / line-height / font-weight of every
// visible text-bearing element and every margin / padding / gap > 0 on visible elements; writes a markdown report (value → count → frames →
// selector examples), off-scale values marked. Report only, changes nothing.
// Usage: node tools/scale-audit.cjs [out.md] [--rects rects.json]   (default: ../design-review/2026-12-02-wn-grid/audit.md)
//   --rects: also dump every visible element's box by DOM path (CSS-only changes keep paths stable) → compare two dumps for moved elements.
const path = require('path'), fs = require('fs'), http = require('http');
const SHOTS = path.resolve(process.env.HOME, 'AI Agents/Architect/tools/shots');
const { chromium } = require(path.resolve(process.env.HOME, 'AI Agents/Tech Lead/.claude/tools/node_modules/playwright-core'));
const cfg = require(path.join(SHOTS, 'ga.cjs'));
const ROOT = path.resolve(__dirname, '..');
const ARGS = process.argv.slice(2), RI = ARGS.indexOf('--rects'), RECTS = RI > -1 ? path.resolve(ARGS[RI + 1]) : null;
const OUT = path.resolve((ARGS[0] && !ARGS[0].startsWith('--') && ARGS[0]) || path.join(ROOT, '../design-review/2026-12-02-wn-grid/audit.md'));
const SKIP = new Set(['icons']);   // synthetic sprite grid, not a screen
const SPACE = [4, 8, 12, 16, 20, 24, 32, 40, 48];
// SCALE.md (AD 2.12): tokens as size/line-height pairs; Follow 33/38 and word 40/44 are the two named display styles
const PAIRS = ['12/16', '14/20', '16/20', '16/24', '20/24', '24/28', '32/36', '48/48', '33/38', '40/44'], TYPE = [...new Set(PAIRS.map(p => +p.split('/')[0]))];

function collect(){
  const out = { type: [], space: [], rects: {} };
  const dpath = e => { const a = []; for(let x = e; x && x !== document.documentElement; x = x.parentElement){ const i = x.parentElement ? [...x.parentElement.children].indexOf(x) : 0; a.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + ':' + i); } return a.join('/'); };
  const sel = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map(c => '.' + c).join('');
  const path = e => { const a = []; for(let x = e; x && x !== document.body && a.length < 3; x = x.parentElement) a.unshift(sel(x)); return a.join(' > '); };
  const vis = (e, cs) => { if(cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  for(const e of document.body.querySelectorAll('*')){
    if(e.closest('svg') || /^(SCRIPT|STYLE|TEMPLATE|svg)$/.test(e.tagName)) continue;
    const cs = getComputedStyle(e); if(!vis(e, cs)) continue;
    const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    { const r = e.getBoundingClientRect(); out.rects[dpath(e)] = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), s: path(e), t: hasText ? e.textContent.trim().slice(0, 30) : '' }; }
    if(hasText){
      const fs = parseFloat(cs.fontSize), lh = cs.lineHeight === 'normal' ? 'normal' : parseFloat(cs.lineHeight);
      out.type.push({ fs, lh, fw: cs.fontWeight, ff: cs.fontFamily.split(',')[0].replace(/['"]/g, ''), s: path(e) });
    }
    for(const p of ['margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'row-gap', 'column-gap']){
      const v = cs.getPropertyValue(p); if(!/px$/.test(v)) continue;
      const n = parseFloat(v); if(!n) continue;
      if(/gap/.test(p) && !/flex|grid/.test(cs.display)) continue;
      out.space.push({ p: p.replace(/-(top|right|bottom|left)$/, ''), v: Math.round(n * 100) / 100, s: path(e) });
    }
  }
  return out;
}

(async () => {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if(f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => { if(e){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-features=HardwareMediaKeyHandling,MediaSessionService'] });
  const frames = Object.keys(cfg.screens).filter(n => !SKIP.has(n)), data = {}, errs = [];
  const queue = frames.slice();
  await Promise.all(Array.from({ length: 6 }, async () => { while(queue.length){ const n = queue.shift();
    const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, colorScheme: 'light', deviceScaleFactor: 1, hasTouch: true });
    const p = await ctx.newPage();
    await p.addInitScript(([k, s]) => { if(!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(s)); }, [cfg.storageKey, cfg.state()]);
    try{ await p.goto(url); await cfg.ready(p); await cfg.screens[n](p); await p.waitForTimeout(700); data[n] = await p.evaluate(collect); }
    catch(e){ errs.push(n + ': ' + String(e).split('\n')[0]); }
    await ctx.close(); } }));
  await b.close(); srv.close();

  // aggregate: key → { count, frames:Set, sels:Set }
  const agg = (rows, keyOf) => { const m = new Map(); for(const [f, d] of Object.entries(rows)) for(const r of d){ const k = keyOf(r); if(!m.has(k)) m.set(k, { n: 0, f: new Set(), s: new Set(), r }); const x = m.get(k); x.n++; x.f.add(f); if(x.s.size < 3) x.s.add(r.s); } return m; };
  const typeRows = Object.fromEntries(Object.entries(data).map(([f, d]) => [f, d.type]));
  const spaceRows = Object.fromEntries(Object.entries(data).map(([f, d]) => [f, d.space]));
  const offFs = fs => !TYPE.includes(fs), offLh = lh => lh === 'normal' || Math.abs(lh / 4 - Math.round(lh / 4)) > .01, offSp = v => !SPACE.includes(Math.abs(v)), offPair = r => !PAIRS.includes(r.fs + '/' + (r.lh === 'normal' ? 'normal' : Math.round(r.lh * 100) / 100));
  const fsAgg = agg(typeRows, r => r.fs), comboAgg = agg(typeRows, r => r.fs + '/' + (r.lh === 'normal' ? 'normal' : Math.round(r.lh * 100) / 100) + ' ' + r.fw + ' ' + r.ff);
  const spAgg = agg(spaceRows, r => r.v), spPropAgg = agg(spaceRows, r => r.p + ' ' + r.v);
  const fl = x => [...x.f].slice(0, 6).join(', ') + (x.f.size > 6 ? ' +' + (x.f.size - 6) : '');
  const ex = x => [...x.s].map(s => '`' + s + '`').join('<br>');
  const sortNum = m => [...m.entries()].sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]));
  const tot = m => [...m.values()].reduce((a, x) => a + x.n, 0);
  const offCount = (m, off) => [...m.entries()].filter(([k]) => off(parseFloat(k))).reduce((a, [, x]) => a + x.n, 0);

  let md = `# Scale audit — ${new Date().toISOString().slice(0, 10)} (WN-GRID SPEC §2)\n\n`;
  md += `Generated by \`code/tools/scale-audit.cjs\`: ${Object.keys(data).length} ga.cjs frames at 393×852, light (skipped: ${[...SKIP].join(', ')}). Computed styles of visible elements; text = elements with their own text node. Report only — nothing changed.\n\n`;
  md += `Scales checked: type ∈ {${TYPE.join(', ')}}, style pairs ∈ {${PAIRS.join(', ')}} (tokens.css --t-*); spacing ∈ {${SPACE.join(', ')}}; line-height a multiple of 4. **⚠** = off-scale.\n\n`;
  md += `## Summary\n\n| | total uses | off-scale uses | distinct values | distinct off-scale |\n|---|---|---|---|---|\n`;
  md += `| font-size | ${tot(fsAgg)} | ${offCount(fsAgg, offFs)} | ${fsAgg.size} | ${[...fsAgg.keys()].filter(k => offFs(+k)).length} |\n`;
  const lhAgg = agg(typeRows, r => r.lh === 'normal' ? 'normal' : Math.round(r.lh * 100) / 100);
  md += `| line-height | ${tot(lhAgg)} | ${[...lhAgg.entries()].filter(([k]) => offLh(k === 'normal' ? 'normal' : +k)).reduce((a, [, x]) => a + x.n, 0)} | ${lhAgg.size} | ${[...lhAgg.keys()].filter(k => offLh(k === 'normal' ? 'normal' : +k)).length} |\n`;
  md += `| size/line-height pair | ${tot(comboAgg)} | ${[...comboAgg.values()].filter(x => offPair(x.r)).reduce((a, x) => a + x.n, 0)} | ${new Set([...comboAgg.values()].map(x => x.r.fs + '/' + x.r.lh)).size} | ${new Set([...comboAgg.values()].filter(x => offPair(x.r)).map(x => x.r.fs + '/' + x.r.lh)).size} |\n`;
  md += `| spacing | ${tot(spAgg)} | ${offCount(spAgg, offSp)} | ${spAgg.size} | ${[...spAgg.keys()].filter(k => offSp(+k)).length} |\n\n`;
  md += `## Font size\n\n| px | | count | frames | selector examples |\n|---|---|---|---|---|\n`;
  for(const [k, x] of sortNum(fsAgg)) md += `| ${k} | ${offFs(+k) ? '⚠' : ''} | ${x.n} | ${fl(x)} | ${ex(x)} |\n`;
  md += `\n## Line height\n\n| px | | count | frames | selector examples |\n|---|---|---|---|---|\n`;
  for(const [k, x] of [...lhAgg.entries()].sort((a, b) => (parseFloat(a[0]) || 0) - (parseFloat(b[0]) || 0))) md += `| ${k} | ${offLh(k === 'normal' ? 'normal' : +k) ? '⚠' : ''} | ${x.n} | ${fl(x)} | ${ex(x)} |\n`;
  md += `\n## Type styles (size/line-height weight family)\n\n| style | | count | frames | selector examples |\n|---|---|---|---|---|\n`;
  for(const [k, x] of [...comboAgg.entries()].sort((a, b) => b[1].n - a[1].n)) md += `| ${k} | ${offPair(x.r) ? '⚠' : ''} | ${x.n} | ${fl(x)} | ${ex(x)} |\n`;
  md += `\n## Spacing (margin / padding / gap, absolute px; negative margins listed as is)\n\n| px | | count | frames | selector examples |\n|---|---|---|---|---|\n`;
  for(const [k, x] of sortNum(spAgg)) md += `| ${k} | ${offSp(+k) ? '⚠' : ''} | ${x.n} | ${fl(x)} | ${ex(x)} |\n`;
  md += `\n## Off-scale spacing by property\n\n| property px | count | frames | selector examples |\n|---|---|---|---|\n`;
  for(const [k, x] of [...spPropAgg.entries()].filter(([, x]) => offSp(x.r.v)).sort((a, b) => b[1].n - a[1].n)) md += `| ${k} | ${x.n} | ${fl(x)} | ${ex(x)} |\n`;
  if(errs.length) md += `\n## Frames that failed\n\n${errs.map(e => '- ' + e).join('\n')}\n`;
  fs.writeFileSync(OUT, md);
  if(RECTS) fs.writeFileSync(RECTS, JSON.stringify(Object.fromEntries(Object.entries(data).map(([f, d]) => [f, d.rects]))));
  console.log('frames ' + Object.keys(data).length + ', errors ' + errs.length + '\n' + OUT);
  if(errs.length) console.log(errs.join('\n'));
})();
