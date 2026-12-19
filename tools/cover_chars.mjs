// node tools/cover_chars.mjs <slug>: draws the cover characters ("cover".chars in video.json) with the project's own toon.js on a transparent 1600x2200 canvas -> work/cover_char.png
// layer: {type:'rick'|'horse'|'batwings'|'fairy'|'reindeer'|'ghost'|'rocket', rot?, cast?, opts?, x, y, s, flip, flap?, dress?}   (origin = feet at canvas (800, 2150) + (x, y))
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const slug = process.argv[2], P = path.resolve('projects', slug), root = path.join(P, 'web');
const cfg = JSON.parse(fs.readFileSync(path.join(P, 'video.json'), 'utf8').replace(/^\uFEFF/, '')).cover;
// pose variety (tools/cover_pick.py): the hero (first 'rick' layer) gets this week's unused pose unless cover.fixedPose is set
const py = fs.existsSync('.venv/Scripts/python.exe') ? '.venv/Scripts/python.exe' : 'python';
const pick = JSON.parse(execFileSync(py, ['tools/cover_pick.py', slug], { encoding: 'utf8' }));
// one character per cover (operator rule, 19 Dec 2026): the hero is cover.hero (index) or the first layer; any other layer is dropped
const hero = { ...cfg.chars[cfg.hero || 0], x: 0, y: 0 }; cfg.chars = [hero];
if (cfg.chars.length > 1 || (JSON.parse(fs.readFileSync(path.join(P, 'video.json'), 'utf8').replace(/^\uFEFF/, '')).cover.chars.length > 1)) console.log('note: one character per cover, drawing only', hero.type || 'rick');
const type = hero.type || 'rick';
if (type !== 'rick' && !cfg.fixedPose) { const d = pick.poseDef, o = hero.opts || {};   // creatures: the pose gives tilt, mirror and mood
  const mood = /shock|nervous/.test(d.expr) ? 'shock' : /laugh|grin|beam|sly|smug/.test(d.expr) ? 'grin' : 'smile';
  hero.opts = { ...o, expr: o.expr && cfg.fixedExpr ? o.expr : (type === 'ghost' ? (mood === 'shock' ? 'boo' : 'smile') : mood) }; hero.rot = d.rot * 0.6; hero.flip = d.flip; }
if (type === 'rick' && !cfg.fixedPose) { const d = pick.poseDef, o = hero.opts || {};
  const prop = o.propR || o.propL; hero.opts = { ...o, expr: d.expr, R: d.R, L: d.L, propR: undefined, propL: undefined };
  if (prop) { if (d.L === 'holdUp') hero.opts.propL = prop; else if (d.R === 'holdUp') hero.opts.propR = prop; else if (d.L === 'hip' || d.L === 'hang') { hero.opts.L = 'holdUp'; hero.opts.propL = prop; } }
  hero.rot = d.rot; hero.flip = d.flip; }
