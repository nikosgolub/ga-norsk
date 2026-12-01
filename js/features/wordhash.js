// Word audio file names (WORD-AUDIO SPEC 1.12): the same FNV-1a pair as make-audio.py snd_hash(), on the lowercased word
// without surrounding punctuation. tools/word-list.mjs uses these too, so a new mp3 in audio/w/ needs no code change.
export const wordText = s => String(s || '').replace(/\s+/g, ' ').trim().replace(/^[^\p{L}0-9]+|[^\p{L}0-9]+$/gu, '').toLowerCase();
const fnv = (s, seed) => { let h = seed >>> 0; for(const b of new TextEncoder().encode(s)){ h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h; };
export const wordHash = t => fnv(t, 0x811C9DC5).toString(16).padStart(8, '0') + fnv(t, 0x7F4A7C15).toString(16).padStart(8, '0');
