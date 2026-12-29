// GPU render on Windows: node render_pc.mjs frames 0-2994
// Several browser processes share the work: each takes the next short run of consecutive frames until none are left (engine/parts/50_tail.js makes
// every frame independent of the order). WORKERS=n sets how many (default 3, which already fills an RTX 4060; each needs about 0.9 GB of video memory). RESUME=1 skips existing frames.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const [,, outdir = 'frames', spec = '0-2994'] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
const [a, b] = spec.split('-').map(Number), RUN = 24;
const file = (f) => path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`);
const todo = []; for (let f = a; f <= b; f++) if (!(process.env.RESUME && fs.existsSync(file(f)) && fs.statSync(file(f)).size > 0)) todo.push(f);
const runs = []; for (let i = 0; i < todo.length; i += RUN) runs.push(todo.slice(i, i + RUN));
const N = Math.max(1, Math.min(+process.env.WORKERS || 3, runs.length));
const root = path.resolve('web');
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const BRAVE = [process.env['ProgramFiles'] + '\\BraveSoftware\\Brave-Browser\\Application\\brave.exe', process.env['LOCALAPPDATA'] + '\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'];
const OPTS = [['Microsoft Edge', { channel: 'msedge' }], ...BRAVE.filter((p) => fs.existsSync(p)).map((p) => ['Brave', { executablePath: p }]), ['Chromium', {}]];
let pick = null;   // the first browser that starts is used by every worker
const CACHE = process.env.RENDER_CACHE || path.join(os.tmpdir(), 'chronicles_render_cache');   // one browser profile per process: keeps the compiled shaders between renders
const open = (o, k) => chromium.launchPersistentContext(path.join(CACHE, String(k)), { ...o, args: ARGS, viewport: { width: 1080, height: 1920 } }).catch(() =>
  chromium.launchPersistentContext('', { ...o, args: ARGS, viewport: { width: 1080, height: 1920 } }));   // profile in use by another render: a temporary one
const launch = async (k) => { if (pick) return open(pick, k);
  for (const [name, o] of OPTS) { try { const br = await open(o, k); pick = o; console.log('Using ' + name); return br; } catch (e) { console.log(name + ' not available'); } }
  throw new Error('no browser could be started'); };
const t0 = Date.now(); let n = 0;
const worker = async (br, k) => {
  const pg = await br.newPage();
  let err = null; pg.on('pageerror', e => { err = e; console.log('ERR', e.message); });
  await pg.goto(`http://localhost:${srv.address().port}/index.html`);
  await pg.waitForFunction(() => window.ready, null, { timeout: 180000 });
  if (!k) console.log('GPU:', await pg.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const d = g && g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; }), `| ${N} processes`);
  for (let run; (run = runs.shift());) for (const f of run) {
    const d = await pg.evaluate((f) => { window.renderFrame(f); const c = document.getElementById('c'), gl = c.getContext('webgl2'); if (gl && gl.isContextLost()) throw new Error('GPU context lost (try fewer WORKERS)'); return c.toDataURL('image/jpeg', 0.95); }, f);
    fs.writeFileSync(file(f) + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(file(f) + '.tmp', file(f)); n++;   // a stopped render never leaves half a frame
    if (n % 100 === 0) console.log(`${n}/${todo.length} frames  ${((Date.now() - t0) / n / 1000).toFixed(3)} s/frame`);
  }
};
const brs = []; let bad = null;
try { if (N && runs.length) { brs.push(await launch(0)); brs.push(...await Promise.all(Array.from({ length: N - 1 }, (_, i) => launch(i + 1)))); await Promise.all(brs.map(worker)); } } catch (e) { bad = e; }
await Promise.allSettled(brs.map((x) => x.close())); srv.close();
if (bad) { console.error('render stopped: ' + bad.message); process.exit(1); }
console.log(`done ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
