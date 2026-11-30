// Караоке: подсветка по реальным меткам слов (audio/NNnor.json), requestAnimationFrame от audio.currentTime.
// Механика Apple Music: текущая реплика в фокусе, слово заливается по ходу, автопрокрутка с паузой при ручной прокрутке.
const LEAD = 0.12;   // реплика становится текущей чуть раньше первого слова

export function karaoke({ audio, host, scroller, lines, timing, onSeek, onWord, heard = [], onHeard, focus = false }){
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const starts = lines.map((l, k) => (timing && timing.l[k] && timing.l[k].w.length) ? timing.l[k].s : null);
  const spk = {}; lines.forEach(l => { const m = /^([^:]{1,24}):/.exec(l.no); if(m && !(m[1] in spk)) spk[m[1]] = Math.min(Object.keys(spk).length + 1, 3); });   // speaker order → chip color (ROUND-9 §17)
  host.innerHTML = lines.map((l, k) => {
    const m = /^([^:]{1,24}):\s*(.*)$/.exec(l.no);
    const words = timing && timing.l[k] && timing.l[k].w.length ? timing.l[k].w.map(w => w[0]) : (m ? m[2] : l.no).split(/\s+/);
    return '<div class="kl" data-k="' + k + '"><div class="kl-body">' + (m ? '<span class="kl-who s' + spk[m[1]] + '">' + esc(m[1]) + '</span>' : '') +
      '<p class="kl-no" lang="nb">' + words.map((w, j) => '<span class="kw" data-j="' + j + '">' + esc(w) + '</span>').join(' ') + '</p>' +
      '<p class="kl-tr">' + esc(l.tr || '') + '</p></div>' +
      (onHeard ? '<button class="kl-ear" data-ear="' + k + '" aria-pressed="' + heard.includes(k) + '" aria-label="Слышу эту реплику целиком"><i></i></button>' : '') + '</div>';
  }).join('');
  const els = Array.from(host.querySelectorAll('.kl'));
  const reduced = (() => { try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } })();
  host.classList.toggle('focus', !!focus);
  let cur = -1, lastWord = -1, raf = 0, userScrollUntil = 0, programmatic = 0;

  host.addEventListener('click', e => {
    const ear = e.target.closest('.kl-ear');
    if(ear){ const k = +ear.dataset.ear; ear.setAttribute('aria-pressed', ear.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); onHeard(k); return; }
    const w = e.target.closest('.kw'), line = e.target.closest('.kl');
    if(!line) return;
    const k = +line.dataset.k;
    if(w && onWord){ onWord(w.textContent, k); return; }
    if(starts[k] !== null) onSeek(Math.max(0, starts[k] - LEAD));
  });
  // Focus mode (FOCUS.md): distance d from the current line → blur(min(1.2 + d·1.3, 6)px) and opacity max(.95 − d·.2, .3); farther than 6 lines = fixed class
  function applyFocus(){
    if(!focus) return;
    els.forEach((el, i) => {
      const d = cur < 0 ? 3 : Math.abs(i - cur);
      if(d === 0){ el.classList.remove('far'); el.style.removeProperty('--b'); el.style.removeProperty('--o'); }
      else if(d > 6){ if(!el.classList.contains('far')){ el.classList.add('far'); el.style.removeProperty('--b'); el.style.removeProperty('--o'); } }
      else { el.classList.remove('far'); el.style.setProperty('--b', Math.min(1.2 + d * 1.3, 6).toFixed(2) + 'px'); el.style.setProperty('--o', Math.max(0.95 - d * 0.2, 0.3).toFixed(2)); }
      el.classList.toggle('near', d <= 6);
    });
  }
  applyFocus();
  scroller.addEventListener('touchstart', () => { userScrollUntil = performance.now() + 3000; }, { passive: true });   // цель не движется под пальцем
  scroller.addEventListener('scroll', () => { if(!programmatic) userScrollUntil = performance.now() + 3000; }, { passive: true });

  function center(smooth){
    const el = els[cur]; if(!el) return;
    const target = el.offsetTop - scroller.clientHeight * (focus ? 0.38 : 0.3);
    programmatic++;
    scroller.scrollTo({ top: Math.max(0, target), behavior: smooth && !reduced ? 'smooth' : 'auto' });
    setTimeout(() => { programmatic = Math.max(0, programmatic - 1); }, smooth ? 600 : 60);
  }
  function lineAt(t){
    let k = -1;
    for(let i = 0; i < starts.length; i++){ if(starts[i] !== null && starts[i] - LEAD <= t) k = i; else if(starts[i] !== null) break; }
    return k;
  }
  // Smooth clock: iOS reports audio.currentTime in coarse steps (~100–250 ms). Between reports we extrapolate by wall time × playbackRate,
  // stay monotonic, never run ahead of the last report by more than one step, and resync on seek/rate/pause/loop wrap.
  let lastCT = -1, baseT = 0, wallT = 0, lastEst = -1;
  const resetClock = () => { lastCT = -1; lastEst = -1; };
  ['seeked', 'seeking', 'ratechange', 'pause', 'play', 'ended'].forEach(e => audio.addEventListener(e, resetClock));
  function clock(){
    const ct = audio.currentTime, now = performance.now();
    if(ct !== lastCT){ lastCT = ct; baseT = ct; wallT = now; }
    if(audio.paused || audio.ended){ lastEst = ct; return ct; }
    let est = baseT + (now - wallT) / 1000 * (audio.playbackRate || 1);
    if(est > ct + 0.3) est = ct + 0.3;                         // cap: one coarse step at most
    if(lastEst >= 0 && est < lastEst && lastEst - est < 0.6) est = lastEst;   // monotonic, except a seek / loop wrap
    if(est < ct) est = ct;
    lastEst = est; return est;
  }
  let freeNow = false;
  function frame(){
    const t = clock();
    if(focus){ const f = performance.now() < userScrollUntil; if(f !== freeNow){ freeNow = f; host.classList.toggle('free', f); } }   // manual scroll: all lines sharp for 3 s
    const k = timing ? lineAt(t) : -1;
    if(k !== cur){
      if(els[cur]) els[cur].classList.remove('on');
      cur = k; lastWord = -1;
      if(els[cur]){ els[cur].classList.add('on'); if(performance.now() >= userScrollUntil) center(true); }
      applyFocus();
      els.forEach((el, i) => {
        el.classList.toggle('past', cur >= 0 && i < cur);
        if(i === cur) return;
        const done = i < cur;                       // прошлые реплики — залиты целиком, будущие — пустые
        el.querySelectorAll('.kw').forEach(s => { s.classList.toggle('done', done); s.classList.remove('now'); s.style.removeProperty('--p'); s.dataset.s = done ? '1' : '0'; });
      });
    }
    if(cur >= 0){
      const ws = timing.l[cur].w, spans = els[cur].querySelectorAll('.kw');
      for(let j = 0; j < ws.length; j++){
        const s = spans[j]; if(!s) break;
        const [, a, b] = ws[j];
        if(t >= b){ if(s.dataset.s !== '1'){ s.dataset.s = '1'; s.style.removeProperty('--p'); s.classList.add('done'); } }
        else if(t >= a){ s.dataset.s = '0'; s.classList.remove('done'); s.classList.add('now'); s.style.setProperty('--p', Math.min(100, Math.max(0, (t - a) / Math.max(0.05, b - a) * 100)).toFixed(2) + '%'); }
        else if(s.dataset.s !== '0' || s.classList.contains('done') || s.classList.contains('now')){ s.dataset.s = '0'; s.classList.remove('done', 'now'); s.style.removeProperty('--p'); }
      }
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { dispose(){ cancelAnimationFrame(raf); }, current: () => cur };
}
