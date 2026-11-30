import { tgInit } from './core/tg.js?v=ea12f0db4c';
import { cloudRestore } from './core/store.js?v=ea12f0db4c';
import { applyTheme, watchTheme } from './core/theme.js?v=ea12f0db4c';
import { importLegacy } from './core/legacy.js?v=ea12f0db4c';
import { go, onShow } from './core/router.js?v=ea12f0db4c';
import { mountMini } from './features/miniplayer.js?v=ea12f0db4c';
import { mountShell } from './core/shell.js?v=ea12f0db4c';
import { initBlocks } from './screens/blocks.js?v=ea12f0db4c';
import './screens/stats.js?v=ea12f0db4c';
import './screens/home.js?v=ea12f0db4c';
import './screens/dialog.js?v=ea12f0db4c';
import './screens/cards.js?v=ea12f0db4c';
import './screens/onboarding.js?v=ea12f0db4c';
import './screens/chips.js?v=ea12f0db4c';
import { state } from './core/store.js?v=ea12f0db4c';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
