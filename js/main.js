import { tgInit, TG } from './core/tg.js?v=3c86ab11c9';
import { cloudRestore } from './core/store.js?v=3c86ab11c9';
import { syncRemind } from './features/remind.js?v=3c86ab11c9';
import { applyTheme, watchTheme } from './core/theme.js?v=3c86ab11c9';
import { importLegacy } from './core/legacy.js?v=3c86ab11c9';
import { go, onShow, rerender } from './core/router.js?v=3c86ab11c9';
import { mountMini } from './features/miniplayer.js?v=3c86ab11c9';
import { mountShell } from './core/shell.js?v=3c86ab11c9';
import { watchTypo } from './core/typo.js?v=3c86ab11c9';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=3c86ab11c9';
import './screens/stats.js?v=3c86ab11c9';
import './screens/home.js?v=3c86ab11c9';
import './screens/dialog.js?v=3c86ab11c9';
import './screens/hub.js?v=3c86ab11c9';
import './screens/cards.js?v=3c86ab11c9';
import './screens/onboarding.js?v=3c86ab11c9';
import './screens/guide.js?v=3c86ab11c9';
import './screens/mictest.js?v=3c86ab11c9';
import './screens/exam.js?v=3c86ab11c9';
import './screens/chips.js?v=3c86ab11c9';
import { state } from './core/store.js?v=3c86ab11c9';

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
