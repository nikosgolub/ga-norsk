// Own emoji per word «Свой значок» (design-review/2026-12-01-hub/EMOJI-SPEC.md, owner 1.12): only the person sets them; bound to the
// dictionary form, so «våken» set once shows after every form in every dialogue and on its cards. state.emoji[key] = one grapheme;
// state.emojiRecent = last used, most recent first (max 12). key = dictionary form without en/ei/et/å, lower-case; unknown word → its own form.
import { state, update } from '../core/store.js?v=58cc5ad2cc';
import { lookup, clean, base } from './lookup.js?v=58cc5ad2cc';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const emKey = n => base(String(n)).toLowerCase();
export const emojiOf = k => (state.emoji && state.emoji[k]) || '';
export const recent = () => (state.emojiRecent || []).slice(0, 12);
const any = () => !!state.emoji && Object.keys(state.emoji).length > 0;

export function setEmoji(k, e){
  update(s => {
    (s.emoji || (s.emoji = {}))[k] = e;
    s.emojiRecent = [e].concat((s.emojiRecent || []).filter(x => x !== e)).slice(0, 12);
  });
  decorate(document);
}
export function removeEmoji(k){ update(s => { if(s.emoji) delete s.emoji[k]; }); decorate(document); }

// first emoji grapheme of what was typed on the system keyboard, or '' (letters, digits, punctuation are rejected)
export function firstEmoji(t){
  const segs = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(String(t))].map(x => x.segment) : Array.from(String(t));
  return segs.find(g => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) && !/^[\p{L}\p{N}]/u.test(g)) || '';
}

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
export const wordHTML = (t, e) => { if(!e) return esc(t); const m = PUNCT.exec(t); return esc(m[1]) + '<span class="kem" aria-hidden="true">' + esc(e) + '</span>' + (m[2] ? '<span class="kp">' + esc(m[2]) + '</span>' : ''); };

// Dialogue text (karaoke .kl > .kw): put the emoji inside each word's span after the letters, so word + emoji never split across lines;
// karaoke timing and taps work on the span index, and clean() drops the emoji from the tapped text. Runs again after every change.
export function decorate(root){
  if(!root) return;
  root.querySelectorAll('.kl[data-k]').forEach(line => {
    const ws = [...line.querySelectorAll('.kw')];
    if(!ws.length) return;
    ws.forEach(w => { if(w.dataset.t === undefined) w.dataset.t = w.textContent; });
    if(!any() && !line.querySelector('.kem')) return;
    const es = emojisFor(ws.map(w => clean(w.dataset.t)));
    ws.forEach((w, j) => { const h = wordHTML(w.dataset.t, es[j]); if(w.innerHTML !== h) w.innerHTML = h; });
  });
}
