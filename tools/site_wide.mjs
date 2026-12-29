// node tools/site_wide.mjs <outdir> <jobs.json> [w=1920] [h=1080]: renders frames of finished projects in landscape for the website. jobs = {"slug": [frame, ...] or a number n (n frames spread over the video)}; "slug:empty" leaves the actors out.
// The project is not touched: the size constant of its main.js is replaced while it is served. INK=n sets the ink width (2.5 at 1080 px). WORKERS=n projects at the same time (default 3).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [,, out, jobs, W = 1920, H = 1080] = process.argv, J = Object.entries(JSON.parse(fs.readFileSync(jobs, 'utf8'))); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]), empty = u.split('/')[1].endsWith('_-empty'), p = path.resolve('projects' + u.replace('_-empty', '').replace(/^\/([^/]+)\//, '/$1/web/')); if (!fs.existsSync(p) || !fs.statSync(p).isFile()) { s.writeHead(404); return s.end(); }
  let b = fs.readFileSync(p); if (p.endsWith('main.js')) { const t = b.toString('utf8'); if (!t.includes('const W = 1080, H = 1920;')) throw new Error('size constant not found in ' + p); b = t.replace('const W = 1080, H = 1920;', `const W = ${W}, H = ${H};`); if (process.env.INK) b = b.replace('inkU.px.value = 2.5', `inkU.px.value = ${+process.env.INK}`); if (empty) b = b.replace(/^(const \{ SHOTS.*)actorsAt,/m, 'const actorsAt = () => [];\n$1'); }
  s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(b); }).listen(0);
await new Promise((r) => srv.on('listening', r));
const work = async () => { const br = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  for (let job; (job = J.shift());) { const [key, want] = job, slug = key.replace(':empty', '_-empty'), pg = await br.newPage({ viewport: { width: +W, height: +H } });
    try { pg.on('pageerror', (e) => console.log(slug, 'ERR', e.message)); await pg.goto(`http://localhost:${srv.address().port}/${slug}/index.html`); await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 90000 });
      const total = await pg.evaluate(() => window.TOTAL), list = Array.isArray(want) ? want : Array.from({ length: want }, (_, i) => Math.round((i + .5) / want * total));
      for (const f of list) { const d = await pg.evaluate((f) => { window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', .94); }, f); fs.writeFileSync(path.join(out, `${key.replace(':', '_')}_${String(f).padStart(4, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
      console.log(slug, total, 'ok');
    } catch (e) { console.log(slug, 'FAILED', e.message.split('\n')[0]); } await pg.close(); } await br.close(); };
await Promise.all(Array.from({ length: Math.min(+process.env.WORKERS || 3, J.length) }, work)); srv.close();
