import { tgInit, TG } from './core/tg.js?v=540c76380a';
import { cloudRestore } from './core/store.js?v=540c76380a';
import { applyTheme, watchTheme } from './core/theme.js?v=540c76380a';
import { importLegacy } from './core/legacy.js?v=540c76380a';
import { go, onShow, rerender } from './core/router.js?v=540c76380a';
import { mountMini } from './features/miniplayer.js?v=540c76380a';
import { mountShell } from './core/shell.js?v=540c76380a';
import { watchTypo } from './core/typo.js?v=540c76380a';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=540c76380a';
import './screens/stats.js?v=540c76380a';
import './screens/home.js?v=540c76380a';
import './screens/dialog.js?v=540c76380a';
import './screens/hub.js?v=540c76380a';
import './screens/cards.js?v=540c76380a';
import './screens/onboarding.js?v=540c76380a';
import './screens/mictest.js?v=540c76380a';
import './screens/exam.js?v=540c76380a';
import './screens/chips.js?v=540c76380a';
import { state } from './core/store.js?v=540c76380a';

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
