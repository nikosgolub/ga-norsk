import { tgInit } from './core/tg.js?v=c1f9da6b74';
import { cloudRestore } from './core/store.js?v=c1f9da6b74';
import { applyTheme, watchTheme } from './core/theme.js?v=c1f9da6b74';
import { importLegacy } from './core/legacy.js?v=c1f9da6b74';
import { go, onShow } from './core/router.js?v=c1f9da6b74';
import { mountMini } from './features/miniplayer.js?v=c1f9da6b74';
import { mountShell } from './core/shell.js?v=c1f9da6b74';
import { initBlocks } from './screens/blocks.js?v=c1f9da6b74';
import './screens/stats.js?v=c1f9da6b74';
import './screens/home.js?v=c1f9da6b74';
import './screens/dialog.js?v=c1f9da6b74';
import './screens/cards.js?v=c1f9da6b74';
import './screens/onboarding.js?v=c1f9da6b74';
import './screens/chips.js?v=c1f9da6b74';
import { state } from './core/store.js?v=c1f9da6b74';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });
