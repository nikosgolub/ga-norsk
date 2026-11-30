// Confetti fireworks (canvas, no libs; AD 2026-11-30-breaks). confetti(false) = 5 bursts (1.5 h), confetti(true) = 9 bursts (3 h goal).
// Palette only: #7D7AFF #F2A2F0 #F2F29A #F4F2EE. No-op with prefers-reduced-motion; the canvas removes itself when the particles are gone.
const COL = ['#7D7AFF', '#F2A2F0', '#F2F29A', '#F4F2EE'];
export function confetti(big){
  try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), DPR = Math.min(window.devicePixelRatio || 1, 2);
  let W = innerWidth, H = innerHeight, P = [], raf = 0, alive = true; const T = [];
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:200';
  cv.setAttribute('aria-hidden', 'true'); cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  document.body.appendChild(cv);
  const burst = (x, y, n) => { for(let i = 0; i < n; i++){ const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
    P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, g: .16 + Math.random() * .08, w: 5 + Math.random() * 6, h: 3 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: COL[(Math.random() * COL.length) | 0], round: Math.random() < .3, life: 1, d: .008 + Math.random() * .008 }); } };
  const end = () => { alive = false; T.forEach(clearTimeout); cancelAnimationFrame(raf); cv.remove(); };
  let pending = 0;
  let last = 0;
  const step = ts => {                                           // time-based: same look at any frame rate
    const k = last ? Math.min(3, (ts - last) / 16.67) : 1; last = ts;
    cx.clearRect(0, 0, W, H);
    for(let i = P.length - 1; i >= 0; i--){
      const p = P[i], f = Math.pow(.985, k); p.vx *= f; p.vy = p.vy * f + p.g * k; p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k; p.life -= p.d * k;
      if(p.life <= 0 || p.y > H + 20){ P.splice(i, 1); continue; }
      cx.save(); cx.globalAlpha = Math.min(1, p.life * 1.6); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      if(p.round){ cx.beginPath(); cx.arc(0, 0, p.w / 2, 0, 7); cx.fill(); } else cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cx.restore();
    }
    if(!alive) return;
    if(P.length || pending > 0) raf = requestAnimationFrame(step); else end();
  };
  const seq = big ? [[.2, .3, 0], [.8, .25, 300], [.5, .18, 600], [.15, .5, 900], [.85, .45, 1200], [.5, .4, 1500], [.3, .2, 1800], [.7, .35, 2100], [.5, .15, 2400]]
                  : [[.25, .35, 0], [.78, .3, 380], [.5, .2, 760], [.18, .5, 1150], [.85, .45, 1500]];
  pending = seq.length;
  seq.forEach(b => T.push(setTimeout(() => { pending--; if(alive) burst(W * b[0], H * b[1], big ? 95 : 70); }, b[2])));
  raf = requestAnimationFrame(step);
  return end;
}
