import { tgInit } from './core/tg.js?v=708fb5b4fd';
import { cloudRestore } from './core/store.js?v=708fb5b4fd';
import { applyTheme, watchTheme } from './core/theme.js?v=708fb5b4fd';
import { importLegacy } from './core/legacy.js?v=708fb5b4fd';
import { go, onShow } from './core/router.js?v=708fb5b4fd';
import { mountMini } from './features/miniplayer.js?v=708fb5b4fd';
import { mountShell } from './core/shell.js?v=708fb5b4fd';
import { initBlocks } from './screens/blocks.js?v=708fb5b4fd';
import './screens/stats.js?v=708fb5b4fd';
import './screens/home.js?v=708fb5b4fd';
import './screens/dialog.js?v=708fb5b4fd';
import './screens/cards.js?v=708fb5b4fd';
import './screens/onboarding.js?v=708fb5b4fd';
import './screens/chips.js?v=708fb5b4fd';
import { state } from './core/store.js?v=708fb5b4fd';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
