import { tgInit } from './core/tg.js?v=3b93edebbc';
import { cloudRestore } from './core/store.js?v=3b93edebbc';
import { applyTheme, watchTheme } from './core/theme.js?v=3b93edebbc';
import { importLegacy } from './core/legacy.js?v=3b93edebbc';
import { go, onShow } from './core/router.js?v=3b93edebbc';
import { mountMini } from './features/miniplayer.js?v=3b93edebbc';
import { mountShell } from './core/shell.js?v=3b93edebbc';
import { initBlocks } from './screens/blocks.js?v=3b93edebbc';
import './screens/stats.js?v=3b93edebbc';
import './screens/home.js?v=3b93edebbc';
import './screens/dialog.js?v=3b93edebbc';
import './screens/cards.js?v=3b93edebbc';
import './screens/onboarding.js?v=3b93edebbc';
import './screens/chips.js?v=3b93edebbc';
import { state } from './core/store.js?v=3b93edebbc';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
