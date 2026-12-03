// Own emoji per word «Свой значок» (design-review/2026-12-01-hub/EMOJI-SPEC.md, owner 1.12): only the person sets them; bound to the
// dictionary form, so «våken» set once shows after every form in every dialogue and on its cards. state.emoji[key] = one grapheme;
// state.emojiRecent = last used, most recent first (max 16). key = dictionary form without en/ei/et/å, lower-case; unknown word → its own form.
import { state, update } from '../core/store.js?v=663ebba108';
import { lookup, clean, base } from './lookup.js?v=663ebba108';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const emKey = n => base(String(n)).toLowerCase();
export const emojiOf = k => (state.emoji && state.emoji[k]) || '';
export const recent = () => (state.emojiRecent || []).slice(0, 16);
const any = () => !!state.emoji && Object.keys(state.emoji).length > 0;

export function setEmoji(k, e){
  update(s => {
    (s.emoji || (s.emoji = {}))[k] = e;
    s.emojiRecent = [e].concat((s.emojiRecent || []).filter(x => x !== e)).slice(0, 16);
  });
  decorate(document);
}
export function removeEmoji(k){ update(s => { if(s.emoji) delete s.emoji[k]; }); decorate(document); }


// dictionary-form key of each token of a line (cached: lookup scans the whole vocabulary)
const CACHE = new Map();
export function keysOf(toks){
  const id = toks.join(' ');
  if(CACHE.has(id)) return CACHE.get(id);
  const ks = toks.map((t, i) => { if(!t) return ''; const h = lookup(toks, i); return h ? emKey(h.e.n) : t; });
  if(CACHE.size > 400) CACHE.clear();
  CACHE.set(id, ks); return ks;
}
// emoji to show after each token ('' = none). A phrase («i dag») gets one emoji, after its last word.
export function emojisFor(toks){
  if(!any()) return toks.map(() => '');
  const ks = keysOf(toks);
  return ks.map((k, i) => (!k || (k.includes(' ') && ks[i + 1] === k) ? '' : emojiOf(k)));
}
const PUNCT = /^(.*?)([.,!?:;…»"')\]–—-]*)$/s;
// a word token with its emoji between the word and the trailing punctuation: «våken☀️!»
// HOW-TO SPEC §4 (owner 2.12, variant В): word + emoji sit in one .pen span with a hand-drawn underline; the stroke shape (.pa/.pb/.pc)
// comes from a stable hash of the dictionary form, so a word always gets the same stroke and neighbours usually differ.
export const penOf = k => { let h = 0; for(const c of String(k)) h = (h * 31 + c.codePointAt(0)) >>> 0; return ['pa', 'pb', 'pc'][h % 3]; };
export const wordHTML = (t, e, k) => { if(!e) return esc(t); const m = PUNCT.exec(t); return '<span class="pen ' + penOf(k || m[1]) + '">' + esc(m[1]) + '<span class="kem" aria-hidden="true">' + esc(e) + '</span></span>' + (m[2] ? '<span class="kp">' + esc(m[2]) + '</span>' : ''); };

// Dialogue text (karaoke .kl > .kw): put the emoji inside each word's span after the letters, so word + emoji never split across lines;
// karaoke timing and taps work on the span index, and clean() drops the emoji from the tapped text. Runs again after every change.
export function decorate(root){
  if(!root) return;
  root.querySelectorAll('.kl[data-k]').forEach(line => {
    const ws = [...line.querySelectorAll('.kw')];
    if(!ws.length) return;
    ws.forEach(w => { if(w.dataset.t === undefined) w.dataset.t = w.textContent; });
    if(!any() && !line.querySelector('.kem')) return;
    const toks = ws.map(w => clean(w.dataset.t)), es = emojisFor(toks), ks = any() ? keysOf(toks) : [];
    ws.forEach((w, j) => { const h = wordHTML(w.dataset.t, es[j], ks[j]); if(w.innerHTML !== h) w.innerHTML = h; });
  });
}
