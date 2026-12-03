import { tgInit, TG } from './core/tg.js?v=bc559e4e3d';
import { cloudRestore } from './core/store.js?v=bc559e4e3d';
import { syncRemind } from './features/remind.js?v=bc559e4e3d';
import { applyTheme, watchTheme } from './core/theme.js?v=bc559e4e3d';
import { importLegacy } from './core/legacy.js?v=bc559e4e3d';
import { go, onShow, rerender } from './core/router.js?v=bc559e4e3d';
import { mountMini } from './features/miniplayer.js?v=bc559e4e3d';
import { mountShell } from './core/shell.js?v=bc559e4e3d';
import { watchTypo } from './core/typo.js?v=bc559e4e3d';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=bc559e4e3d';
import './screens/stats.js?v=bc559e4e3d';
import './screens/home.js?v=bc559e4e3d';
import './screens/dialog.js?v=bc559e4e3d';
import './screens/hub.js?v=bc559e4e3d';
import './screens/cards.js?v=bc559e4e3d';
import './screens/onboarding.js?v=bc559e4e3d';
import './screens/guide.js?v=bc559e4e3d';
import './screens/mictest.js?v=bc559e4e3d';
import './screens/exam.js?v=bc559e4e3d';
import './screens/chips.js?v=bc559e4e3d';
import { state } from './core/store.js?v=bc559e4e3d';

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
