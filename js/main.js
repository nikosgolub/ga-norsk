import { tgInit } from './core/tg.js?v=38eb9ca2d6';
import { cloudRestore } from './core/store.js?v=38eb9ca2d6';
import { applyTheme, watchTheme } from './core/theme.js?v=38eb9ca2d6';
import { importLegacy } from './core/legacy.js?v=38eb9ca2d6';
import { go, onShow } from './core/router.js?v=38eb9ca2d6';
import { mountMini } from './features/miniplayer.js?v=38eb9ca2d6';
import { mountShell } from './core/shell.js?v=38eb9ca2d6';
import { initBlocks } from './screens/blocks.js?v=38eb9ca2d6';
import './screens/stats.js?v=38eb9ca2d6';
import './screens/home.js?v=38eb9ca2d6';
import './screens/dialog.js?v=38eb9ca2d6';
import './screens/cards.js?v=38eb9ca2d6';
import './screens/onboarding.js?v=38eb9ca2d6';
import './screens/chips.js?v=38eb9ca2d6';
import { state } from './core/store.js?v=38eb9ca2d6';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
