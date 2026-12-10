// node tools/cover_chars.mjs <slug>: draws the cover characters ("cover".chars in video.json) with the project's own toon.js on a transparent 1200x2000 canvas -> work/cover_char.png
// layer: {type:'rick'|'horse'|'batwings'|'fairy', cast?, opts?, x, y, s, flip, flap?, dress?}   (origin = feet at canvas (600, 1950) + (x, y))
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const slug = process.argv[2], P = path.resolve('projects', slug), root = path.join(P, 'web');
const cfg = JSON.parse(fs.readFileSync(path.join(P, 'video.json'), 'utf8')).cover;
const page = `<html><body style="margin:0;background:transparent"><canvas id="c" width="1200" height="2000"></canvas><script type="module">
import * as T from './toon.js';
const L = ${JSON.stringify(cfg.chars)}; const g = document.getElementById('c').getContext('2d');
const fairy = (g, dress) => { g.lineWidth = 9; g.strokeStyle = '#2b211c'; g.fillStyle = 'rgba(225,240,255,0.92)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 95, -330, 85, 125, s * 0.5, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = dress; g.beginPath(); g.moveTo(0, -330); g.lineTo(-90, -110); g.lineTo(90, -110); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 11; g.beginPath(); g.moveTo(-25, -112); g.lineTo(-35, -20); g.moveTo(25, -112); g.lineTo(35, -20); g.moveTo(-25, -280); g.lineTo(-95, -380); g.moveTo(25, -280); g.lineTo(95, -380); g.stroke();
  g.fillStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(0, -390, 62, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#6b4226'; g.beginPath(); g.arc(0, -412, 62, Math.PI, 0); g.fill();
  g.fillStyle = '#2b211c'; g.beginPath(); g.arc(-20, -385, 8, 0, 7); g.arc(20, -385, 8, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.arc(0, -365, 18, 0.2, Math.PI - 0.2); g.stroke(); };
try { for (const l of L) { g.save(); g.translate(600 + (l.x || 0), 1950 + (l.y || 0)); g.scale((l.flip ? -1 : 1) * (l.s || 1), l.s || 1);
  if (l.type === 'horse') T.horse(g, {}, l.opts || {}); else if (l.type === 'batwings') { g.scale(0.74, 1); T.batwings(g, l.flap || 0); } else if (l.type === 'fairy') fairy(g, l.dress || '#f4a6c8'); else T.rick(g, l.cast, { blink: false, ...(l.opts || {}) });
  g.restore(); } window.ready = 1; } catch (e) { window.err = String(e && e.stack || e); }
</script></body></html>`;
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/cover.html') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end(page); }
  const p = path.join(root, u); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const br = await chromium.launch({ channel: 'msedge' }); const pg = await br.newPage({ viewport: { width: 1200, height: 2000 } });
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/cover.html`); await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 60000 });
const err = await pg.evaluate(() => window.err); if (err) { console.log('PAGE ERROR', err); process.exit(1); }
const d = await pg.evaluate(() => document.getElementById('c').toDataURL('image/png'));
fs.writeFileSync(path.join(P, 'work', 'cover_char.png'), Buffer.from(d.split(',')[1], 'base64')); console.log('ok', slug); await br.close(); srv.close();
