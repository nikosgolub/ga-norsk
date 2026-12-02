// Тост внизу экрана с «Отменить» (ревью 28.11: отмена вместо подтверждений).
let el = null, timer = 0;
export function toast(msg, { action, onAction, ms = 4000 } = {}){
  clearTimeout(timer); if(el) el.remove();
  el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = '<span></span>' + (action ? '<button>' + action + '</button>' : '');
  el.firstChild.textContent = msg;
  if(action) el.querySelector('button').onclick = () => { clearTimeout(timer); el.remove(); el = null; if(onAction) onAction(); };
  document.body.appendChild(el);
  const dock = document.querySelector('#dock'), mini = document.querySelector('.mini');   // не перекрываем плеер
  el.style.bottom = 'calc(' + ((dock ? dock.offsetHeight : (mini ? 76 : 12) + ((document.querySelector('.ftr:not([hidden])') || {}).offsetHeight || 0)) + 12) + 'px + env(safe-area-inset-bottom))';
  // keep ≥16 px of air above a bottom action button on screen (AD 1.12: hint toast vs «Показать перевод»)
  // re-checked while a just-opened card is still sliding in
  const me = el, base = el.style.bottom;
  const air = () => { if(el !== me) return; me.style.bottom = base; const tr = me.getBoundingClientRect();
    for(const b of document.querySelectorAll('#show')){
      const r = b.getBoundingClientRect();
      if(r.height && r.bottom > tr.top - 16 && r.top < innerHeight) me.style.bottom = Math.ceil(innerHeight - r.top + 16) + 'px';
    } };
  air(); requestAnimationFrame(air); setTimeout(air, 250); setTimeout(air, 600);
  timer = setTimeout(() => { if(el){ el.remove(); el = null; } }, ms);
}
export function dismissToast(){ clearTimeout(timer); if(el){ el.remove(); el = null; } }
