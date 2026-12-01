// Follow focus mode V2 check. Run: node fx.js (static server on :8765 serving the code folder; playwright-core installed next to it)
const { chromium } = require(process.env.PW || require('path').resolve(__dirname,'../../../../../.claude/tools/node_modules/playwright-core'));
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--autoplay-policy=no-user-gesture-required', '--disable-audio-output']});const errs=[];const ok=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
const st={v:1,imported:true,onboarded:true,knownWords:[],cards:{list:[],sets:[]},days:{},path:{'01nor':{stage:'follow',sec:{l:900,f:100,s:0},heard:[],rec:{}}}};
for(const sc of ['light','dark'])for(const [w,h] of [[393,852],[375,667]]){const T=sc+' '+w;const ctx=await b.newContext({viewport:{width:w,height:h},colorScheme:sc,deviceScaleFactor:2});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(s=>{if(!localStorage.getItem('ga2_state'))localStorage.setItem('ga2_state',JSON.stringify(s))},st);
await p.goto('http://localhost:8765/');await p.waitForSelector('#go');await p.click('#go');await p.waitForSelector('.hub');await p.click('[data-task="follow"]');await p.waitForSelector('#kh .kl');await p.waitForTimeout(300);
ok(T+': focus is ON by default',await p.evaluate(()=>document.querySelector('#kh').classList.contains('focus')));
await p.waitForSelector('#kh .kl.on',{state:'attached',timeout:15000});await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const ls=[...document.querySelectorAll('#kh .kl')],cur=ls.findIndex(l=>l.classList.contains('on'));return {cur,fil:ls.map(l=>getComputedStyle(l).filter),fs:ls.map(l=>getComputedStyle(l.querySelector('.kl-no')).fontSize),tr:ls.map(l=>getComputedStyle(l.querySelector('.kl-tr')).display),k:ls[cur]&&ls[cur].querySelector('.kln').style.getPropertyValue('--k'),top:ls[cur]&&Math.round(ls[cur].getBoundingClientRect().top-document.querySelector('#sc').getBoundingClientRect().top)};});
console.log(T,JSON.stringify({cur:r.cur,fil:r.fil.slice(0,4),fs:r.fs.slice(0,3),k:r.k,top:r.top}));
ok(T+': V2: current sharp, blur grows with distance 2/3.5/5/6.5, every line 33px, no translation by itself, sweep --k set', r.cur>=0&&r.fil[r.cur]==='none'&&r.fil.every((f,i)=>{const d=Math.min(4,Math.abs(i-r.cur));return f===['none','blur(2px)','blur(3.5px)','blur(5px)','blur(6.5px)'][d];})&&r.fs.every(f=>f==='33px')&&r.tr.every(x=>x==='none')&&r.k);
ok(T+': no color transition on lines (no flash on line change)',await p.evaluate(()=>[...document.querySelectorAll('#kh .kl-no')].every(n=>{const d=getComputedStyle(n).transitionDuration;return d.split(',').every(x=>parseFloat(x)===0);})));
ok(T+': non-current lines are not dimmed (same full ink)',await p.evaluate(()=>{const c=[...document.querySelectorAll('#kh .kl:not(.on) .kl-no')].map(n=>getComputedStyle(n).color);return new Set(c).size===1;}));
await p.screenshot({path:`fx-${sc}-${w}.png`});
await p.evaluate(()=>{const s=document.querySelector('#sc');s.dispatchEvent(new Event('touchstart'));s.scrollTop+=30;s.dispatchEvent(new Event('touchend'));});await p.waitForTimeout(700);
ok(T+': manual scroll → free (all lines sharp) …',await p.evaluate(()=>document.querySelector('#kh').classList.contains('free')));
await p.waitForTimeout(3600);ok(T+': … and focus returns after 3 s',!(await p.evaluate(()=>document.querySelector('#kh').classList.contains('free'))));
await p.click('#tr');await p.waitForTimeout(300);ok(T+': «Перевод» on → translation only under the current line',await p.evaluate(()=>{const v=[...document.querySelectorAll('#kh .kl')].filter(l=>getComputedStyle(l.querySelector('.kl-tr')).display!=='none');return v.length===1&&v[0].classList.contains('on');}));
await p.click('#more');await p.waitForSelector('#sw-focus');await p.click('#sw-focus');await p.waitForSelector('#kh .kl');await p.waitForTimeout(400);
ok(T+': focus off → same big type (33px)',await p.evaluate(()=>[...document.querySelectorAll('#kh .kl-no')].every(n=>getComputedStyle(n).fontSize==='33px')));
ok(T+': switch off → no focus, saved',await p.evaluate(()=>!document.querySelector('#kh').classList.contains('focus')&&JSON.parse(localStorage.getItem('ga2_state')).focusLines===false)&&await p.evaluate(()=>[...document.querySelectorAll('#kh .kl')].every(l=>getComputedStyle(l).filter==='none')));
await ctx.close();}
console.log(errs.length?'ERR '+errs:'no page errors');await b.close();})();
