import { tgInit } from './core/tg.js?v=967e72747e';
import { cloudRestore } from './core/store.js?v=967e72747e';
import { applyTheme, watchTheme } from './core/theme.js?v=967e72747e';
import { importLegacy } from './core/legacy.js?v=967e72747e';
import { go, onShow, rerender } from './core/router.js?v=967e72747e';
import { mountMini } from './features/miniplayer.js?v=967e72747e';
import { mountShell } from './core/shell.js?v=967e72747e';
import { initBlocks } from './screens/blocks.js?v=967e72747e';
import './screens/stats.js?v=967e72747e';
import './screens/home.js?v=967e72747e';
import './screens/dialog.js?v=967e72747e';
import './screens/cards.js?v=967e72747e';
import './screens/onboarding.js?v=967e72747e';
import './screens/chips.js?v=967e72747e';
import { state } from './core/store.js?v=967e72747e';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
