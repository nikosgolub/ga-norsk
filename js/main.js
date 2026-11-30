import { tgInit } from './core/tg.js?v=5ee8de4610';
import { cloudRestore } from './core/store.js?v=5ee8de4610';
import { applyTheme, watchTheme } from './core/theme.js?v=5ee8de4610';
import { importLegacy } from './core/legacy.js?v=5ee8de4610';
import { go, onShow } from './core/router.js?v=5ee8de4610';
import { mountMini } from './features/miniplayer.js?v=5ee8de4610';
import { mountShell } from './core/shell.js?v=5ee8de4610';
import { initBlocks } from './screens/blocks.js?v=5ee8de4610';
import './screens/stats.js?v=5ee8de4610';
import './screens/home.js?v=5ee8de4610';
import './screens/dialog.js?v=5ee8de4610';
import './screens/cards.js?v=5ee8de4610';
import './screens/onboarding.js?v=5ee8de4610';
import './screens/chips.js?v=5ee8de4610';
import { state } from './core/store.js?v=5ee8de4610';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
