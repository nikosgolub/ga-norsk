import { tgInit } from './core/tg.js?v=1d4eb5ddf6';
import { cloudRestore } from './core/store.js?v=1d4eb5ddf6';
import { applyTheme, watchTheme } from './core/theme.js?v=1d4eb5ddf6';
import { importLegacy } from './core/legacy.js?v=1d4eb5ddf6';
import { go, onShow } from './core/router.js?v=1d4eb5ddf6';
import { mountMini } from './features/miniplayer.js?v=1d4eb5ddf6';
import { mountShell } from './core/shell.js?v=1d4eb5ddf6';
import { initBlocks } from './screens/blocks.js?v=1d4eb5ddf6';
import './screens/stats.js?v=1d4eb5ddf6';
import './screens/home.js?v=1d4eb5ddf6';
import './screens/dialog.js?v=1d4eb5ddf6';
import './screens/cards.js?v=1d4eb5ddf6';
import './screens/onboarding.js?v=1d4eb5ddf6';
import './screens/chips.js?v=1d4eb5ddf6';
import { state } from './core/store.js?v=1d4eb5ddf6';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
