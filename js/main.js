import { tgInit } from './core/tg.js?v=84146d0739';
import { cloudRestore } from './core/store.js?v=84146d0739';
import { applyTheme, watchTheme } from './core/theme.js?v=84146d0739';
import { importLegacy } from './core/legacy.js?v=84146d0739';
import { go, onShow } from './core/router.js?v=84146d0739';
import { mountMini } from './features/miniplayer.js?v=84146d0739';
import './screens/home.js?v=84146d0739';
import './screens/dialog.js?v=84146d0739';
import './screens/cards.js?v=84146d0739';
import './screens/onboarding.js?v=84146d0739';
import './screens/chips.js?v=84146d0739';
import { state } from './core/store.js?v=84146d0739';

onShow(mountMini);
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); });
