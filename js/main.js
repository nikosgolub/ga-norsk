import { tgInit, TG } from './core/tg.js?v=551eee9e37';
import { cloudRestore } from './core/store.js?v=551eee9e37';
import { applyTheme, watchTheme } from './core/theme.js?v=551eee9e37';
import { importLegacy } from './core/legacy.js?v=551eee9e37';
import { go, onShow, rerender } from './core/router.js?v=551eee9e37';
import { mountMini } from './features/miniplayer.js?v=551eee9e37';
import { mountShell } from './core/shell.js?v=551eee9e37';
import { watchTypo } from './core/typo.js?v=551eee9e37';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=551eee9e37';
import './screens/stats.js?v=551eee9e37';
import './screens/home.js?v=551eee9e37';
import './screens/dialog.js?v=551eee9e37';
import './screens/hub.js?v=551eee9e37';
import './screens/cards.js?v=551eee9e37';
import './screens/onboarding.js?v=551eee9e37';
import './screens/guide.js?v=551eee9e37';
import './screens/mictest.js?v=551eee9e37';
import './screens/exam.js?v=551eee9e37';
import './screens/chips.js?v=551eee9e37';
import { state } from './core/store.js?v=551eee9e37';

if(window.gaBootOk) window.gaBootOk();   // every module loaded (index.html boot guard)
onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks();
    // exam probe: t.me/ganorsk_app?startapp=mic or ?mic
    const sp = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param;
    if(sp === 'mic' || new URLSearchParams(location.search).has('mic')) go('mictest'); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
