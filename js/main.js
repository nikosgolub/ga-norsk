import { tgInit } from './core/tg.js?v=d91ad8f586';
import { cloudRestore } from './core/store.js?v=d91ad8f586';
import { applyTheme, watchTheme } from './core/theme.js?v=d91ad8f586';
import { importLegacy } from './core/legacy.js?v=d91ad8f586';
import { go, onShow, rerender } from './core/router.js?v=d91ad8f586';
import { mountMini } from './features/miniplayer.js?v=d91ad8f586';
import { mountShell } from './core/shell.js?v=d91ad8f586';
import { watchTypo } from './core/typo.js?v=d91ad8f586';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=d91ad8f586';
import './screens/stats.js?v=d91ad8f586';
import './screens/home.js?v=d91ad8f586';
import './screens/dialog.js?v=d91ad8f586';
import './screens/hub.js?v=d91ad8f586';
import './screens/cards.js?v=d91ad8f586';
import './screens/onboarding.js?v=d91ad8f586';
import './screens/chips.js?v=d91ad8f586';
import { state } from './core/store.js?v=d91ad8f586';

onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
