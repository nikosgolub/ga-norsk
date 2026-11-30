import { tgInit } from './core/tg.js?v=8a287022dc';
import { cloudRestore } from './core/store.js?v=8a287022dc';
import { applyTheme, watchTheme } from './core/theme.js?v=8a287022dc';
import { importLegacy } from './core/legacy.js?v=8a287022dc';
import { go, onShow, rerender } from './core/router.js?v=8a287022dc';
import { mountMini } from './features/miniplayer.js?v=8a287022dc';
import { mountShell } from './core/shell.js?v=8a287022dc';
import { initBlocks } from './screens/blocks.js?v=8a287022dc';
import './screens/stats.js?v=8a287022dc';
import './screens/home.js?v=8a287022dc';
import './screens/dialog.js?v=8a287022dc';
import './screens/cards.js?v=8a287022dc';
import './screens/onboarding.js?v=8a287022dc';
import './screens/chips.js?v=8a287022dc';
import { state } from './core/store.js?v=8a287022dc';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
