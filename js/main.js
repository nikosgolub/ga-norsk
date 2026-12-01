import { tgInit, TG } from './core/tg.js?v=bfae990023';
import { cloudRestore } from './core/store.js?v=bfae990023';
import { applyTheme, watchTheme } from './core/theme.js?v=bfae990023';
import { importLegacy } from './core/legacy.js?v=bfae990023';
import { go, onShow, rerender } from './core/router.js?v=bfae990023';
import { mountMini } from './features/miniplayer.js?v=bfae990023';
import { mountShell } from './core/shell.js?v=bfae990023';
import { watchTypo } from './core/typo.js?v=bfae990023';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=bfae990023';
import './screens/stats.js?v=bfae990023';
import './screens/home.js?v=bfae990023';
import './screens/dialog.js?v=bfae990023';
import './screens/hub.js?v=bfae990023';
import './screens/cards.js?v=bfae990023';
import './screens/onboarding.js?v=bfae990023';
import './screens/mictest.js?v=bfae990023';
import './screens/exam.js?v=bfae990023';
import './screens/chips.js?v=bfae990023';
import { state } from './core/store.js?v=bfae990023';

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
