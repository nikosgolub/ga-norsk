import { tgInit } from './core/tg.js?v=e940e0df2e';
import { cloudRestore } from './core/store.js?v=e940e0df2e';
import { applyTheme, watchTheme } from './core/theme.js?v=e940e0df2e';
import { importLegacy } from './core/legacy.js?v=e940e0df2e';
import { go, onShow } from './core/router.js?v=e940e0df2e';
import { mountMini } from './features/miniplayer.js?v=e940e0df2e';
import { mountShell } from './core/shell.js?v=e940e0df2e';
import { initBlocks } from './screens/blocks.js?v=e940e0df2e';
import './screens/stats.js?v=e940e0df2e';
import './screens/home.js?v=e940e0df2e';
import './screens/dialog.js?v=e940e0df2e';
import './screens/cards.js?v=e940e0df2e';
import './screens/onboarding.js?v=e940e0df2e';
import './screens/chips.js?v=e940e0df2e';
import { state } from './core/store.js?v=e940e0df2e';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
