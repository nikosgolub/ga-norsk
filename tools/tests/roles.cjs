const { run, dk, base, SIZES, SCHEMES, toTask } = require('./lib.cjs');
const N = s => String(s).replace(/\u00a0/g, ' ');
// «По ролям» (hub step 2): third segment, role chips, other speaker's lines sharp at 55 %, a turn only after the chosen role's lines
run('roles', async ({ ok, page }) => {
  for(const [w, h] of SIZES) for(const scheme of SCHEMES){
    const T = scheme + ' ' + w, st = Object.assign(base(), { speakMode: 'roles', days: { [dk()]: { l: 300, f: 0, s: 0 } }, path: { '01nor': { stage: 'listen', sec: { l: 300, f: 0, s: 0 }, heard: [], rec: {} } } });
    const [ctx, p] = await page(st, { scheme, w, h });
    await p.waitForSelector('#go'); await toTask(p, 'speak'); await p.waitForSelector('#kh .kl'); await p.waitForTimeout(1500);
    const R = await p.evaluate(() => { const bs = [...document.querySelectorAll('.seg-s button')], rs = [...document.querySelectorAll('.roles .role')], oth = document.querySelector('#kh .kl.oth'), own = document.querySelector('#kh .kl:not(.oth)');
      return { seg: bs.map(b => b.textContent + ':' + b.getAttribute('aria-checked')).join('|'), one: bs.every(b => b.getBoundingClientRect().height < 40), roles: rs.map(r => r.textContent + ':' + r.getAttribute('aria-checked') + ':' + getComputedStyle(r).backgroundColor + ':' + !!(r.querySelector('.role-dot') && r.querySelector('.role-dot').offsetWidth)).join('|'), top: document.querySelector('#sc').scrollTop, segTop: document.querySelector('.seg-s').getBoundingClientRect().top >= document.querySelector('.sheet').getBoundingClientRect().top,
        oth: oth && getComputedStyle(oth.querySelector('.kl-no')).opacity === '0.55' && getComputedStyle(oth).filter === 'none', own: own && getComputedStyle(own.querySelector('.kl-no')).opacity === '1', sx: document.documentElement.scrollWidth <= innerWidth }; });
    ok(T + ': «Вместе | После диктора | По ролям» on one line, roles Sandro (pink, no dot) / Carlos (neutral + dot), list at the top, switch not sliced, Carlos lines sharp at 55 % (' + JSON.stringify(R) + ')', N(R.seg) === 'Вместе:false|После диктора:false|По ролям:true' && R.one && /^Sandro:true:rgb\(242, 162, 240\):false\|Carlos:false:rgb\((52, 51, 61|236, 233, 242)\):true$/.test(R.roles) && R.top === 0 && R.segTop && R.oth && R.own && R.sx);
    if(process.env.SHOT && w === 393) await p.screenshot({ path: process.env.SHOT + '/roles-' + scheme + '.png' });
    if(process.env.SHOT){                               // AD frames: the turn after an own line; own + other lines both visible
      await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Играть') a.click(); });
      await p.waitForSelector('#turn', { timeout: 20000 }); await p.waitForTimeout(300);
      ok(T + ': turn row on one line', await p.evaluate(() => document.querySelector('.turn-t').getBoundingClientRect().height <= 22));
      await p.screenshot({ path: process.env.SHOT + '/roles-turn-' + scheme + '-' + w + '.png' });
      await p.click('#play'); await p.waitForTimeout(200);
      await p.evaluate(() => { const sc = document.querySelector('#sc'); sc.dispatchEvent(new Event('touchstart')); const el = document.querySelector('#kh .kl[data-k="5"]'); sc.scrollTop = el.offsetTop - 60; }); await p.waitForTimeout(600);
      await p.screenshot({ path: process.env.SHOT + '/roles-mixed-' + scheme + '-' + w + '.png' });
    }
    if(scheme === 'light' && w === 393 && !process.env.SHOT){
      await p.evaluate(() => { const a = document.querySelector('#play'); if(a.getAttribute('aria-label') === 'Играть') a.click(); });
      await p.waitForSelector('#turn', { timeout: 20000 });
      const t1 = await p.evaluate(() => document.querySelector('#turn').closest('.kl').querySelector('.kl-who').textContent);
      await p.click('.roles .role[data-r="Carlos"]'); await p.waitForTimeout(300);
      await p.waitForSelector('#turn', { timeout: 30000 });
      const t2 = await p.evaluate(() => ({ who: document.querySelector('#turn').closest('.kl').querySelector('.kl-who').textContent, role: JSON.parse(localStorage.getItem('ga2_state')).speakRole['01nor'], oth: document.querySelector('#kh .kl.oth .kl-who').textContent }));
      ok('roles: the turn comes after Sandro\'s line; after switching to Carlos it comes after Carlos\'s line, role saved, Sandro is now the other (' + t1 + ',' + t2.who + ')', t1 === 'Sandro' && t2.who === 'Carlos' && t2.role === 'Carlos' && t2.oth === 'Sandro');
    }
    await ctx.close();
  }
});
