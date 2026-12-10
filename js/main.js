import { tgInit, TG } from './core/tg.js?v=d8145ecb8b';
import { cloudRestore } from './core/store.js?v=d8145ecb8b';
import { syncRemind } from './features/remind.js?v=d8145ecb8b';
import { applyTheme, watchTheme } from './core/theme.js?v=d8145ecb8b';
import { importLegacy } from './core/legacy.js?v=d8145ecb8b';
import { go, onShow, rerender } from './core/router.js?v=d8145ecb8b';
import { mountMini } from './features/miniplayer.js?v=d8145ecb8b';
import { mountShell } from './core/shell.js?v=d8145ecb8b';
import { watchTypo } from './core/typo.js?v=d8145ecb8b';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=d8145ecb8b';
import './screens/stats.js?v=d8145ecb8b';
import './screens/home.js?v=d8145ecb8b';
import './screens/dialog.js?v=d8145ecb8b';
import './screens/hub.js?v=d8145ecb8b';
import './screens/cards.js?v=d8145ecb8b';
import './screens/onboarding.js?v=d8145ecb8b';
import './screens/guide.js?v=d8145ecb8b';
import './screens/mictest.js?v=d8145ecb8b';
import './screens/exam.js?v=d8145ecb8b';
import './screens/chips.js?v=d8145ecb8b';
import { state } from './core/store.js?v=d8145ecb8b';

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
