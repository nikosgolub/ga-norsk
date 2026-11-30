import { tgInit } from './core/tg.js?v=a9f8e23f0e';
import { cloudRestore } from './core/store.js?v=a9f8e23f0e';
import { applyTheme, watchTheme } from './core/theme.js?v=a9f8e23f0e';
import { importLegacy } from './core/legacy.js?v=a9f8e23f0e';
import { go, onShow } from './core/router.js?v=a9f8e23f0e';
import { mountMini } from './features/miniplayer.js?v=a9f8e23f0e';
import { mountShell } from './core/shell.js?v=a9f8e23f0e';
import { initBlocks } from './screens/blocks.js?v=a9f8e23f0e';
import './screens/stats.js?v=a9f8e23f0e';
import './screens/home.js?v=a9f8e23f0e';
import './screens/dialog.js?v=a9f8e23f0e';
import './screens/cards.js?v=a9f8e23f0e';
import './screens/onboarding.js?v=a9f8e23f0e';
import './screens/chips.js?v=a9f8e23f0e';
import { state } from './core/store.js?v=a9f8e23f0e';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
