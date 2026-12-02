import { tgInit, TG } from './core/tg.js?v=6f9152607f';
import { cloudRestore } from './core/store.js?v=6f9152607f';
import { applyTheme, watchTheme } from './core/theme.js?v=6f9152607f';
import { importLegacy } from './core/legacy.js?v=6f9152607f';
import { go, onShow, rerender } from './core/router.js?v=6f9152607f';
import { mountMini } from './features/miniplayer.js?v=6f9152607f';
import { mountShell } from './core/shell.js?v=6f9152607f';
import { watchTypo } from './core/typo.js?v=6f9152607f';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=6f9152607f';
import './screens/stats.js?v=6f9152607f';
import './screens/home.js?v=6f9152607f';
import './screens/dialog.js?v=6f9152607f';
import './screens/hub.js?v=6f9152607f';
import './screens/cards.js?v=6f9152607f';
import './screens/onboarding.js?v=6f9152607f';
import './screens/mictest.js?v=6f9152607f';
import './screens/exam.js?v=6f9152607f';
import './screens/chips.js?v=6f9152607f';
import { state } from './core/store.js?v=6f9152607f';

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
