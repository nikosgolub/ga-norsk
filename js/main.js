import { tgInit, TG } from './core/tg.js?v=a13d0f5427';
import { cloudRestore } from './core/store.js?v=a13d0f5427';
import { applyTheme, watchTheme } from './core/theme.js?v=a13d0f5427';
import { importLegacy } from './core/legacy.js?v=a13d0f5427';
import { go, onShow, rerender } from './core/router.js?v=a13d0f5427';
import { mountMini } from './features/miniplayer.js?v=a13d0f5427';
import { mountShell } from './core/shell.js?v=a13d0f5427';
import { watchTypo } from './core/typo.js?v=a13d0f5427';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=a13d0f5427';
import './screens/stats.js?v=a13d0f5427';
import './screens/home.js?v=a13d0f5427';
import './screens/dialog.js?v=a13d0f5427';
import './screens/hub.js?v=a13d0f5427';
import './screens/cards.js?v=a13d0f5427';
import './screens/onboarding.js?v=a13d0f5427';
import './screens/mictest.js?v=a13d0f5427';
import './screens/exam.js?v=a13d0f5427';
import './screens/chips.js?v=a13d0f5427';
import { state } from './core/store.js?v=a13d0f5427';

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
