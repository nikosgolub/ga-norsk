import { tgInit } from './core/tg.js?v=527d6b0a84';
import { cloudRestore } from './core/store.js?v=527d6b0a84';
import { applyTheme, watchTheme } from './core/theme.js?v=527d6b0a84';
import { importLegacy } from './core/legacy.js?v=527d6b0a84';
import { go, onShow, rerender } from './core/router.js?v=527d6b0a84';
import { mountMini } from './features/miniplayer.js?v=527d6b0a84';
import { mountShell } from './core/shell.js?v=527d6b0a84';
import { watchTypo } from './core/typo.js?v=527d6b0a84';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=527d6b0a84';
import './screens/stats.js?v=527d6b0a84';
import './screens/home.js?v=527d6b0a84';
import './screens/dialog.js?v=527d6b0a84';
import './screens/cards.js?v=527d6b0a84';
import './screens/onboarding.js?v=527d6b0a84';
import './screens/chips.js?v=527d6b0a84';
import { state } from './core/store.js?v=527d6b0a84';

onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
