// Exam scoring: which words of the expected line did the recognizer hear. Order-aware (LCS), tolerant to
// one-letter spelling differences in longer words (Whisper writes "vaken" for "våken", "vær" / "vær'").
export const key = w => String(w).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
export const stripSpeaker = s => String(s).replace(/^[^:]{1,24}:\s*/, '');

function lev(a, b){
  if(Math.abs(a.length - b.length) > 1) return 2;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for(let i = 1; i <= a.length; i++){
    const cur = [i];
    for(let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const FOLD = s => s.replace(/å/g, 'a').replace(/æ/g, 'e').replace(/ø/g, 'o');
export const same = (a, b) => a === b || FOLD(a) === FOLD(b) || (Math.max(a.length, b.length) >= 4 && lev(a, b) <= 1);

// expected: the line text (speaker prefix allowed); heard: recognizer output.
// → { tokens: [{ t: display text, ok: bool|null }], hit, total, pct }   (ok null = punctuation-only token, not scored)
export function score(expected, heard){
  const tokens = stripSpeaker(expected).split(/\s+/).filter(Boolean).map(t => ({ t, k: key(t), ok: null }));
  const E = tokens.filter(x => x.k), H = String(heard || '').split(/\s+/).map(key).filter(Boolean);
  const n = E.length, m = H.length, dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for(let i = n - 1; i >= 0; i--) for(let j = m - 1; j >= 0; j--)
    dp[i][j] = same(E[i].k, H[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  E.forEach(x => { x.ok = false; });
  for(let i = 0, j = 0; i < n && j < m;){
    if(same(E[i].k, H[j])){ E[i].ok = true; i++; j++; }
    else if(dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  const hit = E.filter(x => x.ok).length;
  return { tokens: tokens.map(({ t, ok }) => ({ t, ok })), hit, total: n, pct: n ? hit / n : 0 };
}

// Whole-dialog take: align one transcript against all lines at once, report per line.
// → { lines: [{ tokens, hit, total, pct }], hit, total, pct }
export function scoreLines(lines, heard){
  const all = lines.map(l => stripSpeaker(l)).join(' ¶ ');            // ¶ = line break marker (not whitespace; scores as punctuation)
  const s = score(all, heard), out = [[]];
  s.tokens.forEach(x => { if(x.t === '¶') out.push([]); else out[out.length - 1].push(x); });
  const per = out.map(tokens => { const sc = tokens.filter(x => x.ok !== null), hit = sc.filter(x => x.ok).length; return { tokens, hit, total: sc.length, pct: sc.length ? hit / sc.length : 1 }; });
  return { lines: per, hit: s.hit, total: s.total, pct: s.pct };
}

// EXAM-SPEC (owner 1.12): a line passes at ≥ 80 % of its words OR at most 1 missed word — but at least one word must be heard,
// otherwise a 1–2-word line («Ha det!») would pass in silence.
export const passes = s => !s.total || (s.hit >= 1 && (s.pct >= 0.8 || s.total - s.hit <= 1));
// indexes (in the tokens array) of the words that were not heard
export const missIdx = s => s.tokens.map((x, i) => (x.ok === false ? i : -1)).filter(i => i >= 0);
