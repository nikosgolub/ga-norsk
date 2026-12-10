import { state, update } from './store.js?v=019a72dc6c';
import { tgScheme, TG, inTelegram } from './tg.js?v=019a72dc6c';
export function applyTheme(){
  const light = (state.theme === 'auto' ? tgScheme() : state.theme) === 'light';   // Telegram colorScheme by default, the Home toggle overrides
  document.documentElement.classList.toggle('theme-light', light);
  const m = document.querySelector('meta[name=theme-color]');
  if(m) m.content = light ? '#F4F2EE' : '#141414';
  try{ if(TG && TG.initData){ TG.setHeaderColor(light ? '#F4F2EE' : '#141414'); TG.setBackgroundColor(light ? '#F4F2EE' : '#141414'); } }catch(e){}
}
export const toggleTheme = () => {
  const light = document.documentElement.classList.contains('theme-light');
  update(s => { s.theme = light ? 'dark' : 'light'; });
  applyTheme();
};

// Live theme: follow the system/Telegram scheme while the app is open, but only when the preference is «auto» (a manual Home toggle wins).
export function watchTheme(){
  const onChange = () => { if(state.theme === 'auto') applyTheme(); };
  if(inTelegram){ try{ TG.onEvent('themeChanged', onChange); }catch(e){} }
  else { try{ const mq = matchMedia('(prefers-color-scheme: light)'); mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange); }catch(e){} }
}
