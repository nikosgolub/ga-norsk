import { tgInit } from './core/tg.js?v=de06836192';
import { cloudRestore } from './core/store.js?v=de06836192';
import { applyTheme, watchTheme } from './core/theme.js?v=de06836192';
import { importLegacy } from './core/legacy.js?v=de06836192';
import { go, onShow, rerender } from './core/router.js?v=de06836192';
import { mountMini } from './features/miniplayer.js?v=de06836192';
import { mountShell } from './core/shell.js?v=de06836192';
import { initBlocks } from './screens/blocks.js?v=de06836192';
import './screens/stats.js?v=de06836192';
import './screens/home.js?v=de06836192';
import './screens/dialog.js?v=de06836192';
import './screens/cards.js?v=de06836192';
import './screens/onboarding.js?v=de06836192';
import './screens/chips.js?v=de06836192';
import { state } from './core/store.js?v=de06836192';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
