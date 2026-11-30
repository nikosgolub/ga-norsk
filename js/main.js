import { tgInit } from './core/tg.js?v=bf1b2c32c0';
import { cloudRestore } from './core/store.js?v=bf1b2c32c0';
import { applyTheme, watchTheme } from './core/theme.js?v=bf1b2c32c0';
import { importLegacy } from './core/legacy.js?v=bf1b2c32c0';
import { go, onShow } from './core/router.js?v=bf1b2c32c0';
import { mountMini } from './features/miniplayer.js?v=bf1b2c32c0';
import { mountShell } from './core/shell.js?v=bf1b2c32c0';
import { initBlocks } from './screens/blocks.js?v=bf1b2c32c0';
import './screens/stats.js?v=bf1b2c32c0';
import './screens/home.js?v=bf1b2c32c0';
import './screens/dialog.js?v=bf1b2c32c0';
import './screens/cards.js?v=bf1b2c32c0';
import './screens/onboarding.js?v=bf1b2c32c0';
import './screens/chips.js?v=bf1b2c32c0';
import { state } from './core/store.js?v=bf1b2c32c0';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
