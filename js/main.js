import { tgInit, TG } from './core/tg.js?v=e440846875';
import { cloudRestore } from './core/store.js?v=e440846875';
import { applyTheme, watchTheme } from './core/theme.js?v=e440846875';
import { importLegacy } from './core/legacy.js?v=e440846875';
import { go, onShow, rerender } from './core/router.js?v=e440846875';
import { mountMini } from './features/miniplayer.js?v=e440846875';
import { mountShell } from './core/shell.js?v=e440846875';
import { watchTypo } from './core/typo.js?v=e440846875';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=e440846875';
import './screens/stats.js?v=e440846875';
import './screens/home.js?v=e440846875';
import './screens/dialog.js?v=e440846875';
import './screens/hub.js?v=e440846875';
import './screens/cards.js?v=e440846875';
import './screens/onboarding.js?v=e440846875';
import './screens/mictest.js?v=e440846875';
import './screens/exam.js?v=e440846875';
import './screens/chips.js?v=e440846875';
import { state } from './core/store.js?v=e440846875';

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
