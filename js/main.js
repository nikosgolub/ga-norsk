import { tgInit, TG } from './core/tg.js?v=b651dde0fe';
import { cloudRestore } from './core/store.js?v=b651dde0fe';
import { applyTheme, watchTheme } from './core/theme.js?v=b651dde0fe';
import { importLegacy } from './core/legacy.js?v=b651dde0fe';
import { go, onShow, rerender } from './core/router.js?v=b651dde0fe';
import { mountMini } from './features/miniplayer.js?v=b651dde0fe';
import { mountShell } from './core/shell.js?v=b651dde0fe';
import { watchTypo } from './core/typo.js?v=b651dde0fe';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=b651dde0fe';
import './screens/stats.js?v=b651dde0fe';
import './screens/home.js?v=b651dde0fe';
import './screens/dialog.js?v=b651dde0fe';
import './screens/hub.js?v=b651dde0fe';
import './screens/cards.js?v=b651dde0fe';
import './screens/onboarding.js?v=b651dde0fe';
import './screens/mictest.js?v=b651dde0fe';
import './screens/chips.js?v=b651dde0fe';
import { state } from './core/store.js?v=b651dde0fe';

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
