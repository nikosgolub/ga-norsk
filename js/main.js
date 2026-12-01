import { tgInit } from './core/tg.js?v=a526d074f6';
import { cloudRestore } from './core/store.js?v=a526d074f6';
import { applyTheme, watchTheme } from './core/theme.js?v=a526d074f6';
import { importLegacy } from './core/legacy.js?v=a526d074f6';
import { go, onShow, rerender } from './core/router.js?v=a526d074f6';
import { mountMini } from './features/miniplayer.js?v=a526d074f6';
import { mountShell } from './core/shell.js?v=a526d074f6';
import { watchTypo } from './core/typo.js?v=a526d074f6';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=a526d074f6';
import './screens/stats.js?v=a526d074f6';
import './screens/home.js?v=a526d074f6';
import './screens/dialog.js?v=a526d074f6';
import './screens/hub.js?v=a526d074f6';
import './screens/cards.js?v=a526d074f6';
import './screens/onboarding.js?v=a526d074f6';
import './screens/chips.js?v=a526d074f6';
import { state } from './core/store.js?v=a526d074f6';

onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
