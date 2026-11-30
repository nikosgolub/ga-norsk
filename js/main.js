import { tgInit } from './core/tg.js?v=780281cfb2';
import { cloudRestore } from './core/store.js?v=780281cfb2';
import { applyTheme, watchTheme } from './core/theme.js?v=780281cfb2';
import { importLegacy } from './core/legacy.js?v=780281cfb2';
import { go, onShow, rerender } from './core/router.js?v=780281cfb2';
import { mountMini } from './features/miniplayer.js?v=780281cfb2';
import { mountShell } from './core/shell.js?v=780281cfb2';
import { initBlocks } from './screens/blocks.js?v=780281cfb2';
import './screens/stats.js?v=780281cfb2';
import './screens/home.js?v=780281cfb2';
import './screens/dialog.js?v=780281cfb2';
import './screens/cards.js?v=780281cfb2';
import './screens/onboarding.js?v=780281cfb2';
import './screens/chips.js?v=780281cfb2';
import { state } from './core/store.js?v=780281cfb2';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
