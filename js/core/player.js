// Аудио-синглтон: звук живёт вне экрана — «Назад» его не гасит, на главной и в карточках остаётся мини-плеер.
// Остановка — только по паузе или при смене диалога (ревью 28.11, правка 2).
import { DIALOGS } from '../data/dialogs.js?v=14e1cf6a3a';
import { cover } from '../data/covers.js?v=14e1cf6a3a';
import { L } from './i18n.js?v=14e1cf6a3a';
import { state } from './store.js?v=14e1cf6a3a';
import { trackAudio } from './clock.js?v=14e1cf6a3a';
import { daySec } from './path.js?v=14e1cf6a3a';
import { dnum, nbTitleRaw } from '../screens/path.js?v=14e1cf6a3a';
import { remaining, blk, ensureBlocks, isLongAfter, BLOCKS_PER_DAY } from './blocks.js?v=14e1cf6a3a';
import { update } from './store.js?v=14e1cf6a3a';
import { setMediaSession } from '../features/mediasession.js?v=14e1cf6a3a';

let P = null;
const subs = new Set();
const notify = () => subs.forEach(f => { try{ f(); }catch(e){} });
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const current = () => P;
window.__gaAudio = () => (P ? P.audio : null);   // test hook (tools/tests)
export const playing = () => !!P && !P.audio.paused;

export function load(i, mode){
  if(P && P.i === i){ if(mode) setMode(mode); return P; }
  unload();
  const d = DIALOGS[i];
  const audio = new Audio('audio/' + d.file);
  audio.preload = 'metadata';
  audio.loop = true;                       // по методу цикл всегда включён («волна за волной»)
  audio.playbackRate = 1;   // owner 2.12: always the speaker's own speed
  P = { i, id: d.id, audio, mode: mode || 'listen' };
  P.clock = trackAudio(audio, d.id, () => (P && P.mode === 'listen' ? 'l' : P && P.mode === 'speak' ? null : 'f'));   // Говорить: the reference line is not counted, the session button is (SPEAK-SPEC §4)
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
export function setMode(m){ if(!P || P.mode === m) return; P.clock.flush(); P.mode = m; notify(); }
export const toggle = () => { if(P) P.audio.paused ? P.audio.play().catch(() => {}) : P.audio.pause(); };
export const pending = () => (P ? P.clock.pending() : 0);
export const liveDaySec = () => daySec() + pending();

// Block end is detected from the audio clock (not from a JS timer) so it works with the screen locked: fade 3 s, pause, mark pendingEnd.
function blockTick(){
  if(!P || P.audio.paused || P.mode === 'speak' || blk().done >= BLOCKS_PER_DAY) return;
  const rem = remaining(P.clock.pending());
  if(rem > 0){ if(rem <= 3) P.audio.volume = Math.max(0, rem / 3); return; }
  if(blk().pendingEnd) return;
  P.clock.flush(); P.audio.pause(); P.audio.volume = 1;
  endBlock();
}
// the study block is over: the break screen follows (screens/blocks.js); also called by the «Говорить» session timer
export function endBlock(){ update(s => { const b = ensureBlocks(s); b.done += 1; b.cur = 0; b.pendingEnd = true; b.breakLong = isLongAfter(b.done); }); }
