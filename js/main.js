import { tgInit } from './core/tg.js?v=90e85df3be';
import { cloudRestore } from './core/store.js?v=90e85df3be';
import { applyTheme, watchTheme } from './core/theme.js?v=90e85df3be';
import { importLegacy } from './core/legacy.js?v=90e85df3be';
import { go, onShow, rerender } from './core/router.js?v=90e85df3be';
import { mountMini } from './features/miniplayer.js?v=90e85df3be';
import { mountShell } from './core/shell.js?v=90e85df3be';
import { initBlocks } from './screens/blocks.js?v=90e85df3be';
import './screens/stats.js?v=90e85df3be';
import './screens/home.js?v=90e85df3be';
import './screens/dialog.js?v=90e85df3be';
import './screens/cards.js?v=90e85df3be';
import './screens/onboarding.js?v=90e85df3be';
import './screens/chips.js?v=90e85df3be';
import { state } from './core/store.js?v=90e85df3be';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
