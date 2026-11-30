import { tgInit } from './core/tg.js?v=2b22f0734f';
import { cloudRestore } from './core/store.js?v=2b22f0734f';
import { applyTheme, watchTheme } from './core/theme.js?v=2b22f0734f';
import { importLegacy } from './core/legacy.js?v=2b22f0734f';
import { go, onShow, rerender } from './core/router.js?v=2b22f0734f';
import { mountMini } from './features/miniplayer.js?v=2b22f0734f';
import { mountShell } from './core/shell.js?v=2b22f0734f';
import { initBlocks } from './screens/blocks.js?v=2b22f0734f';
import './screens/stats.js?v=2b22f0734f';
import './screens/home.js?v=2b22f0734f';
import './screens/dialog.js?v=2b22f0734f';
import './screens/cards.js?v=2b22f0734f';
import './screens/onboarding.js?v=2b22f0734f';
import './screens/chips.js?v=2b22f0734f';
import { state } from './core/store.js?v=2b22f0734f';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
