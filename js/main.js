import { tgInit } from './core/tg.js?v=906af62f9d';
import { cloudRestore } from './core/store.js?v=906af62f9d';
import { applyTheme, watchTheme } from './core/theme.js?v=906af62f9d';
import { importLegacy } from './core/legacy.js?v=906af62f9d';
import { go, onShow } from './core/router.js?v=906af62f9d';
import { mountMini } from './features/miniplayer.js?v=906af62f9d';
import { mountShell } from './core/shell.js?v=906af62f9d';
import { initBlocks } from './screens/blocks.js?v=906af62f9d';
import './screens/stats.js?v=906af62f9d';
import './screens/home.js?v=906af62f9d';
import './screens/dialog.js?v=906af62f9d';
import './screens/cards.js?v=906af62f9d';
import './screens/onboarding.js?v=906af62f9d';
import './screens/chips.js?v=906af62f9d';
import { state } from './core/store.js?v=906af62f9d';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
