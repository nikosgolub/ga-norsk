import { tgInit, TG } from './core/tg.js?v=e38f7bf7ed';
import { cloudRestore } from './core/store.js?v=e38f7bf7ed';
import { applyTheme, watchTheme } from './core/theme.js?v=e38f7bf7ed';
import { importLegacy } from './core/legacy.js?v=e38f7bf7ed';
import { go, onShow, rerender } from './core/router.js?v=e38f7bf7ed';
import { mountMini } from './features/miniplayer.js?v=e38f7bf7ed';
import { mountShell } from './core/shell.js?v=e38f7bf7ed';
import { watchTypo } from './core/typo.js?v=e38f7bf7ed';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=e38f7bf7ed';
import './screens/stats.js?v=e38f7bf7ed';
import './screens/home.js?v=e38f7bf7ed';
import './screens/dialog.js?v=e38f7bf7ed';
import './screens/hub.js?v=e38f7bf7ed';
import './screens/cards.js?v=e38f7bf7ed';
import './screens/onboarding.js?v=e38f7bf7ed';
import './screens/mictest.js?v=e38f7bf7ed';
import './screens/chips.js?v=e38f7bf7ed';
import { state } from './core/store.js?v=e38f7bf7ed';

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
