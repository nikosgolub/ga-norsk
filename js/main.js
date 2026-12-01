import { tgInit } from './core/tg.js?v=500a5aa76c';
import { cloudRestore } from './core/store.js?v=500a5aa76c';
import { applyTheme, watchTheme } from './core/theme.js?v=500a5aa76c';
import { importLegacy } from './core/legacy.js?v=500a5aa76c';
import { go, onShow, rerender } from './core/router.js?v=500a5aa76c';
import { mountMini } from './features/miniplayer.js?v=500a5aa76c';
import { mountShell } from './core/shell.js?v=500a5aa76c';
import { initBlocks } from './screens/blocks.js?v=500a5aa76c';
import './screens/stats.js?v=500a5aa76c';
import './screens/home.js?v=500a5aa76c';
import './screens/dialog.js?v=500a5aa76c';
import './screens/cards.js?v=500a5aa76c';
import './screens/onboarding.js?v=500a5aa76c';
import './screens/chips.js?v=500a5aa76c';
import { state } from './core/store.js?v=500a5aa76c';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
