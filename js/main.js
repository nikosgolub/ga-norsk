import { tgInit } from './core/tg.js?v=bf31cb8531';
import { cloudRestore } from './core/store.js?v=bf31cb8531';
import { applyTheme, watchTheme } from './core/theme.js?v=bf31cb8531';
import { importLegacy } from './core/legacy.js?v=bf31cb8531';
import { go, onShow, rerender } from './core/router.js?v=bf31cb8531';
import { mountMini } from './features/miniplayer.js?v=bf31cb8531';
import { mountShell } from './core/shell.js?v=bf31cb8531';
import { initBlocks } from './screens/blocks.js?v=bf31cb8531';
import './screens/stats.js?v=bf31cb8531';
import './screens/home.js?v=bf31cb8531';
import './screens/dialog.js?v=bf31cb8531';
import './screens/cards.js?v=bf31cb8531';
import './screens/onboarding.js?v=bf31cb8531';
import './screens/chips.js?v=bf31cb8531';
import { state } from './core/store.js?v=bf31cb8531';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
