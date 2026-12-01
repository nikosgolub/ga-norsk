import { tgInit } from './core/tg.js?v=f56104016a';
import { cloudRestore } from './core/store.js?v=f56104016a';
import { applyTheme, watchTheme } from './core/theme.js?v=f56104016a';
import { importLegacy } from './core/legacy.js?v=f56104016a';
import { go, onShow, rerender } from './core/router.js?v=f56104016a';
import { mountMini } from './features/miniplayer.js?v=f56104016a';
import { mountShell } from './core/shell.js?v=f56104016a';
import { initBlocks } from './screens/blocks.js?v=f56104016a';
import './screens/stats.js?v=f56104016a';
import './screens/home.js?v=f56104016a';
import './screens/dialog.js?v=f56104016a';
import './screens/cards.js?v=f56104016a';
import './screens/onboarding.js?v=f56104016a';
import './screens/chips.js?v=f56104016a';
import { state } from './core/store.js?v=f56104016a';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
