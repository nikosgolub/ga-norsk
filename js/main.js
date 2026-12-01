import { tgInit, TG } from './core/tg.js?v=3e5e7fe716';
import { cloudRestore } from './core/store.js?v=3e5e7fe716';
import { applyTheme, watchTheme } from './core/theme.js?v=3e5e7fe716';
import { importLegacy } from './core/legacy.js?v=3e5e7fe716';
import { go, onShow, rerender } from './core/router.js?v=3e5e7fe716';
import { mountMini } from './features/miniplayer.js?v=3e5e7fe716';
import { mountShell } from './core/shell.js?v=3e5e7fe716';
import { watchTypo } from './core/typo.js?v=3e5e7fe716';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=3e5e7fe716';
import './screens/stats.js?v=3e5e7fe716';
import './screens/home.js?v=3e5e7fe716';
import './screens/dialog.js?v=3e5e7fe716';
import './screens/hub.js?v=3e5e7fe716';
import './screens/cards.js?v=3e5e7fe716';
import './screens/onboarding.js?v=3e5e7fe716';
import './screens/mictest.js?v=3e5e7fe716';
import './screens/exam.js?v=3e5e7fe716';
import './screens/chips.js?v=3e5e7fe716';
import { state } from './core/store.js?v=3e5e7fe716';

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
