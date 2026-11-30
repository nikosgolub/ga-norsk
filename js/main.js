import { tgInit } from './core/tg.js?v=e4265fc2c3';
import { cloudRestore } from './core/store.js?v=e4265fc2c3';
import { applyTheme, watchTheme } from './core/theme.js?v=e4265fc2c3';
import { importLegacy } from './core/legacy.js?v=e4265fc2c3';
import { go, onShow } from './core/router.js?v=e4265fc2c3';
import { mountMini } from './features/miniplayer.js?v=e4265fc2c3';
import { mountShell } from './core/shell.js?v=e4265fc2c3';
import './screens/home.js?v=e4265fc2c3';
import './screens/dialog.js?v=e4265fc2c3';
import './screens/cards.js?v=e4265fc2c3';
import './screens/onboarding.js?v=e4265fc2c3';
import './screens/chips.js?v=e4265fc2c3';
import { state } from './core/store.js?v=e4265fc2c3';

onShow((name, app) => { mountShell(name); return mountMini(name, app); });
tgInit();
applyTheme(); watchTheme();
cloudRestore().catch(() => false)
  .then(() => importLegacy().catch(() => false))
  .then(() => { applyTheme(); go('home'); if(!state.onboarded) go('onboarding'); });
