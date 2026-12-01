import { tgInit } from './core/tg.js?v=1ebfba5c2a';
import { cloudRestore } from './core/store.js?v=1ebfba5c2a';
import { applyTheme, watchTheme } from './core/theme.js?v=1ebfba5c2a';
import { importLegacy } from './core/legacy.js?v=1ebfba5c2a';
import { go, onShow, rerender } from './core/router.js?v=1ebfba5c2a';
import { mountMini } from './features/miniplayer.js?v=1ebfba5c2a';
import { mountShell } from './core/shell.js?v=1ebfba5c2a';
import { watchTypo } from './core/typo.js?v=1ebfba5c2a';
import { initBlocks } from './screens/blocks.js?v=1ebfba5c2a';
import './screens/stats.js?v=1ebfba5c2a';
import './screens/home.js?v=1ebfba5c2a';
import './screens/dialog.js?v=1ebfba5c2a';
import './screens/cards.js?v=1ebfba5c2a';
import './screens/onboarding.js?v=1ebfba5c2a';
import './screens/chips.js?v=1ebfba5c2a';
import { state } from './core/store.js?v=1ebfba5c2a';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
