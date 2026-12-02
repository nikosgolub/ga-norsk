// Telegram WebApp: тема, safe area, haptics. Вне Telegram — всё no-op.
export const TG = (typeof window !== 'undefined' && window.Telegram && window.Telegram.WebApp) || null;

export function tgInit(){
  if(!TG) return;
  try{ TG.ready(); TG.expand(); }catch(e){}
  try{
    const mob = /^(ios|android)/.test(String(TG.platform || ''));
    if(mob && TG.isVersionAtLeast && TG.isVersionAtLeast('8.0') && TG.requestFullscreen) TG.requestFullscreen();
  }catch(e){}
  const apply = () => {
    const top = (TG.contentSafeAreaInset && TG.contentSafeAreaInset.top || 0) + (TG.safeAreaInset && TG.safeAreaInset.top || 0);
    // inside Telegram: its controls' bottom + 8 once (insets are not added to any other minimum); outside Telegram CSS falls back to max(48px, env())
    if(TG.initData) document.documentElement.style.setProperty('--top-gap', (top > 0 ? top + 8 : 16) + 'px');
    document.documentElement.style.setProperty('--tg-top', top + 'px');
    document.documentElement.style.setProperty('--tg-bottom', ((TG.safeAreaInset && TG.safeAreaInset.bottom) || 0) + 'px');
  };
  apply();
  try{ TG.onEvent('safeAreaChanged', apply); TG.onEvent('contentSafeAreaChanged', apply); TG.onEvent('fullscreenChanged', apply); }catch(e){}
}
// В обычном браузере SDK тоже создаёт объект (версия 6.0, без initData) — настоящим считаем только Mini App.
export const inTelegram = !!(TG && TG.initData);
export const hasCloud = !!(inTelegram && TG.isVersionAtLeast && TG.isVersionAtLeast('6.9') && TG.CloudStorage);
export const tgScheme = () => (inTelegram && TG.colorScheme) || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

let lastBuzz = { k: '', at: 0 };
export function buzz(kind){
  const H = TG && TG.HapticFeedback, now = Date.now(), feel = kind === 'win' || kind === 'err' || kind === 'select' ? kind : 'light';
  if(lastBuzz.k === feel && now - lastBuzz.at < 250) return;   // pointerdown haptic + the click handler's own buzz = one tick (tap/ok feel the same)
  lastBuzz = { k: feel, at: now };
  try{
    if(H){
      if(kind === 'win') H.notificationOccurred('success');
      else if(kind === 'err') H.notificationOccurred('error');
      else if(kind === 'select') H.selectionChanged();
      else H.impactOccurred('light');
    } else if(navigator.vibrate){ navigator.vibrate(kind === 'win' ? [50, 50, 50] : 12); }
  }catch(e){}
}

// Нативная «Назад» Telegram есть с 6.1 — тогда свою кнопку скрываем (одна кнопка «Назад», ревью 28.11).
export const nativeBack = !!(inTelegram && TG.BackButton && TG.isVersionAtLeast && TG.isVersionAtLeast('6.1'));
if(nativeBack) document.documentElement.classList.add('tg-native');
// Свайп вниз сворачивает Mini App — на экране с прокруткой текста мешает (7.7+).
export function swipes(on){ try{ if(inTelegram && TG.isVersionAtLeast('7.7')) on ? TG.enableVerticalSwipes() : TG.disableVerticalSwipes(); }catch(e){} }

// Press feedback (owner 2.12 via AD): iOS WebKit applies :active on touch only when the page listens to touchstart;
// haptics land with the finger (pointerdown), not on click.
const TAP = '#play,.play,.mini-pp,.sndc,.wc-snd,.btn,.ex-mic,.pop-main', SEL = '.pill-rate,#trk';
if(typeof document !== 'undefined'){
  document.addEventListener('touchstart', () => {}, { passive: true });
  document.addEventListener('pointerdown', e => {
    const t = e.target && e.target.closest ? e.target : null; if(!t) return;
    const s = t.closest(SEL); if(s){ buzz('select'); return; }
    const b = t.closest(TAP); if(b && !b.disabled) buzz('tap');
  }, { passive: true, capture: true });
}
