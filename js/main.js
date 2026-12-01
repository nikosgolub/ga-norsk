import { tgInit, TG } from './core/tg.js?v=a129b6407f';
import { cloudRestore } from './core/store.js?v=a129b6407f';
import { applyTheme, watchTheme } from './core/theme.js?v=a129b6407f';
import { importLegacy } from './core/legacy.js?v=a129b6407f';
import { go, onShow, rerender } from './core/router.js?v=a129b6407f';
import { mountMini } from './features/miniplayer.js?v=a129b6407f';
import { mountShell } from './core/shell.js?v=a129b6407f';
import { watchTypo } from './core/typo.js?v=a129b6407f';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=a129b6407f';
import './screens/stats.js?v=a129b6407f';
import './screens/home.js?v=a129b6407f';
import './screens/dialog.js?v=a129b6407f';
import './screens/hub.js?v=a129b6407f';
import './screens/cards.js?v=a129b6407f';
import './screens/onboarding.js?v=a129b6407f';
import './screens/mictest.js?v=a129b6407f';
import './screens/exam.js?v=a129b6407f';
import './screens/chips.js?v=a129b6407f';
import { state } from './core/store.js?v=a129b6407f';

onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks();
    // exam probe: t.me/ganorsk_app?startapp=mic or ?mic
    const sp = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param;
    if(sp === 'mic' || new URLSearchParams(location.search).has('mic')) go('mictest'); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
