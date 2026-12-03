// «Говорить» text (SPEAK-SPEC 1.12, owner: the person speaks ALONE and hears their own voice): the whole dialogue, all lines readable,
// nothing sounds by itself. A tap on a line plays THAT line once (its words fill as they sound) and stops at its end; tap again = replay,
// another line = switch. The last played line keeps a quiet «played» mark. Same markup as the karaoke (.kl/.kw), so emoji and styles apply.
import { decorate } from './emoji.js?v=4f15a8ea5c';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LEAD = 0.05, TAIL = 0.12;   // start a hair before the first word; let the last word ring out

export function speakView({ audio, host, lines, timing, onPlay, onEnd }){   // onEnd(k): the line played to its end (not cut by another tap)
  const spk = {}; lines.forEach(l => { const m = /^([^:]{1,24}):/.exec(l.no); if(m && !(m[1] in spk)) spk[m[1]] = Math.min(Object.keys(spk).length + 1, 3); });
  const span = k => { const w = timing && timing.l[k] && timing.l[k].w; return w && w.length ? [w[0][1], w[w.length - 1][2]] : null; };
  host.innerHTML = lines.map((l, k) => {
    const m = /^([^:]{1,24}):\s*(.*)$/.exec(l.no);
    const words = timing && timing.l[k] && timing.l[k].w.length ? timing.l[k].w.map(w => w[0]) : (m ? m[2] : l.no).split(/\s+/);
    return '<div class="kl' + (span(k) ? '' : ' nosnd') + '" data-k="' + k + '" role="button" tabindex="0" aria-label="' + esc((m ? m[2] : l.no)) + '"><div class="kl-body">' + (m ? '<span class="kl-who s' + spk[m[1]] + '">' + esc(m[1]) + '</span>' : '') +
      '<p class="kl-no" lang="nb"><span class="kln">' + words.map((w, j) => '<span class="kw" data-j="' + j + '">' + esc(w) + '</span>').join(' ') + '</span></p>' +
      '<p class="kl-tr">' + esc(l.tr || '') + '</p></div></div>';
  }).join('');
  decorate(host);
  host.classList.add('spv');
  const els = [...host.querySelectorAll('.kl')];
  let cur = -1, raf = 0, end = 0, starting = false;

  const clear = el => el.querySelectorAll('.kw').forEach(s => { s.classList.remove('now', 'done'); s.style.removeProperty('--p'); });
  function stop(){
    cancelAnimationFrame(raf); raf = 0;
    if(!audio.paused) audio.pause();
    if(els[cur]){ els[cur].classList.remove('on'); clear(els[cur]); }
  }
  function frame(){
    const t = audio.currentTime, el = els[cur];
    if(!el){ raf = 0; return; }
    if(t >= end || (audio.paused && !starting)){ const k = cur, full = t >= end; stop(); if(full && onEnd) onEnd(k); return; }   // the line is over (or something else paused the audio)
    const ws = timing.l[cur].w, spans = el.querySelectorAll('.kw');
    for(let j = 0; j < ws.length; j++){
      const s = spans[j]; if(!s) break; const [, a, b] = ws[j];
      if(t >= b){ s.classList.remove('now'); s.classList.add('done'); s.style.removeProperty('--p'); }
      else if(t >= a){ s.classList.add('now'); s.style.setProperty('--p', Math.min(100, (t - a) / Math.max(0.05, b - a) * 100).toFixed(1) + '%'); }
    }
    raf = requestAnimationFrame(frame);
  }
  function play(k){
    const sp = span(k); if(!sp) return;
    stop();
    els.forEach(e => e.classList.toggle('played', e === els[k]));
    cur = k; end = sp[1] + TAIL; els[k].classList.add('on');
    audio.loop = false;                                      // never run on into the next line
    audio.currentTime = Math.max(0, sp[0] - LEAD);
    starting = true;
    audio.play().then(() => { starting = false; }).catch(() => { starting = false; els[k].classList.remove('on'); });
    raf = requestAnimationFrame(frame);
    if(onPlay) onPlay(k);
  }
  const onClick = e => { const l = e.target.closest('.kl'); if(l) play(+l.dataset.k); };
  const onKey = e => { if((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('kl')){ e.preventDefault(); play(+e.target.dataset.k); } };
  host.addEventListener('click', onClick); host.addEventListener('keydown', onKey);
  return { play, stop, dispose(){ stop(); audio.loop = true; host.removeEventListener('click', onClick); host.removeEventListener('keydown', onKey); host.classList.remove('spv'); } };
}
