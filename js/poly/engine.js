// Polyglot engine (owner-only, temporary — plans/2026-12-13-polyglot.md, AD SPEC design-review/2026-12-13-polyglot).
// Ported from legacy-v1: chip pool with form decoys (FORM_OF), equal word orders (time phrase front + V2 ↔ end), V2 hint.
import { LESSONS, FORM_OF, PROPER, FINITE, SUBJ_ALL, TIME_EXPR } from './data.js?v=bb2d237af6';
import { state, update } from '../core/store.js?v=bb2d237af6';
import { dstr } from '../core/path.js?v=bb2d237af6';
import { wordHash } from '../features/wordhash.js?v=bb2d237af6';
import * as P from '../core/player.js?v=bb2d237af6';
import { stopContext } from '../features/ctxaudio.js?v=bb2d237af6';
import { stopWord } from '../features/wordaudio.js?v=bb2d237af6';

export { LESSONS };
const PROP = new Set(PROPER), FIN = new Set(FINITE), SUBJ = new Set(SUBJ_ALL);
export const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const normalize = s => String(s).trim().toLowerCase().replace(/[?!,.]/g, '').replace(/\s+/g, ' ').trim();

// ── progress: state.pg = { d: { 'l.p': [phrase idx solved] }, t: { day: sec }, last: [l, p] } ──
export const pg = () => state.pg || { d: {}, t: {} };
export const doneOf = (l, p) => new Set((pg().d || {})[l + '.' + p] || []);
export const partN = (l, p) => LESSONS[l].parts[p].q.length;
export const partDone = (l, p) => Math.min(doneOf(l, p).size, partN(l, p));
export const lessonN = l => LESSONS[l].parts.reduce((a, x) => a + x.q.length, 0);
export const lessonDone = l => LESSONS[l].parts.reduce((a, x, p) => a + partDone(l, p), 0);
export const lessonPct = l => Math.floor(lessonDone(l) / lessonN(l) * 100);
export const lessonsComplete = () => LESSONS.filter((x, l) => lessonDone(l) >= lessonN(l)).length;
export const nextPart = l => { for(let p = 0; p < LESSONS[l].parts.length; p++) if(partDone(l, p) < partN(l, p)) return p; return -1; };
// the lesson the Home card points to: last opened if unfinished, else the first unfinished one in order (free order, no locks)
export function curLesson(){
  const last = pg().last;
  if(last && LESSONS[last[0]] && nextPart(last[0]) >= 0) return last[0];
  for(let l = 0; l < LESSONS.length; l++) if(nextPart(l) >= 0) return l;
  return 0;
}
export function markDone(l, p, i){ update(s => { const g = s.pg || (s.pg = { d: {}, t: {} }); const k = l + '.' + p, a = (g.d || (g.d = {}))[k] || (g.d[k] = []); if(a.indexOf(i) < 0) a.push(i); g.last = [l, p]; }); }
export function setLast(l, p){ update(s => { (s.pg || (s.pg = { d: {}, t: {} })).last = [l, p]; }); }
export function addSec(sec){ if(sec <= 0) return; update(s => { const g = s.pg || (s.pg = { d: {}, t: {} }), t = g.t || (g.t = {}), k = dstr(); t[k] = (t[k] || 0) + sec; }); }
export const secSince = from => { let t = 0; const g = pg().t || {}; for(const k in g) if(k >= from) t += g[k]; return t; };

// ── titles ──
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const partShort = t => cap(String(t).split(' — ').pop().trim());
export const coverOf = l => 'img/l/L' + String(l + 1).padStart(2, '0') + '.webp';

