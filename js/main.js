import { tgInit, TG } from './core/tg.js?v=c8914f1348';
import { cloudRestore } from './core/store.js?v=c8914f1348';
import { applyTheme, watchTheme } from './core/theme.js?v=c8914f1348';
import { importLegacy } from './core/legacy.js?v=c8914f1348';
import { go, onShow, rerender } from './core/router.js?v=c8914f1348';
import { mountMini } from './features/miniplayer.js?v=c8914f1348';
import { mountShell } from './core/shell.js?v=c8914f1348';
import { watchTypo } from './core/typo.js?v=c8914f1348';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=c8914f1348';
import './screens/stats.js?v=c8914f1348';
import './screens/home.js?v=c8914f1348';
import './screens/dialog.js?v=c8914f1348';
import './screens/hub.js?v=c8914f1348';
import './screens/cards.js?v=c8914f1348';
import './screens/onboarding.js?v=c8914f1348';
import './screens/mictest.js?v=c8914f1348';
import './screens/chips.js?v=c8914f1348';
import { state } from './core/store.js?v=c8914f1348';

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
