import { tgInit } from './core/tg.js?v=7b82fa1397';
import { cloudRestore } from './core/store.js?v=7b82fa1397';
import { applyTheme, watchTheme } from './core/theme.js?v=7b82fa1397';
import { importLegacy } from './core/legacy.js?v=7b82fa1397';
import { go, onShow } from './core/router.js?v=7b82fa1397';
import { mountMini } from './features/miniplayer.js?v=7b82fa1397';
import { mountShell } from './core/shell.js?v=7b82fa1397';
import { initBlocks } from './screens/blocks.js?v=7b82fa1397';
import './screens/stats.js?v=7b82fa1397';
import './screens/home.js?v=7b82fa1397';
import './screens/dialog.js?v=7b82fa1397';
import './screens/cards.js?v=7b82fa1397';
import './screens/onboarding.js?v=7b82fa1397';
import './screens/chips.js?v=7b82fa1397';
import { state } from './core/store.js?v=7b82fa1397';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
