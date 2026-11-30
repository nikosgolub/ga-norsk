import { tgInit } from './core/tg.js?v=f7223e7494';
import { cloudRestore } from './core/store.js?v=f7223e7494';
import { applyTheme, watchTheme } from './core/theme.js?v=f7223e7494';
import { importLegacy } from './core/legacy.js?v=f7223e7494';
import { go, onShow, rerender } from './core/router.js?v=f7223e7494';
import { mountMini } from './features/miniplayer.js?v=f7223e7494';
import { mountShell } from './core/shell.js?v=f7223e7494';
import { initBlocks } from './screens/blocks.js?v=f7223e7494';
import './screens/stats.js?v=f7223e7494';
import './screens/home.js?v=f7223e7494';
import './screens/dialog.js?v=f7223e7494';
import './screens/cards.js?v=f7223e7494';
import './screens/onboarding.js?v=f7223e7494';
import './screens/chips.js?v=f7223e7494';
import { state } from './core/store.js?v=f7223e7494';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
