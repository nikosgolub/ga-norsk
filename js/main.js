import { tgInit, TG } from './core/tg.js?v=41a10dfa9f';
import { cloudRestore } from './core/store.js?v=41a10dfa9f';
import { applyTheme, watchTheme } from './core/theme.js?v=41a10dfa9f';
import { importLegacy } from './core/legacy.js?v=41a10dfa9f';
import { go, onShow, rerender } from './core/router.js?v=41a10dfa9f';
import { mountMini } from './features/miniplayer.js?v=41a10dfa9f';
import { mountShell } from './core/shell.js?v=41a10dfa9f';
import { watchTypo } from './core/typo.js?v=41a10dfa9f';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=41a10dfa9f';
import './screens/stats.js?v=41a10dfa9f';
import './screens/home.js?v=41a10dfa9f';
import './screens/dialog.js?v=41a10dfa9f';
import './screens/hub.js?v=41a10dfa9f';
import './screens/cards.js?v=41a10dfa9f';
import './screens/onboarding.js?v=41a10dfa9f';
import './screens/mictest.js?v=41a10dfa9f';
import './screens/exam.js?v=41a10dfa9f';
import './screens/chips.js?v=41a10dfa9f';
import { state } from './core/store.js?v=41a10dfa9f';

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
