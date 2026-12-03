import { tgInit, TG } from './core/tg.js?v=fbe32c0acb';
import { cloudRestore } from './core/store.js?v=fbe32c0acb';
import { syncRemind } from './features/remind.js?v=fbe32c0acb';
import { applyTheme, watchTheme } from './core/theme.js?v=fbe32c0acb';
import { importLegacy } from './core/legacy.js?v=fbe32c0acb';
import { go, onShow, rerender } from './core/router.js?v=fbe32c0acb';
import { mountMini } from './features/miniplayer.js?v=fbe32c0acb';
import { mountShell } from './core/shell.js?v=fbe32c0acb';
import { watchTypo } from './core/typo.js?v=fbe32c0acb';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=fbe32c0acb';
import './screens/stats.js?v=fbe32c0acb';
import './screens/home.js?v=fbe32c0acb';
import './screens/dialog.js?v=fbe32c0acb';
import './screens/hub.js?v=fbe32c0acb';
import './screens/cards.js?v=fbe32c0acb';
import './screens/onboarding.js?v=fbe32c0acb';
import './screens/guide.js?v=fbe32c0acb';
import './screens/mictest.js?v=fbe32c0acb';
import './screens/exam.js?v=fbe32c0acb';
import './screens/chips.js?v=fbe32c0acb';
import { state } from './core/store.js?v=fbe32c0acb';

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
