import { tgInit } from './core/tg.js?v=887d7edf7d';
import { cloudRestore } from './core/store.js?v=887d7edf7d';
import { applyTheme, watchTheme } from './core/theme.js?v=887d7edf7d';
import { importLegacy } from './core/legacy.js?v=887d7edf7d';
import { go, onShow } from './core/router.js?v=887d7edf7d';
import { mountMini } from './features/miniplayer.js?v=887d7edf7d';
import { mountShell } from './core/shell.js?v=887d7edf7d';
import { initBlocks } from './screens/blocks.js?v=887d7edf7d';
import './screens/stats.js?v=887d7edf7d';
import './screens/home.js?v=887d7edf7d';
import './screens/dialog.js?v=887d7edf7d';
import './screens/cards.js?v=887d7edf7d';
import './screens/onboarding.js?v=887d7edf7d';
import './screens/chips.js?v=887d7edf7d';
import { state } from './core/store.js?v=887d7edf7d';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