// ── chips ──
export function sentenceWords(no){
  const w = String(no).replace(/[?!,.]/g, '').split(/\s+/).filter(Boolean);
  if(w.length && !PROP.has(w[0])) w[0] = w[0].charAt(0).toLowerCase() + w[0].slice(1);
  return w;
}
const SUF = ['en', 'et', 'ene', 'na', 'a'];
const nounPair = (a, b) => (a.startsWith(b) && SUF.indexOf(a.slice(b.length)) >= 0) || (b.startsWith(a) && SUF.indexOf(b.slice(a.length)) >= 0);
// Grammar words per lesson (AD build1 review: the pink marker = the lesson's own grammar only, max 2). Decoys go to these words first.
const W = s => new Set(s.split(' '));
const KEY = [
  (w, i) => !(i > 0 && w[i - 1] === 'i') && (FIN.has(w[i]) || /(er|et|te|de)$/.test(w[i]) && !!FORM_OF[w[i]]),                            // 0 basic verbs: the finite verb
  W('hva hvem hvor når hvorfor hvordan hvilken hvilket hvilke meg deg ham henne oss dere dem'),            // 1 question words + object pronouns
  W('er var være vært blir ble'),                                                                         // 2 å være
  (w, i) => /^(en|ei|et)$/.test(w[i]) || !!(FORM_OF[w[i]] && FORM_OF[w[i]].some(a => nounPair(a, w[i]))),   // 3 articles + definite nouns
  W('min mi mitt mine din di ditt dine hans hennes sin si sitt sine vår vårt våre deres'),                // 4 possessives
  (w, i) => /^(mer|mest|enn|bedre|best|verre|verst|større|størst|eldre|eldst|yngre|yngst|færre|færrest|mindre|minst)$/.test(w[i]) || w[i].length > 4 && /(ere|este|est)$/.test(w[i]),   // 5 comparison
  W('mange mye få lite litt noen ingen flere flest mer mindre alle hele'),                                 // 6 quantity
  (w, i) => /^(på|i|under|over|ved|bak|foran|mellom|til|fra|hos|inne|ute)$/.test(w[i]) && !/^(morgen|går|dag|kveld|helga|natt|fjor|år)$/.test(w[i + 1] || ''),   // 7 place prepositions (not «i morgen»)
  W('finnes fins er var'),                                                                                // 8 det er / det finnes
  W('kan kunne vil ville må måtte skal skulle bør burde'),                                                // 9 modals
  W('klokka klokken kvart halv over på om siden etter før i'),                                            // 10 time and date
  W('holder holdt driver drev på med'),                                                                   // 11 process
  W('at som hvis når fordi men da selv om ikke'),                                                         // 12 conjunctions
  (w, i) => w[i] === 'har' || w[i] === 'hadde' || (/t$/.test(w[i]) && !SUBJ.has(w[i]) && w.slice(0, i).some(x => x === 'har' || x === 'hadde')),   // 13 perfect: har + participle
  (w, i) => i === 0 || w[i] === 'ikke',                                                                   // 14 imperative: the verb up front
  W('opp ut inn av på igjen bort ned tilbake fram frem innom seg'),                                       // 15 phrasal verbs: the particle
  (w, i) => /^(en|ei|et|to|tre|fire|fem|seks|sju|syv|åtte|ni|ti|elleve|tolv|tretten|fjorten|femten|seksten|sytten|atten|nitten|tjue|tretti|førti|femti|seksti|sytti|åtti|nitti|hundre|tusen|million|første|andre|tredje|fjerde|femte|sjette|sjuende|åttende|niende|tiende|halv|halvannen)$/.test(w[i]) || /^\d/.test(w[i]),   // 16 numbers
];
export function keyIdx(no, l){
  const w = sentenceWords(no).map(x => x.toLowerCase()), k = KEY[l], out = [];
  if(!k) return out;
  for(let i = 0; i < w.length && out.length < 2; i++) if(typeof k === 'function' ? k(w, i) : k.has(w[i])) out.push(i);
  return out;
}
// pool = words + 2 decoys (3 for 6+ words): other forms of a word in the sentence, the lesson's grammar words first.
// `marked` = indices of the lesson's grammar words in the sentence (pink marker, max 2).
export function makePool(q, l){
  const words = sentenceWords(q.no), have = new Set(words.map(w => w.toLowerCase())), noise = [], max = words.length >= 6 ? 3 : 2;
  const mk = keyIdx(q.no, l), order = mk.map(i => words[i]).concat(shuffle(words.filter((x, i) => mk.indexOf(i) < 0)));
  for(const w of order){
    const alts = FORM_OF[w.toLowerCase()]; if(!alts) continue;
    const pick = shuffle(alts).find(a => !have.has(a) && noise.indexOf(a) < 0 && !(q.nd && nounPair(a, w.toLowerCase())));
    if(pick){ noise.push(pick); if(noise.length === max) break; }
  }
  return { pool: shuffle(words.map((w, n) => ({ w, id: 'w' + n })).concat(noise.map((w, n) => ({ w, id: 'x' + n })))), marked: new Set(mk), target: words, extra: noise.length };
}

