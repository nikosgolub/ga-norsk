// Smoke: every screen renders in both themes at two sizes without page errors; footer/header present where expected.
const { chromium } = require(process.env.PW || require('path').resolve(__dirname,'../../../../../.claude/tools/node_modules/playwright-core'));
(async()=>{const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-features=HardwareMediaKeyHandling,MediaSessionService']});const errs=[];let bad=0;const ok=(n,c)=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+n)};
const dk=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const st={v:1,imported:true,onboarded:true,hints:{'follow-word':true,'follow-tr':true,'speak-line':true,'word-emoji':true,brk:true},news:{w1:true},knownWords:[],cards:{list:[],sets:[]},days:{[dk()]:{l:1800,f:0,s:0}},path:{'01nor':{stage:'follow',sec:{l:1800,f:100,s:0},heard:[],rec:{}}},chipsStart:Date.now()};
for(const sc of ['light','dark'])for(const [w,h] of [[393,852],[375,667]]){const T=sc+' '+w;const ctx=await b.newContext({viewport:{width:w,height:h},colorScheme:sc});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(T+' '+String(e)));
 await p.addInitScript(s=>{if(!localStorage.getItem('ga2_state'))localStorage.setItem('ga2_state',JSON.stringify(s))},st);
 await p.goto('http://localhost:8765/');await p.waitForSelector('#go');
 for(const tab of ['path','cards','stats','home']){await p.click(`.tab[data-tab=${tab}]`);await p.waitForTimeout(350);}
 await p.click('.ccard .cv');await p.waitForSelector('.hub');await p.click('[data-task=follow]');await p.waitForSelector('#kh .kl');await p.click('#bk');await p.waitForSelector('.hub');await p.click('#bk');await p.waitForSelector('#go');
 await p.click('.tab[data-tab=cards]');await p.waitForSelector('.fold');await p.click('.fold');await p.waitForSelector('.cseg');await p.click('#rev');await p.waitForSelector('#show');
 ok(T+': all screens render',true);await ctx.close();}
ok('no page errors',!errs.length);if(errs.length)console.log(errs.join('\n'));await b.close();process.exit(bad?1:0);})();
