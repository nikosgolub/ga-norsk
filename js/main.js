import { tgInit } from './core/tg.js?v=5d1ad9b7fb';
import { cloudRestore } from './core/store.js?v=5d1ad9b7fb';
import { applyTheme, watchTheme } from './core/theme.js?v=5d1ad9b7fb';
import { importLegacy } from './core/legacy.js?v=5d1ad9b7fb';
import { go, onShow, rerender } from './core/router.js?v=5d1ad9b7fb';
import { mountMini } from './features/miniplayer.js?v=5d1ad9b7fb';
import { mountShell } from './core/shell.js?v=5d1ad9b7fb';
import { initBlocks } from './screens/blocks.js?v=5d1ad9b7fb';
import './screens/stats.js?v=5d1ad9b7fb';
import './screens/home.js?v=5d1ad9b7fb';
import './screens/dialog.js?v=5d1ad9b7fb';
import './screens/cards.js?v=5d1ad9b7fb';
import './screens/onboarding.js?v=5d1ad9b7fb';
import './screens/chips.js?v=5d1ad9b7fb';
import { state } from './core/store.js?v=5d1ad9b7fb';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