// ── equal word orders (legacy altForms): «I morgen skal hun se deg» = «Hun skal se deg i morgen» ──
const TE = TIME_EXPR;
function timeAt(w, from){ for(const t of TE){ let ok = from + t.length <= w.length; for(let k = 0; ok && k < t.length; k++) if(w[from + k] !== t[k]) ok = false; if(ok) return t.length; } return 0; }
const isFin = (w, i) => !(i > 0 && w[i - 1] === 'i' && (w[i] === 'går' || w[i] === 'fjor')) && FIN.has(w[i]);
function onlyFinAt(w, idx, from, len){ for(let i = 0; i < w.length; i++){ if(i === idx || (i >= from && i < from + len)) continue; if(isFin(w, i)) return false; } return true; }
function altForms(no){
  if(/\?/.test(no)) return [];
  const orig = no.replace(/[.!,]+/g, '').trim().split(/\s+/), w = orig.map(x => x.toLowerCase()), out = [];
  const tl = timeAt(w, 0);
  if(tl && w.length >= tl + 2 && isFin(w, tl) && SUBJ.has(w[tl + 1]) && onlyFinAt(w, tl, 0, tl)) out.push([w[tl + 1], w[tl]].concat(w.slice(tl + 2), w.slice(0, tl)).join(' '));
  if(SUBJ.has(w[0]) && w.length >= 4 && isFin(w, 1)){
    for(let k = 2; k < w.length; k++){ const n = timeAt(w, k); if(n && k + n === w.length && onlyFinAt(w, 1, k, n)){ out.push(w.slice(k).concat([w[1], w[0]], w.slice(2, k)).join(' ')); break; } }
  }
  return out;
}
export const isCorrect = (words, no) => { const u = normalize(words.join(' ')); return [no].concat(altForms(no)).some(f => normalize(f) === u); };
// the accepted variant closest to the answer (for colouring the plate on a wrong answer)
export function closest(words, no){
  const u = words.map(x => x.toLowerCase()), forms = [no].concat(altForms(no)).map(f => normalize(f).split(' '));
  let best = forms[0], bs = -1;
  forms.forEach((c, i) => { let s = 0; c.forEach((x, n) => { if(u[n] === x) s++; }); s = s * 10 - i; if(s > bs){ bs = s; best = c; } });
  return best;
}
// V2 hint: time phrase first, then subject before the verb
const TIME_ADV = new Set(['i dag', 'i går', 'i morgen', 'nå', 'snart', 'senere', 'før', 'alltid', 'aldri', 'ofte', 'sjelden', 'allerede']);
export function v2Hint(words){
  const t = words.map(x => x.toLowerCase());
  let end = -1;
  for(let i = 0; i < t.length - 1; i++){ if(TIME_ADV.has(t[i] + ' ' + t[i + 1])){ end = i + 1; break; } if(TIME_ADV.has(t[i])){ end = i; break; } }
  if(end < 0 || end > 2) return '';
  const a = t.slice(end + 1);
  return a.length >= 2 && SUBJ.has(a[0]) && FIN.has(a[1]) ? t.slice(0, end + 1).join(' ') : '';
}

// ── phrase voice: audio/p/<hash>.mp3 (Pernille), fallback phone nb voice ──
let a = null, done = null;
const fin = () => { const f = done; done = null; if(f) f(); };
export function stopPhrase(){ if(a){ a.pause(); a = null; } try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){} fin(); }
function tts(t){
  let v = null; try{ v = (speechSynthesis.getVoices() || []).find(x => /^(nb|no|nn)([-_]|$)/i.test(x.lang)) || null; }catch(e){}
  if(!v || !window.SpeechSynthesisUtterance) return fin();
  const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = .95; u.onend = u.onerror = fin;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
export function playPhrase(no, onEnd){
  stopPhrase(); stopContext(); stopWord(); if(P.playing()) P.toggle();
  const t = String(no).replace(/\s+/g, ' ').trim();
  done = onEnd || null;
  const me = a = new Audio('audio/p/' + wordHash(t) + '.mp3');
  me.onended = () => { if(a === me){ a = null; fin(); } };
  me.onerror = () => { if(a === me){ a = null; tts(t); } };
  me.play().catch(err => { if(a === me && err && err.name !== 'AbortError'){ a = null; tts(t); } });
}
