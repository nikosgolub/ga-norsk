import { tgInit, TG } from './core/tg.js?v=e57aedc624';
import { cloudRestore } from './core/store.js?v=e57aedc624';
import { syncRemind } from './features/remind.js?v=e57aedc624';
import { applyTheme, watchTheme } from './core/theme.js?v=e57aedc624';
import { importLegacy } from './core/legacy.js?v=e57aedc624';
import { go, onShow, rerender } from './core/router.js?v=e57aedc624';
import { mountMini } from './features/miniplayer.js?v=e57aedc624';
import { mountShell } from './core/shell.js?v=e57aedc624';
import { watchTypo } from './core/typo.js?v=e57aedc624';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=e57aedc624';
import './screens/stats.js?v=e57aedc624';
import './screens/home.js?v=e57aedc624';
import './screens/dialog.js?v=e57aedc624';
import './screens/hub.js?v=e57aedc624';
import './screens/cards.js?v=e57aedc624';
import './screens/onboarding.js?v=e57aedc624';
import './screens/guide.js?v=e57aedc624';
import './screens/mictest.js?v=e57aedc624';
import './screens/exam.js?v=e57aedc624';
import './screens/chips.js?v=e57aedc624';
import { state } from './core/store.js?v=e57aedc624';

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
