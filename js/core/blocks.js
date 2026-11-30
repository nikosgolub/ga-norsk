// Study blocks (AD BLOCKS.md): 30 min of ACTIVE time + 5 min break; after blocks 3 and 6 a 20 min break. The day goal (3 h) = 6 blocks.
// Block seconds come from the same active-time clock as the day ring (core/clock.js → path.addTime), so paused time and breaks never count.
// Test overrides live in state.blocks (len, breakShortMs, breakLongMs) and are not exposed in the UI.
import { state } from './store.js?v=24a02b0df1';

export const BLOCKS_PER_DAY = 6;
export const dkey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
export const freshBlocks = () => ({ day: dkey(), done: 0, cur: 0, breakUntil: 0, breakLong: false, pendingEnd: false, skips: 0 });
// Unfinished progress lives until the end of the app's day; a new day starts at block 1.
export function ensureBlocks(s){
  if(!s.blocks || s.blocks.day !== dkey()){ const keep = s.blocks || {}; s.blocks = Object.assign(freshBlocks(), keep.len ? { len: keep.len } : {}, keep.breakShortMs ? { breakShortMs: keep.breakShortMs, breakLongMs: keep.breakLongMs } : {}); }
  return s.blocks;
}
export const blockLen = () => (state.blocks && state.blocks.len) || 1800;
export const blk = () => ensureBlocks(state);
export const number = () => blk().done + 1;                           // current block, 1-based
export const isLongAfter = n => n % 3 === 0;                           // break after block n
export const breakMs = long => (long ? (blk().breakLongMs || 20 * 60000) : (blk().breakShortMs || 5 * 60000));
export const remaining = (pending = 0) => Math.max(0, blockLen() - blk().cur - pending);
export const fracCur = (pending = 0) => Math.min(1, (blk().cur + pending) / blockLen());
export const minLeft = sec => Math.max(1, Math.ceil(sec / 60));
