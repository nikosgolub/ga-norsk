// Prints every word the app can speak (WORD-AUDIO SPEC 1.12) as JSON lines {t, h}: card lemmas («en mamma», «å sove») + every form as it stands in dialog text («sover»).
// The hash = js/features/wordaudio.js wordHash() = make-audio.py snd_hash() on the lowercased, space-collapsed text → audio/w/<h>.mp3
import { DIALOGS } from '../js/data/dialogs.js';
import { DIALOG_WORDS } from '../js/data/dialog-words.js';
import { wordText, wordHash } from '../js/features/wordhash.js';
const out = new Map();
const add = s => { const t = wordText(s); if(t && !out.has(t)) out.set(t, wordHash(t)); };
DIALOG_WORDS.flat().forEach(w => add(w[0]));
for(const d of DIALOGS) for(const l of d.lines) for(const w of l.no.replace(/^[^:]{1,24}:\s*/, '').split(/\s+/)) add(w);
for(const [t, h] of out) console.log(JSON.stringify({ t, h }));
