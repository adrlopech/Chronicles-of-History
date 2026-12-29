// node scene_check.mjs [every=2] [from-to]   run inside projects/<slug>: checks every Nth output frame with window.checkFrame
// Writes work/scene_check.json and prints each problem once with its frame range (output frames; story frame = F * tempo).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const every = Number(process.argv[2] || 2), range = process.argv[3];
const root = path.resolve('web');
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on('listening', r));
const br = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = async (b_) => { const pg = await b_.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('pageerror', (e) => console.log('ERR', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/index.html`);
  await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 }); return pg; };
const pg = await page(br);
const [total, tempo] = await pg.evaluate(() => [window.TOTAL, window.TEMPO]);
const [a, b] = range ? range.split('-').map(Number) : [0, total - 1];
const frames = []; for (let F = a; F <= b; F += every) frames.push(F);
const open = new Map(), runs = [];
const parts = [], WORKERS = Math.min(4, Math.ceil(frames.length / 80)); let next = 0;   // several browsers check stretches of 40; results are read back in frame order
const work = async (p) => { for (let k; (k = next) * 40 < frames.length;) { next++; parts[k] = await p.evaluate((fs_) => fs_.map((F) => [F, window.checkFrame(F)]), frames.slice(k * 40, k * 40 + 40)); } };
const more = Array.from({ length: Math.max(0, WORKERS - 1) }, async () => { const b2 = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }); try { await work(await page(b2)); } finally { await b2.close(); } });
await Promise.all([work(pg), ...more]);
for (const res of parts) {
  for (const [F, list] of res) for (const it of list) { const key = `${it.type}|${it.a}|${it.b}`, r = open.get(key);
    if (r && F - r.to <= every * 3) { r.to = F; r.n++; } else { const nr = { ...it, from: F, to: F, n: 1 }; open.set(key, nr); runs.push(nr); } }
}
const minRun = { edge: 15, empty: 12, overlap: 6 };   // in checked frames: an edge must last ~1 s, an empty shot ~0.8 s, an overlap ~0.4 s to count
const items = runs.filter((r) => r.n >= (minRun[r.type] ?? 3) || ((r.type === 'cut' || r.type === 'clash') && !minRun[r.type])).sort((x, y) => x.from - y.from);
fs.mkdirSync('work', { recursive: true }); fs.writeFileSync(path.join('work', 'scene_check.json'), JSON.stringify({ tempo, every, items }, null, 1));
const label = { clash: 'PASSES THROUGH', cut: 'CUT THROUGH BY', hidden: 'HEAD HIDDEN BY', subject: 'SUBJECT BLOCKED BY', overlap: 'FACE BEHIND', edge: 'HEAD CUT BY THE', empty: 'SHOT SHOWS' };
for (const r of items) console.log(`  ${String(r.from).padStart(5)}-${String(r.to).padEnd(5)} ${r.type.padEnd(7)} ${r.a} ${label[r.type]} ${r.b}${r.share ? ` (${Math.round(r.share * 100)}%)` : ''}  at ${r.at.join(',')}`);
console.log(items.length ? `SCENE CHECK: ${items.length} problem(s) in ${frames.length} frames checked` : `SCENE CHECK: PASS (${frames.length} frames checked)`);
await br.close(); srv.close(); process.exit(items.length ? 1 : 0);
