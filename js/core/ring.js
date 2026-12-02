// Progress ring (RINGS.md, owner 1.12): SVG track + round-capped arc from 12 o'clock clockwise, no fill. Replaces every pie timer.
export function ringSVG(size, stroke, frac, attrs = ''){
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return '<svg class="rg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true" data-c="' + c.toFixed(3) + '" ' + attrs + '>' +
    '<circle class="trk" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '"/>' +
    '<circle class="arc" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '" stroke-dasharray="' + c.toFixed(3) + '" stroke-dashoffset="' + off(c, frac) + '"' + (frac <= 0 ? ' visibility="hidden"' : '') + '/></svg>';
}
const off = (c, f) => (c * (1 - Math.max(0, Math.min(1, f)))).toFixed(3);
export function setRing(svg, frac){
  if(!svg) return;
  const a = svg.querySelector('.arc'); if(!a) return;
  a.setAttribute('stroke-dashoffset', off(+svg.dataset.c, frac));
  if(frac <= 0) a.setAttribute('visibility', 'hidden'); else a.removeAttribute('visibility');   // a round cap would show a dot at 0
}
// Mini-player ring (52 box, stroke from CSS .mini-ring): track + arc whose dashoffset miniplayer.js drives each tick.
export const miniRingSVG = (r, c) => '<svg viewBox="0 0 52 52" aria-hidden="true"><circle class="trk" cx="26" cy="26" r="' + r + '"/><circle class="arc" cx="26" cy="26" r="' + r + '" stroke-dasharray="' + c.toFixed(2) + '"/></svg>';
