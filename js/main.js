import { tgInit } from './core/tg.js?v=f3c2f7d307';
import { cloudRestore } from './core/store.js?v=f3c2f7d307';
import { applyTheme, watchTheme } from './core/theme.js?v=f3c2f7d307';
import { importLegacy } from './core/legacy.js?v=f3c2f7d307';
import { go, onShow } from './core/router.js?v=f3c2f7d307';
import { mountMini } from './features/miniplayer.js?v=f3c2f7d307';
import { mountShell } from './core/shell.js?v=f3c2f7d307';
import { initBlocks } from './screens/blocks.js?v=f3c2f7d307';
import './screens/stats.js?v=f3c2f7d307';
import './screens/home.js?v=f3c2f7d307';
import './screens/dialog.js?v=f3c2f7d307';
import './screens/cards.js?v=f3c2f7d307';
import './screens/onboarding.js?v=f3c2f7d307';
import './screens/chips.js?v=f3c2f7d307';
import { state } from './core/store.js?v=f3c2f7d307';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
