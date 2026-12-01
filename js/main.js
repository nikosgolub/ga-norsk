import { tgInit } from './core/tg.js?v=f053d7c168';
import { cloudRestore } from './core/store.js?v=f053d7c168';
import { applyTheme, watchTheme } from './core/theme.js?v=f053d7c168';
import { importLegacy } from './core/legacy.js?v=f053d7c168';
import { go, onShow, rerender } from './core/router.js?v=f053d7c168';
import { mountMini } from './features/miniplayer.js?v=f053d7c168';
import { mountShell } from './core/shell.js?v=f053d7c168';
import { initBlocks } from './screens/blocks.js?v=f053d7c168';
import './screens/stats.js?v=f053d7c168';
import './screens/home.js?v=f053d7c168';
import './screens/dialog.js?v=f053d7c168';
import './screens/cards.js?v=f053d7c168';
import './screens/onboarding.js?v=f053d7c168';
import './screens/chips.js?v=f053d7c168';
import { state } from './core/store.js?v=f053d7c168';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
