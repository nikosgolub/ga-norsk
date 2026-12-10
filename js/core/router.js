// Мини-роутер: стек экранов, кнопка «Назад» Telegram, рендер в #app.
import { TG } from './tg.js?v=019a72dc6c';
const screens = {};
const stack = [];
let current = null, cleanup = null, hook = null, hookCleanup = null, guard = null, backTrap = null;
// backTrap() → true swallows «Назад» (in-page confirm, e.g. during the exam take); reset on every screen change
export const trapBack = fn => { backTrap = fn; };
// overlayBack() → true: an open popup (features/popup.js) handles «Назад» first; survives screen changes, cleared by the popup itself
let overlayBack = null;
export const setOverlayBack = fn => { overlayBack = fn; syncBack(); };
// guard(name, params) → [name, params] or null (= stay, e.g. a popup opened instead): lets a feature redirect a screen (after the 3 h goal «dialog» → «rest», DAY-DONE-SCREEN.md)
export const setGuard = fn => { guard = fn; };
const gate = (name, params) => guard ? guard(name, params) : [name, params];
export const onShow = fn => { hook = fn; };
function runCleanup(){ backTrap = null; if(cleanup){ try{ cleanup(); }catch(e){} cleanup = null; } if(hookCleanup){ try{ hookCleanup(); }catch(e){} hookCleanup = null; } }

export const register = (name, fn) => { screens[name] = fn; };
export function go(name, params = {}, { replace = false } = {}){
  const g = gate(name, params); if(!g) return; [name, params] = g;
  runCleanup();
  if(replace) stack.pop();
  stack.push({ name, params });
  show();
}
export function goRoot(name, params = {}){ const g = gate(name, params); if(!g) return; [name, params] = g; runCleanup(); stack.length = 0; stack.push({ name, params }); show(); }
export function back(){
  if(overlayBack && overlayBack()) return;
  if(backTrap && backTrap()) return;
  if(stack.length < 2) return;
  runCleanup();
  stack.pop(); show();
}
export const rerender = () => show();
export const screenName = () => current ? current.name : '';
export const prev = () => stack[stack.length - 2] || null;   // the screen under the current one (e.g. «Готово» returns to the hub only if it is there)
function show(){
  const top = stack[stack.length - 1];
  if(!top) return;
  runCleanup();
  current = top;
  const app = document.getElementById('app');
  app.innerHTML = '';
  const r = screens[top.name](app, top.params);
  cleanup = typeof r === 'function' ? r : null;
  if(hook){ const h = hook(top.name, app); hookCleanup = typeof h === 'function' ? h : null; }
  scrollTo(0, 0);
  syncBack();
}
export function syncBack(){ if(TG && TG.initData && TG.BackButton){ try{ stack.length > 1 || overlayBack ? TG.BackButton.show() : TG.BackButton.hide(); }catch(e){} } }
if(TG && TG.initData && TG.BackButton){ try{ TG.BackButton.onClick(back); }catch(e){} }
