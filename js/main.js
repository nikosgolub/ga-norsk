import { tgInit } from './core/tg.js?v=5ec9694a9f';
import { cloudRestore } from './core/store.js?v=5ec9694a9f';
import { applyTheme, watchTheme } from './core/theme.js?v=5ec9694a9f';
import { importLegacy } from './core/legacy.js?v=5ec9694a9f';
import { go, onShow } from './core/router.js?v=5ec9694a9f';
import { mountMini } from './features/miniplayer.js?v=5ec9694a9f';
import { mountShell } from './core/shell.js?v=5ec9694a9f';
import { initBlocks } from './screens/blocks.js?v=5ec9694a9f';
import './screens/home.js?v=5ec9694a9f';
import './screens/dialog.js?v=5ec9694a9f';
import './screens/cards.js?v=5ec9694a9f';
import './screens/onboarding.js?v=5ec9694a9f';
import './screens/chips.js?v=5ec9694a9f';
import { state } from './core/store.js?v=5ec9694a9f';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
