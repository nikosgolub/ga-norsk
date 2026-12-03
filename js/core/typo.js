// Typography (owner rule 1.12): no one-short-word last line, no «5 ч 12 / мин» splits. Non-breaking spaces glue short words to the
// next word and numbers to their units; typo(root) applies it to every text node of a rendered screen (Norwegian text is left alone).
const NB = ' ';
const SHORT = /(^|[\s(«"—])([А-Яа-яЁёA-Za-z]{1,3}) (?=\S)/g;                    // в / на / и / из / ты … + next word
const UNIT = /(\d) (?=(ч|мин|сек|с|h|min|из|of|%|слов\w*|диалог\w*|дн\w*|блок\w*|раз\w*|круг\w*)(?![А-Яа-яA-Za-z]))/g;   // 5 ч, 12 мин, 3 из 6
const NUMAFTER = /(из|of|ч|h|Блок|Block|блок\w*) (?=\d)/g;                       // из 6, 5 ч 12, Блок 3
export function nbsp(t){
  if(!t || t.length < 3 || !/ /.test(t)) return t;
  let s = t.replace(UNIT, '$1' + NB).replace(NUMAFTER, '$1' + NB);
  s = s.replace(SHORT, (m, a, w) => a + w + NB).replace(SHORT, (m, a, w) => a + w + NB);   // twice: «и в доме»
  s = s.replace(/ (—|–)/g, NB + '$1');                                            // a dash never starts a line
  s = s.replace(/ (\S{1,4}[.!?…»"]?)$/, NB + '$1');                              // no short last word alone on the last line
  return s;
}
const SKIP = new Set(['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA']);
const okNode = n => { const p = n.parentElement; return !!p && !SKIP.has(p.tagName) && !p.closest('svg') && !p.closest('[lang="nb"],.kw,.kl') && / /.test(n.data); };
export function typo(root){
  if(!root) return;
  if(root.nodeType === 3){ if(okNode(root)){ const v = nbsp(root.data); if(v !== root.data) root.data = v; } return; }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    const p = n.parentElement; if(!p || SKIP.has(p.tagName) || p.closest('svg') || p.closest('[lang="nb"],.kw,.kl')) return NodeFilter.FILTER_REJECT;
    return / /.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
  const list = []; while(w.nextNode()) list.push(w.currentNode);
  list.forEach(n => { const v = nbsp(n.data); if(v !== n.data) n.data = v; });
}
// Watch a container: every text that appears later (re-renders inside a screen, live counters) gets the same treatment.
export function watchTypo(el){
  typo(el);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if(n.nodeType === 1 || n.nodeType === 3) typo(n); }))).observe(el, { childList: true, subtree: true });
}
