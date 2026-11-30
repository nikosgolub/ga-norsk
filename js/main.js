import { tgInit } from './core/tg.js?v=24a02b0df1';
import { cloudRestore } from './core/store.js?v=24a02b0df1';
import { applyTheme, watchTheme } from './core/theme.js?v=24a02b0df1';
import { importLegacy } from './core/legacy.js?v=24a02b0df1';
import { go, onShow } from './core/router.js?v=24a02b0df1';
import { mountMini } from './features/miniplayer.js?v=24a02b0df1';
import { mountShell } from './core/shell.js?v=24a02b0df1';
import { initBlocks } from './screens/blocks.js?v=24a02b0df1';
import './screens/stats.js?v=24a02b0df1';
import './screens/home.js?v=24a02b0df1';
import './screens/dialog.js?v=24a02b0df1';
import './screens/cards.js?v=24a02b0df1';
import './screens/onboarding.js?v=24a02b0df1';
import './screens/chips.js?v=24a02b0df1';
import { state } from './core/store.js?v=24a02b0df1';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
