import { tgInit } from './core/tg.js?v=137847f58c';
import { cloudRestore } from './core/store.js?v=137847f58c';
import { applyTheme, watchTheme } from './core/theme.js?v=137847f58c';
import { importLegacy } from './core/legacy.js?v=137847f58c';
import { go, onShow } from './core/router.js?v=137847f58c';
import { mountMini } from './features/miniplayer.js?v=137847f58c';
import { mountShell } from './core/shell.js?v=137847f58c';
import { initBlocks } from './screens/blocks.js?v=137847f58c';
import './screens/stats.js?v=137847f58c';
import './screens/home.js?v=137847f58c';
import './screens/dialog.js?v=137847f58c';
import './screens/cards.js?v=137847f58c';
import './screens/onboarding.js?v=137847f58c';
import './screens/chips.js?v=137847f58c';
import { state } from './core/store.js?v=137847f58c';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
