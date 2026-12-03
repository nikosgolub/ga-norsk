import { tgInit, TG } from './core/tg.js?v=ff793535ca';
import { cloudRestore } from './core/store.js?v=ff793535ca';
import { syncRemind } from './features/remind.js?v=ff793535ca';
import { applyTheme, watchTheme } from './core/theme.js?v=ff793535ca';
import { importLegacy } from './core/legacy.js?v=ff793535ca';
import { go, onShow, rerender } from './core/router.js?v=ff793535ca';
import { mountMini } from './features/miniplayer.js?v=ff793535ca';
import { mountShell } from './core/shell.js?v=ff793535ca';
import { watchTypo } from './core/typo.js?v=ff793535ca';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=ff793535ca';
import './screens/stats.js?v=ff793535ca';
import './screens/home.js?v=ff793535ca';
import './screens/dialog.js?v=ff793535ca';
import './screens/hub.js?v=ff793535ca';
import './screens/cards.js?v=ff793535ca';
import './screens/onboarding.js?v=ff793535ca';
import './screens/guide.js?v=ff793535ca';
import './screens/mictest.js?v=ff793535ca';
import './screens/exam.js?v=ff793535ca';
import './screens/chips.js?v=ff793535ca';
import { state } from './core/store.js?v=ff793535ca';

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
