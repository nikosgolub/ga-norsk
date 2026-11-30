import { tgInit } from './core/tg.js?v=cf7b968e01';
import { cloudRestore } from './core/store.js?v=cf7b968e01';
import { applyTheme, watchTheme } from './core/theme.js?v=cf7b968e01';
import { importLegacy } from './core/legacy.js?v=cf7b968e01';
import { go, onShow, rerender } from './core/router.js?v=cf7b968e01';
import { mountMini } from './features/miniplayer.js?v=cf7b968e01';
import { mountShell } from './core/shell.js?v=cf7b968e01';
import { initBlocks } from './screens/blocks.js?v=cf7b968e01';
import './screens/stats.js?v=cf7b968e01';
import './screens/home.js?v=cf7b968e01';
import './screens/dialog.js?v=cf7b968e01';
import './screens/cards.js?v=cf7b968e01';
import './screens/onboarding.js?v=cf7b968e01';
import './screens/chips.js?v=cf7b968e01';
import { state } from './core/store.js?v=cf7b968e01';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
