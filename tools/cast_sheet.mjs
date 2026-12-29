// node tools/cast_sheet.mjs <slug> [slug ...]: the design sheet of each video's cast, every character in its own action (SHEET in <slug>_cast.js) -> projects/<slug>/stills/cast_sheet.jpg
// Look at it (and show it to the operator) before any scene is built: silhouettes different, faces clear, the story object readable at phone size.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const py = fs.existsSync('.venv/Scripts/python.exe') ? '.venv/Scripts/python.exe' : 'python';
const br = await chromium.launch({ channel: 'msedge' });
for (const slug of process.argv.slice(2)) { const P = path.resolve('projects', slug), root = path.join(P, 'web'); execFileSync(py, ['tools/build_toon.py', path.join('projects', slug)]);
  fs.copyFileSync('engine/web/storykit.js', path.join(root, 'storykit.js')); const cast = fs.readFileSync(path.join(P, `${slug}_cast.js`), 'utf8'); const data = cast.slice(cast.indexOf('export const CAST')).replace(/export /g, '');
  const html = `<body style="margin:0"><canvas id="c"></canvas><script type="module">import * as T from './toon.js'; import * as K from './storykit.js';
${data}
const n = SHEET.length, W = 430, H = 1040, cv = document.getElementById('c'); cv.width = W * n; cv.height = H; const g = cv.getContext('2d'), bg = ['#cfe3ea', '#f2dfb8', '#d8e6c8', '#ecd2cc', '#dcd6ec', '#cfe6de', '#f0d9c0', '#d6dfee'];
SHEET.forEach(([who, o], i) => { g.fillStyle = bg[i % 8]; g.fillRect(i * W, 0, W, H); const { act, ...rest } = o, a = act ? K.ACTS[act.name || act](12, i, typeof act === 'string' ? {} : act) : {}; const { hop, roll, ...ao } = a; const v = { R: 'hang', L: 'hang', ...ao, ...rest };
  g.save(); g.translate(i * W + W / 2, 965); g.scale(0.92, 0.92); T.rick(g, CAST[who], v); g.restore(); g.fillStyle = '#26221f'; g.font = 'bold 34px Georgia'; g.textAlign = 'center'; g.fillText(who, i * W + W / 2, 1024); });
window.done = true;</script>`;
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end(html); } const f = path.join(root, u); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': 'text/javascript' }); s.end(fs.readFileSync(f)); }).listen(0); await new Promise((r) => srv.on('listening', r));
  const pg = await br.newPage(); pg.on('pageerror', (e) => console.log('ERR', slug, e.message)); await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForFunction(() => window.done, null, { timeout: 20000 });
  const d = await pg.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.92)); fs.mkdirSync(path.join(P, 'stills'), { recursive: true }); fs.writeFileSync(path.join(P, 'stills', 'cast_sheet.jpg'), Buffer.from(d.split(',')[1], 'base64')); console.log('projects/' + slug + '/stills/cast_sheet.jpg'); await pg.close(); srv.close(); }
await br.close();