console.log('pose', pick.pose, '| palette', pick.palette, '| week', pick.week);
const page = `<html><body style="margin:0;background:transparent"><canvas id="c" width="1600" height="2200"></canvas><script type="module">
import * as T from './toon.js';
const L = ${JSON.stringify(cfg.chars)}; const g = document.getElementById('c').getContext('2d');
const fairy = (g, dress) => { g.lineWidth = 9; g.strokeStyle = '#2b211c'; g.fillStyle = 'rgba(225,240,255,0.92)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 95, -330, 85, 125, s * 0.5, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = dress; g.beginPath(); g.moveTo(0, -330); g.lineTo(-90, -110); g.lineTo(90, -110); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 11; g.beginPath(); g.moveTo(-25, -112); g.lineTo(-35, -20); g.moveTo(25, -112); g.lineTo(35, -20); g.moveTo(-25, -280); g.lineTo(-95, -380); g.moveTo(25, -280); g.lineTo(95, -380); g.stroke();
  g.fillStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(0, -390, 62, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#6b4226'; g.beginPath(); g.arc(0, -412, 62, Math.PI, 0); g.fill();
  g.fillStyle = '#2b211c'; g.beginPath(); g.arc(-20, -385, 8, 0, 7); g.arc(20, -385, 8, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.arc(0, -365, 18, 0.2, Math.PI - 0.2); g.stroke(); };
const INK = '#2b211c';
const fl = (g, fill, w = 9) => { g.fillStyle = fill; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); };
const eye = (g, x, y, r, look = 0.3) => { g.beginPath(); g.ellipse(x, y, r, r * 1.15, 0, 0, 7); fl(g, '#fff', 7); g.beginPath(); g.arc(x + r * look, y + r * 0.15, r * 0.45, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(x + r * look + r * 0.15, y - r * 0.05, r * 0.14, 0, 7); g.fillStyle = '#fff'; g.fill(); };
// reindeer, facing right, feet at the origin, ~470 tall with antlers. o: {fur, nose: true|false, expr: 'smile'|'grin'|'shock'}
const reindeer = (g, o = {}) => { const fur = o.fur || '#8a5a32', light = o.belly || '#d9b48a', horn = '#c9a86a';
  const leg = (x0, y0, x1, w) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 6, (y0 + x1) / 2, x0 + 4, 0); g.lineWidth = w + 18; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); g.lineWidth = w; g.strokeStyle = fur; g.stroke(); g.beginPath(); g.ellipse(x0 + 8, -4, 20, 11, 0, 0, 7); fl(g, '#3a2a1e', 7); };
  leg(-95, -190, 0, 20); leg(70, -190, 0, 20);   // far legs
  g.beginPath(); g.ellipse(-150, -250, 26, 18, -0.6, 0, 7); fl(g, light);  // tail
  g.beginPath(); g.ellipse(-10, -240, 165, 88, -0.05, 0, 7); fl(g, fur);   // body
  g.beginPath(); g.ellipse(0, -205, 110, 40, 0, 0, Math.PI); g.fillStyle = light; g.fill();
  leg(-70, -190, 0, 24); leg(100, -195, 0, 24);   // near legs
  g.beginPath(); g.moveTo(90, -290); g.quadraticCurveTo(120, -350, 150, -390); g.lineTo(205, -370); g.quadraticCurveTo(175, -300, 150, -240); g.closePath(); fl(g, fur);  // neck
  for (const [s, k] of [[-1, 0.8], [1, 1]]) { g.save(); g.translate(170 + s * 22, -455); g.scale(k, k); g.lineWidth = 22; g.strokeStyle = INK; g.lineCap = 'round';
    const br = () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 10, -60, s * 40, -110); g.moveTo(s * 8, -45); g.lineTo(s * 55, -60); g.moveTo(s * 25, -85); g.lineTo(s * 5, -125); g.moveTo(s * 30, -95); g.lineTo(s * 75, -120); g.stroke(); };
    br(); g.lineWidth = 11; g.strokeStyle = horn; br(); g.restore(); }
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(170 + s * 62, -440, 34, 14, s * 0.5, 0, 7); fl(g, fur, 7); }
  g.beginPath(); g.ellipse(180, -405, 72, 62, 0.1, 0, 7); fl(g, fur);   // head
  g.beginPath(); g.ellipse(232, -375, 52, 38, 0.15, 0, 7); fl(g, light);  // muzzle
  eye(g, 160, -420, 19, 0.35); eye(g, 205, -425, 17, 0.4);
  const e = o.expr || 'smile'; g.lineWidth = 7; g.strokeStyle = INK; g.beginPath();
  if (e === 'shock') { g.ellipse(232, -352, 12, 15, 0, 0, 7); g.fillStyle = INK; g.fill(); } else { g.arc(226, -362, e === 'grin' ? 26 : 20, 0.3, Math.PI - 0.5); g.stroke(); }
  const nx = 282, ny = -385;
  if (o.nose !== false) { const rg = g.createRadialGradient(nx, ny, 5, nx, ny, 90); rg.addColorStop(0, 'rgba(255,80,60,0.75)'); rg.addColorStop(1, 'rgba(255,80,60,0)'); g.fillStyle = rg; g.beginPath(); g.arc(nx, ny, 90, 0, 7); g.fill();
    g.beginPath(); g.arc(nx, ny, 27, 0, 7); fl(g, '#e8242c'); g.beginPath(); g.arc(nx - 9, ny - 9, 8, 0, 7); g.fillStyle = '#ffb0a8'; g.fill(); }
  else { g.beginPath(); g.ellipse(nx - 4, ny, 20, 15, 0, 0, 7); fl(g, '#3a2a1e', 7); } };
// ghost: a floating sheet, ~420 tall, bottom at the origin. o: {col, expr: 'boo'|'sad'|'smile', chains}
const ghost = (g, o = {}) => { const c = o.col || 'rgba(232,242,255,0.95)';
  g.beginPath(); g.moveTo(-140, -20); for (let k = 0; k <= 6; k++) g.quadraticCurveTo(-140 + k * 46.7 + 23, k % 2 ? 10 : -50, -140 + (k + 1) * 46.7, -20); g.lineTo(140, -260);
  g.bezierCurveTo(140, -470, -140, -470, -140, -260); g.closePath(); fl(g, c);
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 150, -230, 45, 22, s * -0.7, 0, 7); fl(g, c); }
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 45, -320, 26, 36, 0, 0, 7); g.fillStyle = INK; g.fill(); }
  g.beginPath(); const e = o.expr || 'boo'; if (e === 'boo') { g.ellipse(0, -235, 30, 40, 0, 0, 7); g.fillStyle = INK; g.fill(); } else { g.lineWidth = 8; g.strokeStyle = INK; g.arc(0, e === 'sad' ? -200 : -260, 34, e === 'sad' ? Math.PI + 0.4 : 0.4, e === 'sad' ? -0.4 : Math.PI - 0.4); g.stroke(); }
  if (o.chains !== false) { g.lineWidth = 7; g.strokeStyle = '#9aa0a8'; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(-120 + k * 38, -120 + Math.sin(k) * 10, 20, 12, 0.4 * (k % 2 ? 1 : -1), 0, 7); g.stroke(); } } };
// rocket: ~900 tall, base at the origin. o: {flame}
const rocket = (g, o = {}) => { g.beginPath(); g.moveTo(-70, -60); g.lineTo(-70, -700); g.quadraticCurveTo(-70, -860, 0, -930); g.quadraticCurveTo(70, -860, 70, -700); g.lineTo(70, -60); g.closePath(); fl(g, '#f4f1ea');
  for (const y of [-300, -620]) { g.beginPath(); g.rect(-70, y, 140, 46); fl(g, '#1c1a20', 7); }
  g.beginPath(); g.arc(0, -470, 34, 0, 7); fl(g, '#7fc8f0'); g.font = 'bold 56px sans-serif'; g.fillStyle = '#1c1a20'; g.textAlign = 'center';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 70, -230); g.lineTo(s * 150, -40); g.lineTo(s * 70, -60); g.closePath(); fl(g, '#c8242c'); }
  if (o.flame !== false) { const rg = g.createRadialGradient(0, 20, 10, 0, 60, 170); rg.addColorStop(0, '#fff6c0'); rg.addColorStop(0.4, '#ffb030'); rg.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = rg; g.beginPath(); g.moveTo(-60, -60); g.quadraticCurveTo(0, 320, 60, -60); g.closePath(); g.fill(); } };
try { for (const l of L) { g.save(); g.translate(800 + (l.x || 0), 2150 + (l.y || 0)); g.rotate((l.rot || 0) * Math.PI / 180); g.scale((l.flip ? -1 : 1) * (l.s || 1), l.s || 1);
  if (l.type === 'horse') T.horse(g, {}, l.opts || {}); else if (l.type === 'batwings') { g.scale(0.74, 1); T.batwings(g, l.flap || 0); } else if (l.type === 'fairy') fairy(g, l.dress || '#f4a6c8'); else if (l.type === 'reindeer') reindeer(g, l.opts || {}); else if (l.type === 'ghost') ghost(g, l.opts || {}); else if (l.type === 'rocket') rocket(g, l.opts || {}); else T.rick(g, l.cast, { blink: false, ...(l.opts || {}) });
  g.restore(); } window.ready = 1; } catch (e) { window.err = String(e && e.stack || e); }
</script></body></html>`;
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/cover.html') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end(page); }
  const p = path.join(root, u); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const br = await chromium.launch({ channel: 'msedge' }); const pg = await br.newPage({ viewport: { width: 1600, height: 2200 } });
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/cover.html`); await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 60000 });
const err = await pg.evaluate(() => window.err); if (err) { console.log('PAGE ERROR', err); process.exit(1); }
const d = await pg.evaluate(() => document.getElementById('c').toDataURL('image/png'));
fs.writeFileSync(path.join(P, 'work', 'cover_char.png'), Buffer.from(d.split(',')[1], 'base64')); console.log('ok', slug); await br.close(); srv.close();
