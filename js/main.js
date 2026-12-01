import { tgInit, TG } from './core/tg.js?v=24eb8ff88c';
import { cloudRestore } from './core/store.js?v=24eb8ff88c';
import { applyTheme, watchTheme } from './core/theme.js?v=24eb8ff88c';
import { importLegacy } from './core/legacy.js?v=24eb8ff88c';
import { go, onShow, rerender } from './core/router.js?v=24eb8ff88c';
import { mountMini } from './features/miniplayer.js?v=24eb8ff88c';
import { mountShell } from './core/shell.js?v=24eb8ff88c';
import { watchTypo } from './core/typo.js?v=24eb8ff88c';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=24eb8ff88c';
import './screens/stats.js?v=24eb8ff88c';
import './screens/home.js?v=24eb8ff88c';
import './screens/dialog.js?v=24eb8ff88c';
import './screens/hub.js?v=24eb8ff88c';
import './screens/cards.js?v=24eb8ff88c';
import './screens/onboarding.js?v=24eb8ff88c';
import './screens/mictest.js?v=24eb8ff88c';
import './screens/exam.js?v=24eb8ff88c';
import './screens/chips.js?v=24eb8ff88c';
import { state } from './core/store.js?v=24eb8ff88c';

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
