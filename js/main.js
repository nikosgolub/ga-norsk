import { tgInit } from './core/tg.js?v=8a58d5f290';
import { cloudRestore } from './core/store.js?v=8a58d5f290';
import { applyTheme, watchTheme } from './core/theme.js?v=8a58d5f290';
import { importLegacy } from './core/legacy.js?v=8a58d5f290';
import { go, onShow, rerender } from './core/router.js?v=8a58d5f290';
import { mountMini } from './features/miniplayer.js?v=8a58d5f290';
import { mountShell } from './core/shell.js?v=8a58d5f290';
import { watchTypo } from './core/typo.js?v=8a58d5f290';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=8a58d5f290';
import './screens/stats.js?v=8a58d5f290';
import './screens/home.js?v=8a58d5f290';
import './screens/dialog.js?v=8a58d5f290';
import './screens/cards.js?v=8a58d5f290';
import './screens/onboarding.js?v=8a58d5f290';
import './screens/chips.js?v=8a58d5f290';
import { state } from './core/store.js?v=8a58d5f290';

onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
