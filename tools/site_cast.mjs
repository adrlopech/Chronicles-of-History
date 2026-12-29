// node tools/site_cast.mjs <outdir>: draws the people made for the home page on transparent canvases (900x1300, feet at y 1260), with a project's own toon.js:
//   chron<n>.png  the Chronicler, 10 steps of his walk; chron_wave.png, chron_read.png
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const CHRON = { outfit: 'waistcoat', top: '#8a2f3a', tie: '#f2c14e', beard: '#f6f2e8', hair: '#f6f2e8', hairStyle: 'bald', glasses: 'round', hat: 'bowler', hatCol: '#3a2a4a', backpack: true, shoes: '#2a1a14' };
const jobs = [];
for (let i = 0; i < 10; i++) jobs.push(['site_planet', `chron${i}`, 'chron', { stance: 'run', walk: i / 10, R: 'holdUp', propR: 'lantern', L: i < 5 ? 'swingDown' : 'hang', expr: 'smile', lean: 3 }]);
jobs.push(['site_planet', 'chron_wave', 'chron', { R: 'wave', L: 'hip', expr: 'beam' }], ['site_planet', 'chron_read', 'chron', { R: 'hold', L: 'hold', propB: 'ledger', propR: 'ledger', expr: 'smile' }]);
const page = (s) => `<canvas id="c" width="900" height="1300"></canvas><script type="module">import * as T from '/${s}/toon.js'; const CAST = { chron: ${JSON.stringify(CHRON)}};
window.draw = (w, v) => { const g = c.getContext('2d'); g.clearRect(0, 0, 900, 1300); g.save(); g.translate(450, 1260); T.rick(g, CAST[w], v); g.restore(); return c.toDataURL('image/png'); }; window.ok = 1;</script>`;
const srv = http.createServer((q, s) => { const u = q.url.split('?')[0], m = u.match(/^\/page\/(\w+)$/); if (m) { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end(page(m[1])); } const f = path.resolve('projects' + u.replace(/^\/(\w+)\//, '/$1/web/')); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': 'text/javascript' }); s.end(fs.readFileSync(f)); }).listen(0);
await new Promise((r) => srv.on('listening', r)); const br = await chromium.launch({ channel: 'msedge' });
for (const slug of ['site_planet']) { const pg = await br.newPage(); pg.on('pageerror', (e) => console.log('ERR', e.message)); await pg.goto(`http://localhost:${srv.address().port}/page/${slug}`); await pg.waitForFunction(() => window.ok, null, { timeout: 20000 });
  for (const [s, n, who, o] of jobs) if (s === slug) fs.writeFileSync(path.join(out, n + '.png'), Buffer.from((await pg.evaluate((a) => window.draw(...a), [who, o])).split(',')[1], 'base64')); }
await br.close(); srv.close();
