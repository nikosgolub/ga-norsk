// Onboarding: the «Дальше» button is fully visible on all 4 slides, sizes, themes and Telegram top insets.
const { run, base, SIZES, SCHEMES } = require('./lib.cjs');
run('onboarding', async ({ b, ok }) => {
  const st = Object.assign(base(), { onboarded: false });
  const tgFn = ([s, top]) => { if(!localStorage.getItem('ga2_state')) localStorage.setItem('ga2_state', JSON.stringify(s));
    window.Telegram = { WebApp: { initData: 'x', colorScheme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', platform: 'ios', version: '8.0', ready(){}, expand(){}, isVersionAtLeast: () => true, onEvent(){}, setHeaderColor(){}, setBackgroundColor(){}, safeAreaInset: { top: top[0] }, contentSafeAreaInset: { top: top[1] }, BackButton: { show(){}, hide(){}, onClick(){} }, disableVerticalSwipes(){}, enableVerticalSwipes(){} } }; };
  for(const scheme of SCHEMES) for(const [w, h] of SIZES) for(const top of [[0, 0], [20, 36], [59, 46]]){
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
    await ctx.route('**/telegram-web-app.js', r => r.fulfill({ body: '', contentType: 'text/javascript' }));
    const p = await ctx.newPage(); await p.addInitScript(tgFn, [st, top]); await p.goto(process.env.APP_URL || 'http://localhost:8765/'); await p.waitForSelector('.ob'); await p.waitForTimeout(500);
    for(let k = 0; k < 4; k++){
      const g = await p.evaluate(() => { const n = document.querySelector('#next').getBoundingClientRect(), a = document.querySelector('.ob-art').getBoundingClientRect(); return { nb: Math.round(innerHeight - n.bottom), nh: Math.round(n.height), art: Math.round(a.height), scroll: document.documentElement.scrollHeight > innerHeight + 1, wide: n.width > innerWidth * 0.6 }; });
      ok(`${scheme} ${w}x${h} top${top} slide ${k + 1}: button visible ≥31 from the bottom (SCALE.md 32), compact, no scroll`, g.nb >= 31 && g.nh === 44 && g.art >= 108 && !g.scroll && !g.wide);
      if(k < 3){ await p.click('#next'); await p.waitForTimeout(800); }
    }
    await ctx.close();
  }
});
