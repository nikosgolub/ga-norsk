// Аудио-синглтон: звук живёт вне экрана — «Назад» его не гасит, на главной и в карточках остаётся мини-плеер.
// Остановка — только по паузе или при смене диалога (ревью 28.11, правка 2).
import { DIALOGS } from '../data/dialogs.js?v=4f15a8ea5c';
import { cover } from '../data/covers.js?v=4f15a8ea5c';
import { L } from './i18n.js?v=4f15a8ea5c';
import { state } from './store.js?v=4f15a8ea5c';
import { trackAudio } from './clock.js?v=4f15a8ea5c';
import { daySec } from './path.js?v=4f15a8ea5c';
import { dnum, nbTitleRaw } from '../screens/path.js?v=4f15a8ea5c';
import { remaining, blk, ensureBlocks, isLongAfter, BLOCKS_PER_DAY } from './blocks.js?v=4f15a8ea5c';
import { update } from './store.js?v=4f15a8ea5c';
import { setMediaSession } from '../features/mediasession.js?v=4f15a8ea5c';

let P = null;
const subs = new Set();
const notify = () => subs.forEach(f => { try{ f(); }catch(e){} });
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const current = () => P;
window.__gaAudio = () => (P ? P.audio : null);   // test hook (tools/tests)
export const playing = () => !!P && !P.audio.paused;

export function load(i, mode){
  if(P && P.i === i){ if(mode) setMode(mode); return P; }
  unload(); breakEnd(false);
  const d = DIALOGS[i];
  const audio = new Audio('audio/' + d.file);
  audio.preload = 'metadata';
  audio.loop = true;                       // по методу цикл всегда включён («волна за волной»)
  audio.playbackRate = 1;   // owner 2.12: always the speaker's own speed
  P = { i, id: d.id, audio, mode: mode || 'listen' };
  P.clock = trackAudio(audio, d.id, () => (!P || P.audio !== audio ? null : P.mode === 'listen' ? 'l' : P.mode === 'speak' ? null : 'f'));   // Говорить: the reference line is not counted, the session button is (SPEAK-SPEC §4)
  P.off = setMediaSession(audio, { title: nbTitleRaw(d), artist: 'Gå! · ' + dnum(i), cover: cover(d.id) });
  ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata', 'error'].forEach(e => audio.addEventListener(e, notify));
  audio.addEventListener('timeupdate', blockTick);
  notify();
  return P;
}
export function unload(){
  if(!P) return;
  const old = P; P = null;
  old.clock.dispose(); old.audio.pause(); old.audio.removeAttribute('src'); old.audio.load(); old.off();
  notify();
}
// ── Home critique A1 (AD 3.12): the block end is heard. The cue plays in the SAME audio element (it may play with the screen locked, a new one
// may not), the dialogue clock is detached first so the cue never counts. The element then stays loaded and paused, so the lock screen shows
// «Перерыв · m:ss» (updated every 15 s) instead of a dialogue that went silent. Test hook: window.__gaCue (last cue list).
export const CHIME = 'audio/ui/chime.wav';
let B = null;                                  // { audio, iv, title } while a break owns the media session
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export function endCue(srcs){
  window.__gaCue = srcs;
  if(!P) return Promise.resolve();
  const old = P;
  old.clock.dispose(); P = null; old.off(); notify();   // dispose while P still says the mode: a flush after P = null would book the time as Follow
  const a = old.audio; a.pause(); a.loop = false; a.volume = 1;
  B = { audio: a, iv: 0 };
  return new Promise(res => {
    let k = 0, t = 0;
    const next = () => { clearTimeout(t); if(k >= srcs.length || !B || B.audio !== a){ a.onended = null; return res(); }
      a.src = srcs[k++]; t = setTimeout(next, 4000); a.onended = next; a.play().catch(next); };
    next();
  });
}
// the break runs: keep the lock-screen entry alive with the countdown; ends by itself when the break is over (chime if the app is in front)
export function breakSession(){
  if(!('mediaSession' in navigator) && !B) return;
  const set = () => {
    const left = blk().breakUntil - Date.now();
    if(!blk().breakUntil){ breakEnd(false); return; }
    if(left <= 0){ breakEnd(true); return; }
    const title = L('Перерыв · ', 'Break · ') + mmss(left);
    if(B && B.title === title) return;
    if(B) B.title = title;
    try{ navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Gå!', album: 'Gå!' }); navigator.mediaSession.playbackState = 'paused'; }catch(e){}
  };
  if(!B) B = { audio: null, iv: 0 };
  clearInterval(B.iv); B.title = ''; set();
  if(!B) return;                               // the break was already over (app reopened after it): set() closed the session
  B.iv = setInterval(() => { const l = blk().breakUntil - Date.now(); if(l <= 0 || Math.ceil(l / 1000) % 15 === 0) set(); }, 1000);
}
export function breakEnd(chime){
  if(!B) return;
  const b = B; B = null;
  clearInterval(b.iv);
  if(b.audio){ b.audio.onended = null; b.audio.pause(); b.audio.removeAttribute('src'); b.audio.load(); }
  try{ navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }catch(e){}
  if(chime && !document.hidden){ window.__gaChime = (window.__gaChime || 0) + 1; try{ new Audio(CHIME).play().catch(() => {}); }catch(e){} }
}
export function setMode(m){ if(!P || P.mode === m) return; P.clock.flush(); P.mode = m; notify(); }
export const toggle = () => { if(P) P.audio.paused ? P.audio.play().catch(() => {}) : P.audio.pause(); };
export const pending = () => (P ? P.clock.pending() : 0);
export const liveDaySec = () => daySec() + pending();

// Block end is detected from the audio clock (not from a JS timer) so it works with the screen locked: fade 3 s, pause, mark pendingEnd.
function blockTick(){
  if(!P || P.audio.paused || P.mode === 'speak' || blk().done >= BLOCKS_PER_DAY) return;
  const lt = blk().longLater;   // A2: the long-break offer closed with ✕ comes back after 5 more minutes of listening
  if(lt != null && !blk().pendingEnd && blk().cur + P.clock.pending() >= lt){ P.clock.flush(); P.audio.pause(); update(s => { const b = ensureBlocks(s); b.longLater = null; b.breakLong = true; b.pendingEnd = true; }); return; }
  const rem = remaining(P.clock.pending());
  if(rem > 0){ if(rem <= 3) P.audio.volume = Math.max(0, rem / 3); return; }
  if(blk().pendingEnd) return;
  P.clock.flush(); P.audio.pause(); P.audio.volume = 1;
  endBlock();
}
// the study block is over: the break screen follows (screens/blocks.js); also called by the «Говорить» session timer
export function endBlock(){ update(s => { const b = ensureBlocks(s); b.done += 1; b.cur = 0; b.pendingEnd = true; b.breakLong = isLongAfter(b.done); }); }
