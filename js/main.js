import { tgInit, TG } from './core/tg.js?v=86500d8477';
import { cloudRestore } from './core/store.js?v=86500d8477';
import { syncRemind } from './features/remind.js?v=86500d8477';
import { applyTheme, watchTheme } from './core/theme.js?v=86500d8477';
import { importLegacy } from './core/legacy.js?v=86500d8477';
import { go, onShow, rerender } from './core/router.js?v=86500d8477';
import { mountMini } from './features/miniplayer.js?v=86500d8477';
import { mountShell } from './core/shell.js?v=86500d8477';
import { watchTypo } from './core/typo.js?v=86500d8477';
import { initBlocks, mountBreakBar } from './screens/blocks.js?v=86500d8477';
import './screens/stats.js?v=86500d8477';
import './screens/home.js?v=86500d8477';
import './screens/dialog.js?v=86500d8477';
import './screens/hub.js?v=86500d8477';
import './screens/cards.js?v=86500d8477';
import './screens/onboarding.js?v=86500d8477';
import './screens/guide.js?v=86500d8477';
import './screens/mictest.js?v=86500d8477';
import './screens/exam.js?v=86500d8477';
import './screens/chips.js?v=86500d8477';
import { setPoly } from './poly/screens.js?v=86500d8477';   // owner-only Polyglot (temporary)
import { state } from './core/store.js?v=86500d8477';

if(window.gaBootOk) window.gaBootOk();   // every module loaded (index.html boot guard)
onShow((name, app) => { mountShell(name); const a = mountMini(name, app), b = mountBreakBar(name); return () => { if(a) a(); if(b) b(); }; });
watchTypo(document.getElementById('app'));
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); initBlocks();
    // exam probe: t.me/ganorsk_app?startapp=mic or ?mic
    const sp = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param;
    if(sp === 'mic' || new URLSearchParams(location.search).has('mic')) go('mictest');
    if((sp === 'poly' || new URLSearchParams(location.search).has('poly')) && !state.poly){ setPoly(true); rerender(); }   // Polyglot gate fallback
    syncRemind(); });

// back to the foreground (e.g. the laptop app was left open): pull what the other device wrote
document.addEventListener('visibilitychange', () => { if(!document.hidden) cloudRestore().then(ch => { if(ch){ applyTheme(); rerender(); } }).catch(() => {}); });
