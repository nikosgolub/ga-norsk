import { tgInit, TG } from './core/tg.js?v=3639ad61fe';
import { cloudRestore } from './core/store.js?v=3639ad61fe';
import { syncRemind } from './features/remind.js?v=3639ad61fe';
import { applyTheme, watchTheme } from './core/theme.js?v=3639ad61fe';
import { importLegacy } from './core/legacy.js?v=3639ad61fe';
import { go, onShow, rerender } from './core/router.js?v=3639ad61fe';
import { mountMini } from './features/miniplayer.js?v=3639ad61fe';
import { mountShell } from './core/shell.js?v=3639ad61fe';
import { watchTypo } from './core/typo.js?v=3639ad61fe';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=3639ad61fe';
import './screens/stats.js?v=3639ad61fe';
import './screens/home.js?v=3639ad61fe';
import './screens/dialog.js?v=3639ad61fe';
import './screens/hub.js?v=3639ad61fe';
import './screens/cards.js?v=3639ad61fe';
import './screens/onboarding.js?v=3639ad61fe';
import './screens/guide.js?v=3639ad61fe';
import './screens/mictest.js?v=3639ad61fe';
import './screens/exam.js?v=3639ad61fe';
import './screens/chips.js?v=3639ad61fe';
import { state } from './core/store.js?v=3639ad61fe';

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
    if(sp === 'mic' || new URLSearchParams(location.search).has('mic')) go('mictest');
    syncRemind(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
