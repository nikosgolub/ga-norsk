import { tgInit, TG } from './core/tg.js?v=d62a7028ef';
import { cloudRestore } from './core/store.js?v=d62a7028ef';
import { syncRemind } from './features/remind.js?v=d62a7028ef';
import { applyTheme, watchTheme } from './core/theme.js?v=d62a7028ef';
import { importLegacy } from './core/legacy.js?v=d62a7028ef';
import { go, onShow, rerender } from './core/router.js?v=d62a7028ef';
import { mountMini } from './features/miniplayer.js?v=d62a7028ef';
import { mountShell } from './core/shell.js?v=d62a7028ef';
import { watchTypo } from './core/typo.js?v=d62a7028ef';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=d62a7028ef';
import './screens/stats.js?v=d62a7028ef';
import './screens/home.js?v=d62a7028ef';
import './screens/dialog.js?v=d62a7028ef';
import './screens/hub.js?v=d62a7028ef';
import './screens/cards.js?v=d62a7028ef';
import './screens/onboarding.js?v=d62a7028ef';
import './screens/guide.js?v=d62a7028ef';
import './screens/mictest.js?v=d62a7028ef';
import './screens/exam.js?v=d62a7028ef';
import './screens/chips.js?v=d62a7028ef';
import { state } from './core/store.js?v=d62a7028ef';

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
