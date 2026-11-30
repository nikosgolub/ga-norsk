import { tgInit } from './core/tg.js?v=d4fc5269b9';
import { cloudRestore } from './core/store.js?v=d4fc5269b9';
import { applyTheme, watchTheme } from './core/theme.js?v=d4fc5269b9';
import { importLegacy } from './core/legacy.js?v=d4fc5269b9';
import { go, onShow } from './core/router.js?v=d4fc5269b9';
import { mountMini } from './features/miniplayer.js?v=d4fc5269b9';
import { mountShell } from './core/shell.js?v=d4fc5269b9';
import { initBlocks } from './screens/blocks.js?v=d4fc5269b9';
import './screens/stats.js?v=d4fc5269b9';
import './screens/home.js?v=d4fc5269b9';
import './screens/dialog.js?v=d4fc5269b9';
import './screens/cards.js?v=d4fc5269b9';
import './screens/onboarding.js?v=d4fc5269b9';
import './screens/chips.js?v=d4fc5269b9';
import { state } from './core/store.js?v=d4fc5269b9';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
