import { tgInit, TG } from './core/tg.js?v=5a61a6201c';
import { cloudRestore } from './core/store.js?v=5a61a6201c';
import { syncRemind } from './features/remind.js?v=5a61a6201c';
import { applyTheme, watchTheme } from './core/theme.js?v=5a61a6201c';
import { importLegacy } from './core/legacy.js?v=5a61a6201c';
import { go, onShow, rerender } from './core/router.js?v=5a61a6201c';
import { mountMini } from './features/miniplayer.js?v=5a61a6201c';
import { mountShell } from './core/shell.js?v=5a61a6201c';
import { watchTypo } from './core/typo.js?v=5a61a6201c';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=5a61a6201c';
import './screens/stats.js?v=5a61a6201c';
import './screens/home.js?v=5a61a6201c';
import './screens/dialog.js?v=5a61a6201c';
import './screens/hub.js?v=5a61a6201c';
import './screens/cards.js?v=5a61a6201c';
import './screens/onboarding.js?v=5a61a6201c';
import './screens/guide.js?v=5a61a6201c';
import './screens/mictest.js?v=5a61a6201c';
import './screens/exam.js?v=5a61a6201c';
import './screens/chips.js?v=5a61a6201c';
import { state } from './core/store.js?v=5a61a6201c';

if(window.gaBootOk) window.gaBootOk();   // every module loaded (index.html boot guard)
onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks();
    // exam probe: t.me/ganorsk_app?startapp=mic or ?mic
    const sp = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param;
    if(sp === 'mic' || new URLSearchParams(location.search).has('mic')) go('mictest');
    syncRemind(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
