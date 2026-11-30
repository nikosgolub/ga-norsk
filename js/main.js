import { tgInit } from './core/tg.js?v=a87198ce0d';
import { cloudRestore } from './core/store.js?v=a87198ce0d';
import { applyTheme, watchTheme } from './core/theme.js?v=a87198ce0d';
import { importLegacy } from './core/legacy.js?v=a87198ce0d';
import { go, onShow } from './core/router.js?v=a87198ce0d';
import { mountMini } from './features/miniplayer.js?v=a87198ce0d';
import { mountShell } from './core/shell.js?v=a87198ce0d';
import { initBlocks } from './screens/blocks.js?v=a87198ce0d';
import './screens/stats.js?v=a87198ce0d';
import './screens/home.js?v=a87198ce0d';
import './screens/dialog.js?v=a87198ce0d';
import './screens/cards.js?v=a87198ce0d';
import './screens/onboarding.js?v=a87198ce0d';
import './screens/chips.js?v=a87198ce0d';
import { state } from './core/store.js?v=a87198ce0d';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
