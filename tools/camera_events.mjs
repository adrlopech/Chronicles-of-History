// Camera events for the auto sound layer: node tools/camera_events.mjs projects/<slug> [--hi 22]
// Samples camAt(f) from web/story.js and writes work/camera_events.json:
//   speed: on-screen motion per frame (px at 1920 high), moves: fast camera moves [{f0, f1, fp, px, dir}], cuts: hard-cut frames.
// dir = +1 when the picture sweeps to the right (camera turns/slides left), -1 the other way: the whoosh pans with it.
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';

const proj = path.resolve(process.argv[2] || '.');
const hi = Number(process.argv.includes('--hi') ? process.argv[process.argv.indexOf('--hi') + 1] : 22);
const S = await import(pathToFileURL(path.join(proj, 'web', 'story.js')).href);
const H = 1920, rx = (a) => a * Math.PI / 180, TOTAL = S.TOTAL;
const sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

function motion(A, B) {
  const dA = sub(A.look, A.pos), dB = sub(B.look, B.pos), la = len(dA), lb = len(dB), fovR = rx(A.fov);
  const turn = Math.acos(Math.min(1, Math.max(-1, dot(dA, dB) / (la * lb)))) / fovR;
  const right = [-dA[2] / la, 0, dA[0] / la];                       // camera right vector on the ground plane
  const mv = sub(B.pos, A.pos), fw = dot(mv, dA) / la, perp = len(mv.map((v, i) => v - dA[i] / la * fw));
  const slide = perp / Math.max(la, 0.5) / fovR + Math.abs(fw) / Math.max(la, 0.5) * 0.5;      // sideways slide + dolly in/out
  const zoom = Math.abs(A.fov - B.fov) / A.fov / 2, roll = Math.abs(rx((A.roll || 0) - (B.roll || 0))) * 0.5;
  const yaw = (dA[0] * dB[2] - dA[2] * dB[0]);                       // > 0: camera turns left
  const side = dot(mv, right);                                       // > 0: camera slides right
  return { px: (turn + slide + zoom + roll) * H, dir: Math.sign(yaw * 40 - side) || 1, step: len(mv) + len(sub(A.look, B.look)) / 2 };
}

const cams = Array.from({ length: TOTAL + 1 }, (_, f) => S.camAt(f));
const M = Array.from({ length: TOTAL }, (_, f) => motion(cams[f], cams[f + 1]));
// a hard cut is one isolated jump; a run of big steps is a fast flight (a whip), which is exactly where the whoosh goes
const isCut = (f) => M[f].step > 1.2 && M[f].step > 4 * Math.max(M[f - 1]?.step ?? 0, M[f + 1]?.step ?? 0);
const speed = [], dirs = [], cuts = [];
for (let f = 0; f < TOTAL; f++) { if (isCut(f)) { cuts.push(f + 1); speed.push(0); dirs.push(0); continue; }
  speed.push(Math.round(M[f].px * 10) / 10); dirs.push(M[f].dir); }
const sm = speed.map((_, f) => (speed[Math.max(0, f - 1)] + speed[f] + speed[Math.min(TOTAL - 1, f + 1)]) / 3);
const moves = [];
for (let f = 0; f < TOTAL; f++) {
  if (sm[f] < hi) continue;
  let f1 = f; while (f1 + 1 < TOTAL && sm[f1 + 1] >= hi * 0.6) f1++;
  let fp = f; for (let g = f; g <= f1; g++) if (sm[g] > sm[fp]) fp = g;
  const dsum = dirs.slice(f, f1 + 1).reduce((s, d, k) => s + d * speed[f + k], 0);
  moves.push({ f0: f, f1, fp, px: Math.round(sm[fp]), dir: dsum >= 0 ? 1 : -1 }); f = f1 + 1;
}
const sorted = [...speed].sort((a, b) => a - b), pct = (p) => sorted[Math.floor(p * (sorted.length - 1))];
fs.mkdirSync(path.join(proj, 'work'), { recursive: true });
const r3 = (v) => Math.round(v * 1000) / 1000;
const cam = cams.map((c) => [...c.pos.map(r3), ...c.look.map(r3), r3(c.fov), r3(c.roll || 0)]);   // per frame: pos, look, fov, roll (for SFX panning)
fs.writeFileSync(path.join(proj, 'work', 'camera_events.json'), JSON.stringify({ fps: 30, total: TOTAL, hi, speed, moves, cuts, cam }));
console.log(`camera: ${moves.length} fast moves (>= ${hi} px/frame), ${cuts.length} cuts; speed p50 ${pct(0.5)} p90 ${pct(0.9)} max ${sorted[sorted.length - 1]} px/frame`);
