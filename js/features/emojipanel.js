// In-app emoji panel for «Свой значок» (EMOJI-SPEC UPDATE 1.12): a web view cannot open the iOS emoji keyboard, so the app shows
// every emoji itself — «Твои значки», then iOS keyboard sections with a tab bar, plus Russian keyword search (prefix per word, ё = е).
// The data (≈50 KB gzip) is loaded on the first open only.
import { L } from '../core/i18n.js?v=d205744c25';
import { BUILD } from '../core/build.js?v=d205744c25';
import { recent } from './emoji.js?v=d205744c25';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SN = ['Смайлы и люди', 'Животные и природа', 'Еда и напитки', 'Занятия', 'Путешествия и места', 'Предметы', 'Символы', 'Флаги'];
const TABS = ['😀', '🐻', '🍔', '⚽', '🚗', '💡', '🔣', '🏳️'];
let DATA = null;
const load = () => DATA || (DATA = import('../data/emoji.js?v=' + BUILD).then(m => {
  const words = m.EMOJI.map(x => x[2].split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  const names = m.EMOJI.map(x => x[2].split('|')[0].split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  return { S: m.SECTIONS, E: m.EMOJI, words, names };
}).catch(e => { DATA = null; throw e; }));
export const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();

// → [emoji] for a query: every query word must start some keyword; emoji whose own name matches come first
export function search(d, q){
  const qs = norm(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean); if(!qs.length) return [];
  const hit = ws => qs.every(x => ws.some(w => w.startsWith(x)));
  const t = [[], [], []], q0 = qs.join(' ');   // name starts with the query → name word → keyword
  d.E.forEach((x, i) => { if(!hit(d.words[i])) return; t[d.names[i].join(' ').startsWith(q0) ? 0 : hit(d.names[i]) ? 1 : 2].push(x[0]); });
  return t[0].concat(t[1], t[2]);
}

const cell = (e, cur) => '<button class="emp-e' + (e === cur ? ' on' : '') + '" data-e="' + esc(e) + '" aria-label="' + esc(e) + '">' + esc(e) + '</button>';

// box: element to render into; word: shown in the title; cur: emoji set now ('' = none)
export function mountPanel(box, { word, cur, onPick, onCancel }){
  const rs = recent();
  const tab = (k, ic, name) => '<button role="tab" data-s="' + k + '" aria-selected="false" aria-label="' + esc(name) + '"><span>' + ic + '</span></button>';
  box.innerHTML =
    '<div class="emp">' +
      '<div class="emp-hd"><b>' + L('Значок для', 'Icon for') + ' «' + esc(word) + '»</b><button class="wem-b" id="emp-x">' + L('Отмена', 'Cancel') + '</button></div>' +
      '<label class="emp-s"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>' +
        '<input id="emp-q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + L('Найти: солнце, рыба, дом…', 'Search: sun, fish, house…') + '"></label>' +
      '<div class="emp-sc" id="emp-sc"><p class="emp-n">' + L('Загружаю значки…', 'Loading icons…') + '</p></div>' +
      '<div class="emp-tabs" id="emp-tabs" role="tablist">' + (rs.length ? tab('r', '🕘', L('Твои значки', 'Your icons')) : '') + TABS.map((t, i) => tab(i, t, SN[i])).join('') + '</div>' +
    '</div>';
  const $ = q => box.querySelector(q), sc = $('#emp-sc'), tabs = $('#emp-tabs'), inp = $('#emp-q');
  let d = null, mode = 'grid', dead = false;
  const grid = () => (rs.length ? '<p class="emp-l" id="emp-sr">' + L('Твои значки', 'Your icons') + '</p><div class="emp-g">' + rs.map(e => cell(e, cur)).join('') + '</div>' : '') +
    d.S.map((s, i) => '<p class="emp-l" id="emp-s' + i + '">' + esc(L(s, s)) + '</p><div class="emp-g">' + d.E.filter(x => x[1] === i).map(x => cell(x[0], cur)).join('') + '</div>').join('');
  const setTab = k => tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.s === String(k); b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  const showGrid = () => { mode = 'grid'; sc.innerHTML = grid(); sc.scrollTop = 0; tabs.classList.remove('off'); setTab(rs.length ? 'r' : 0); };
  const showFound = q => {
    mode = 'found'; tabs.classList.add('off'); const r = search(d, q);   // tab bar keeps its space: the sheet must not jump on the first letter (AD panel r1-1)
    sc.innerHTML = r.length ? '<p class="emp-n">' + L('Найдено', 'Found') + ' ' + r.length + '</p><div class="emp-g">' + r.map(e => cell(e, cur)).join('') + '</div>'
      : '<p class="emp-n">' + L('Ничего не нашли — попробуй другое слово', 'Nothing found. Try another word') + '</p>';
    sc.scrollTop = 0;
  };
  load().then(x => { if(dead) return; d = x; if(norm(inp.value)) showFound(inp.value); else showGrid(); })
    .catch(() => { if(!dead) sc.innerHTML = '<p class="emp-n">' + L('Не получилось загрузить значки. Проверь интернет', 'Could not load icons. Check the connection') + '</p>'; });
  sc.onclick = e => { const b = e.target.closest('.emp-e'); if(b){ inp.blur(); onPick(b.dataset.e); } };
  $('#emp-x').onclick = () => { inp.blur(); onCancel(); };
  inp.oninput = () => { if(!d) return; if(norm(inp.value)) showFound(inp.value); else showGrid(); };
  inp.onkeydown = e => { if(e.key === 'Enter') inp.blur(); };
  tabs.onclick = e => { const b = e.target.closest('button'); if(!b || !d) return; const t = sc.querySelector('#emp-s' + b.dataset.s); if(t) sc.scrollTo({ top: t.offsetTop - sc.offsetTop - 4 }); setTab(b.dataset.s); };
  sc.onscroll = () => {   // the active tab follows the scroll
    if(mode !== 'grid' || !d) return;
    let k = rs.length ? 'r' : 0; sc.querySelectorAll('.emp-l').forEach(l => { if(l.offsetTop - sc.offsetTop <= sc.scrollTop + 8) k = l.id.slice(5); });
    setTab(k);
  };
  // keyboard open (search): keep the sheet above it and the results area visible
  const vv = window.visualViewport, sheet = box.closest('.modal-sheet');
  const onVV = () => {
    if(!vv || !sheet) return;
    if(!sheet.isConnected){ vv.removeEventListener('resize', onVV); vv.removeEventListener('scroll', onVV); return; }
    const kb = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
    sheet.style.transform = kb ? 'translateY(' + -kb + 'px)' : '';
    sc.style.height = kb ? Math.max(120, Math.round(vv.height - (sheet.offsetHeight - sc.offsetHeight) - 56)) + 'px' : '';
  };
  if(vv){ vv.addEventListener('resize', onVV); vv.addEventListener('scroll', onVV); }
  return () => { dead = true; if(vv){ vv.removeEventListener('resize', onVV); vv.removeEventListener('scroll', onVV); } if(sheet){ sheet.style.transform = ''; } };
}
