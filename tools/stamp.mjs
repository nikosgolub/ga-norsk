#!/usr/bin/env node
// Cache-busting for Telegram's WebView: appends ?v=<content hash> to every relative import in js/**, to js/css links in index.html
// and writes the id into js/core/build.js (used by data fetches). Idempotent: hash is computed on unstamped content, so it only changes
// when the app changes. Run before every publish:  node tools/stamp.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const jsFiles = walk(path.join(root, 'js')).filter(f => f.endsWith('.js'));
const cssFiles = walk(path.join(root, 'css')).filter(f => f.endsWith('.css'));
const indexFile = path.join(root, 'index.html');
const buildFile = path.join(root, 'js/core/build.js');

const VER = /\?v=[0-9a-z]+/g;
const strip = s => s.replace(VER, '').replace(/export const BUILD = '[^']*';/, "export const BUILD = 'x';");
const files = [...jsFiles, ...cssFiles, indexFile].sort();
const h = crypto.createHash('sha1');
for(const f of files) h.update(f.replace(root, '') + '\0' + strip(fs.readFileSync(f, 'utf8')) + '\0');
const id = h.digest('hex').slice(0, 10);

let n = 0;
const spec = /((?:from\s+|import\s+)['"])(\.{1,2}\/[^'"?]+\.js)(\?v=[0-9a-z]+)?(['"])/g;
for(const f of jsFiles){
  let s = fs.readFileSync(f, 'utf8'), o = s;
  s = s.replace(spec, (m, a, p, v, q) => { n++; return a + p + '?v=' + id + q; });
  if(f === buildFile) s = s.replace(/export const BUILD = '[^']*';/, "export const BUILD = '" + id + "';");
  if(s !== o) fs.writeFileSync(f, s);
}
let html = fs.readFileSync(indexFile, 'utf8');
html = html.replace(/((?:href|src)=")((?:css|js)\/[^"?]+)(\?v=[0-9a-z]+)?(")/g, (m, a, p, v, q) => { n++; return a + p + '?v=' + id + q; });
fs.writeFileSync(indexFile, html);
console.log('stamped', n, 'urls, build', id);
