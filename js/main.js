import { tgInit } from './core/tg.js?v=a2458a7272';
import { cloudRestore } from './core/store.js?v=a2458a7272';
import { applyTheme, watchTheme } from './core/theme.js?v=a2458a7272';
import { importLegacy } from './core/legacy.js?v=a2458a7272';
import { go, onShow, rerender } from './core/router.js?v=a2458a7272';
import { mountMini } from './features/miniplayer.js?v=a2458a7272';
import { mountShell } from './core/shell.js?v=a2458a7272';
import { initBlocks } from './screens/blocks.js?v=a2458a7272';
import './screens/stats.js?v=a2458a7272';
import './screens/home.js?v=a2458a7272';
import './screens/dialog.js?v=a2458a7272';
import './screens/cards.js?v=a2458a7272';
import './screens/onboarding.js?v=a2458a7272';
import './screens/chips.js?v=a2458a7272';
import { state } from './core/store.js?v=a2458a7272';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
