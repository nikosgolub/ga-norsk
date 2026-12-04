// Shared helpers. Needs: static server on :8765 serving the code folder; PW = path to a playwright-core install; CHROME = Chrome binary.
const PW = process.env.PW || require('path').resolve(__dirname,'../../../../../.claude/tools/node_modules/playwright-core');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { chromium } = require(PW);
const URL = process.env.APP_URL || 'http://localhost:8765/';
const dk = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const base = () => ({ v: 1, imported: true, onboarded: true, knownWords: [], cards: { list: [], sets: [] }, days: {}, path: {}, hours: {}, months: {}, hints: { 'follow-word': true, 'follow-tr': true, 'speak-line': true, 'word-emoji': true, brk: true, 'pron-toggle': true, trtip: true }, news: { w1: true }, startedAt: '2026-01-01', warmup: { off: true } });   // startedAt: past the 14 easy-start days (only easystart.cjs tests them); warm-up off: only warmup.cjs tests it   // hints / «Что нового» seen: only hints.cjs tests them
const SIZES = [[393, 852], [375, 667]], SCHEMES = ['light', 'dark'];
async function run(name, fn){
  const b = await chromium.launch({ executablePath: CHROME, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output', /* fake audio sink: the media clock runs whatever the Mac's output device does (4.12: stuck output stalled playback tests) */ '--disable-features=HardwareMediaKeyHandling,MediaSessionService'] });
  const errs = []; let bad = 0;
  const ok = (n, c) => { if(!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
  const page = async (state, { w = 393, h = 852, scheme = 'light', init } = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    if(init) await p.addInitScript(init, state); else await p.addInitScript(s => { if(s && !localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(s)); }, state);
    await p.goto(URL); return [ctx, p];
  };
  try{ await fn({ b, ok, page, errs }); }catch(e){ bad++; console.log('FAIL ' + name + ' threw: ' + String(e).split('\n')[0]); }
  ok(name + ': no page errors', !errs.length); if(errs.length) console.log(errs.join('\n'));
  await b.close(); process.exit(bad ? 1 : 0);
}
// Home «Продолжить» opens the dialog hub (hub SPEC 1.12); a task card opens the task screen with autoplay
const toTask = async (p, task = 'follow') => { await p.click('.ccard .cv'); await p.waitForSelector('.hub'); await p.click('[data-task="' + task + '"]'); };
module.exports = { run, dk, base, SIZES, SCHEMES, toTask };
