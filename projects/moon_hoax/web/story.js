// The Great Moon Hoax (1835). Timed to Raw/voice_tight.wav (77.9 s, 30 fps). Cuts: 1140 "They can't" (Cape of Good Hope), 1429 "Other papers" (back to The Sun).
// The office's back wall holds a giant "telescope lens": the camera flies through it onto the Moon of the articles (no cut).
import * as K from './storykit.js';
const { lerp, lerp3, ramp, smooth, add3, q2, cyc, look, blinkAt, arm, walkPh, bob, move, orbit, follow } = K;
export const FPS = 30, TOTAL = 2336;
const MZ = -40, CX = 200;

const CAST = {
  newsboy: { kid: true, outfit: 'school', top: '#8a6a4a', hat: 'flatcap', hatCol: '#5a3a24' },
  newsboy2: { kid: true, outfit: 'overalls', top: '#4a5a7a', hat: 'cap', hatCol: '#b5243a' },
  r1: { outfit: 'suit', top: '#26304d', tie: '#f7f4ee', hat: 'tophat', moustache: '#3a2418' },
  r2: { outfit: 'dress', top: '#7a4fa0', hairStyle: 'ladyhat', hatCol: '#f2c14e', hair: '#6b4226' },
  r3: { outfit: 'overalls', top: '#3f6f4a', hat: 'flatcap', hatCol: '#3a2418', beard: '#6b4226' },
  r4: { outfit: 'dress', top: '#e0583a', hairStyle: 'bun', hair: '#2b211c' },
  r5: { outfit: 'suit', top: '#6b4e36', tie: '#b5243a', hat: 'bowler', hair: '#c9c2b8', moustache: '#c9c2b8' },
  locke: { outfit: 'suit', top: '#3a4a6a', tie: '#f2c14e', hairStyle: 'curly', hair: '#8a4a2a' },
  editor: { outfit: 'suit', top: '#7a2f3a', tie: '#f2c14e', hairStyle: 'bald', hair: '#5a4a3a', moustache: '#5a4a3a' },
  herschel: { outfit: 'suit', top: '#2b2f3d', tie: '#f7f4ee', hairStyle: 'curly', hair: '#5a3a24' },
  bat1: { outfit: 'batfur', top: '#8a5a3a', hair: '#5a3a24' },
  bat2: { outfit: 'batfur', top: '#a06a4a', hairStyle: 'long', hair: '#3a2418' },
  bat3: { outfit: 'batfur', top: '#7a4a3a', hairStyle: 'spiky', hair: '#2b211c' },
  beaver: { kid: true, outfit: 'beaverfur', top: '#8a5a32', hair: '#6b4226' },
};
const CROWD = [['r1', -1.6, 1.2], ['r2', -0.6, 2.0], ['r3', 0.8, 1.6], ['r4', 1.9, 2.3], ['r5', 2.8, 1.0]];
const NB = [-2.6, 0, 2.4], LOCKE = [-4.4, 0, 0.55], ED = [3.4, 0, -2.6], HER = [CX + 0.9, 0, -0.5];
const BISON = [[-3.0, 0.6], [-0.8, -0.4], [1.4, 0.7], [3.4, -0.5]].map(([x, z]) => [x, 0, MZ + z]);
const BATS = [[-1.2, 2.4, -4.2], [1.4, 3.0, -5.2], [3.4, 2.0, -3.8], [-3.2, 1.8, -3.4]].map(([x, y, z]) => [x, y, MZ + z]);
const batFly = (f, i) => { const [x, y, z] = BATS[i]; return [x + 1.6 * Math.sin(f * 0.02 + i * 1.7), y + 0.3 * Math.sin(f * 0.11 + i), z + 0.6 * Math.cos(f * 0.02 + i)]; };
const GOAT = [-3.2, 0, MZ + 2.4], BEAV = [[0.6, 1.0], [1.8, 1.6], [3.0, 0.8]].map(([x, z]) => [x, 0, MZ + z]), TEMPLE = [5.5, 2.2, MZ - 9.5];
const L = [0, 2.1, -5];

const SEG = [
  { id: 'intro', a: 0, b: 53, set: 'office', cam: orbit(add3(NB, [0.6, 1.0, -0.6]), 3.0, 2.7, 0.6, 0.25, 1.6, 1.5, 44, [3, -1]) },
  { id: 'paper', a: 54, b: 104, set: 'office', cam: move([-4.2, 2.2, -0.6], [-4.9, 2.3, -1.5], [-6.85, 2.5, -2.4], [-6.85, 2.5, -2.4], [42, 34], [-1, 1]) },
  { id: 'people', a: 105, b: 151, set: 'office', cam: move([0.6, 1.9, 1.4], [0.2, 2.0, -0.8], [0, 2.1, -20], [0, 2.0, -30], [46, 40], [1, -1]) },
  { id: 'wings', a: 152, b: 196, set: 'office', cam: move([-4.2, 2.3, 2.6], [-4.9, 2.4, 2.1], [-6.84, 2.6, 1.6], [-6.84, 2.6, 1.6], [42, 34], [-1, 1]) },
  { id: 'believes', a: 197, b: 258, set: 'office', cam: orbit([0.4, 1.3, 1.6], 3.4, 3.0, 0.3, -0.3, 1.7, 1.6, 44, [2, -1]) },
  { id: 'sun', a: 259, b: 321, set: 'office', cam: move([1.0, 2.0, 1.8], [0.6, 3.0, -1.2], [0, 2.6, -4.8], [0, 4.1, -4.85], [44, 40], [-1, 1]) },
  { id: 'cheap', a: 322, b: 355, set: 'office', cam: move([-1.8, 1.25, 3.8], [-2.1, 1.2, 3.5], add3(NB, [0, 0.9, 0]), add3(NB, [0, 0.9, 0]), 36, [1, -1]) },
  { id: 'prints', a: 356, b: 394, set: 'office', cam: move([2.6, 1.8, -0.8], [3.2, 1.9, -1.6], [4.6, 1.3, -3.4], [4.6, 1.5, -3.4], [42, 38], [-1, 2]) },
  { id: 'herschel', a: 395, b: 450, set: 'office', cam: move([4.0, 2.2, -0.8], [4.9, 2.3, -1.7], [6.84, 2.5, -2.4], [6.84, 2.5, -2.4], [42, 34], [1, -1]) },
  { id: 'scope', a: 451, b: 505, set: 'office', cam: orbit([-2.4, 1.4, -2.6], 2.6, 2.3, 1.2, 0.6, 1.8, 1.9, 42, [-1, 1]) },
  { id: 'upclose', a: 506, b: 549, set: 'office', cam: move([0, 2.1, -0.5], [0, 2.2, -8.0], [0, 2.1, -20], [0, 2.0, -30], [44, 50], [0, -2]), ease: (t) => t * t },
  { id: 'day1', a: 550, b: 592, set: 'moon', cam: move([0, 2.3, -9.0], [-0.8, 2.2, -30.5], [0, 2.0, -32], [-1.5, 2.6, MZ - 3.4], [50, 42], [-2, 1]) },
  { id: 'seas', a: 593, b: 625, set: 'moon', cam: move([2.0, 2.6, MZ - 12], [3.0, 2.4, MZ - 15], [1, 0.4, MZ - 26], [0, 0.3, MZ - 28], 46, [1, -1]) },
  { id: 'herds', a: 626, b: 669, set: 'moon', cam: move([-1.0, 1.8, MZ + 6.5], [0.2, 1.7, MZ + 5.6], [0, 0.9, MZ], [0.4, 0.9, MZ], [46, 42], [-1, 1]) },
  { id: 'bison', a: 670, b: 732, set: 'moon', cam: move([2.4, 1.2, MZ + 3.4], [1.9, 1.15, MZ + 2.8], add3(BISON[2], [0.4, 0.8, 0]), add3(BISON[2], [0.6, 0.8, 0]), [38, 34], [1, -1]) },
  { id: 'goat', a: 733, b: 795, set: 'moon', cam: move([-1.4, 1.4, MZ + 6.0], [-2.0, 1.35, MZ + 5.2], add3(GOAT, [0.4, 1.0, 0]), add3(GOAT, [0.5, 1.0, 0]), [40, 34], [-1, 1]) },
  { id: 'horn', a: 796, b: 832, set: 'moon', cam: move([-2.2, 1.0, MZ + 3.9], [-2.35, 1.0, MZ + 3.7], add3(GOAT, [0.45, 0.85, 0]), add3(GOAT, [0.45, 0.9, 0]), [34, 30], [1, -1]), cinf: 11 },
  { id: 'day4', a: 833, b: 907, set: 'moon', cam: move([0.4, 2.4, MZ + 5], [0.8, 2.8, MZ + 3], [1.0, 2.7, MZ - 4.6], [1.0, 2.6, MZ - 4.6], [44, 40], [-1, 1]) },
  { id: 'furry', a: 908, b: 982, set: 'moon', cam: move([0.2, 2.2, MZ + 2.8], [0.6, 2.5, MZ + 1.4], [0.4, 2.4, MZ - 4.4], [0.6, 2.6, MZ - 4.6], [46, 40], [1, -1]) },
  { id: 'batwings', a: 983, b: 1023, set: 'moon', cam: follow((f) => batFly(f, 0), [0.6, 0.3, 2.6], [0.4, 0.4, 2.2], 38, [-1, 1], [0, 0.9, 0]) },
  { id: 'trees', a: 1024, b: 1069, set: 'moon', cam: follow((f) => batFly(f, 1), [-2.0, 0.6, 3.2], [-1.4, 0.5, 2.8], 42, [2, -1], [0, 0.9, 0]) },
  { id: 'wait', a: 1070, b: 1105, set: 'moon', cam: move([3.6, 2.6, MZ - 1.4], [3.5, 2.5, MZ - 1.8], add3(batFly(1088, 2), [0, 0.9, 0]), add3(batFly(1088, 2), [0, 0.9, 0]), 36, [-1, 1]) },
  { id: 'nobody', a: 1106, b: 1139, set: 'moon', cam: orbit([0.4, 2.8, MZ - 4.4], 4.4, 4.0, 0.2, -0.2, 2.6, 2.8, 46, [1, -1]) },
  // CUT 1: the Cape
  { id: 'cant', a: 1140, b: 1177, set: 'cape', cut: true, cam: move([CX + 2.6, 1.6, 1.6], [CX + 2.2, 1.55, 1.1], add3(HER, [0, 1.3, 0]), add3(HER, [0, 1.35, 0]), [38, 34], [-1, 1]) },
  { id: 'africa', a: 1178, b: 1237, set: 'cape', cam: move([CX - 0.8, 2.0, 5.2], [CX - 1.6, 3.0, 6.2], [CX - 2.2, 1.6, -2.6], [CX - 1, 4, -22], [44, 48], [1, -1]), cinf: 4 },
  { id: 'cape', a: 1238, b: 1272, set: 'cape', cam: move([CX - 2.0, 1.9, -0.4], [CX - 2.4, 1.95, -1.4], [CX - 3.2, 2.0, -3.2], [CX - 3.2, 2.0, -3.2], [40, 34], [-1, 1]) },
  { id: 'letter', a: 1273, b: 1337, set: 'cape', cam: move([CX + 1.2, 1.6, 2.2], [CX + 2.6, 1.8, 4.0], [CX + 1.4, 1.2, -0.3], [CX + 6, 1.2, 16], [40, 44], [1, -1]) },
  { id: 'nophone', a: 1338, b: 1390, set: 'cape', cam: move([CX + 1.9, 1.5, 1.4], [CX + 1.6, 1.5, 1.0], add3(HER, [0, 1.3, 0]), add3(HER, [0, 1.3, 0]), [36, 30], [-1, 1]) },
  { id: 'nocheck', a: 1391, b: 1428, set: 'cape', cam: move([CX + 1.2, 1.6, 1.6], [CX + 0.8, 3.0, 5.0], add3(HER, [0, 1.2, 0]), add3(HER, [-0.4, 1.2, -1]), [40, 46], [1, -1]) },
  // CUT 2: back to The Sun
  { id: 'copy', a: 1429, b: 1490, set: 'office', cut: true, cam: move([2.4, 1.6, 0.2], [2.9, 1.7, -1.0], [3.2, 1.2, -4.4], [3.2, 2.0, -4.8], [44, 40], [-1, 1]) },
  { id: 'sales', a: 1491, b: 1530, set: 'office', cam: move([4.4, 2.2, 2.4], [5.0, 2.3, 1.6], [6.85, 2.2, 1.0], [6.85, 2.4, 1.0], [42, 38], [1, -1]) },
  { id: 'shoot', a: 1531, b: 1570, set: 'office', cam: orbit([0.4, 1.2, 1.6], 3.0, 2.7, -0.3, 0.2, 1.4, 1.6, 44, [-2, 1]) },
  { id: 'six', a: 1571, b: 1637, set: 'office', cam: move([0, 2.2, 1.4], [0, 2.3, -12.0], [0, 2.1, -20], [-2.4, 1.5, MZ + 2.4], [44, 50], [1, -1]), ease: (t) => t * t * (3 - 2 * t) },
  { id: 'unicorn', a: 1638, b: 1663, set: 'moon', cam: move([-2.0, 1.5, MZ + 5.0], [-2.3, 1.45, MZ + 4.6], add3(GOAT, [0.4, 1.0, 0]), add3(GOAT, [0.4, 1.0, 0]), 38, [-1, 1]) },
  { id: 'beavers', a: 1664, b: 1714, set: 'moon', cam: move([2.6, 1.0, MZ + 4.6], [1.6, 1.0, MZ + 4.0], add3(BEAV[1], [0, 0.6, 0]), add3(BEAV[1], [-0.4, 0.6, 0]), [42, 38], [1, -1]) },
  { id: 'temple', a: 1715, b: 1771, set: 'moon', cam: move([3.0, 1.6, MZ - 2.0], [4.0, 2.2, MZ - 4.0], TEMPLE, add3(TEMPLE, [0, 0.8, 0]), [46, 42], [-1, 1]) },
  { id: 'back', a: 1772, b: 1818, set: 'office', cam: move([0, 2.4, -16], [-2.6, 1.7, 2.6], [0, 2.2, 0], add3(LOCKE, [0, 1.3, 0]), [48, 42], [0, -1]), ease: (t) => 1 - (1 - t) * (1 - t) },
  { id: 'locke', a: 1819, b: 1863, set: 'office', cam: move([-3.6, 1.6, 2.4], [-3.9, 1.55, 2.0], add3(LOCKE, [0, 1.35, 0]), add3(LOCKE, [0, 1.35, 0]), [36, 30], [1, -1]) },
  { id: 'admits', a: 1864, b: 1910, set: 'office', cam: move([-4.0, 2.3, -0.4], [-4.8, 2.4, -1.4], [-6.85, 2.5, -2.4], [-6.85, 2.5, -2.4], [42, 34], [-1, 1]) },
  { id: 'admits2', a: 1911, b: 1950, set: 'office', cam: orbit([0.4, 1.3, 1.6], 3.2, 2.8, -0.2, 0.3, 1.6, 1.5, 44, [2, -1]) },
  { id: 'apology', a: 1951, b: 1990, set: 'office', cam: move([2.0, 1.7, -0.6], [2.4, 1.65, -1.2], add3(ED, [0, 1.3, 0]), add3(ED, [0, 1.3, 0]), [40, 34], [-1, 1]) },
  { id: 'apology2', a: 1991, b: 2020, set: 'office', cam: move([3.0, 1.8, -1.2], [3.4, 1.9, -1.8], [4.6, 1.4, -3.4], [4.6, 1.3, -3.4], 40, [1, -1]) },
  { id: 'hersch2', a: 2021, b: 2085, set: 'office', cam: move([3.8, 2.2, 0.6], [4.6, 2.3, -0.6], [6.84, 2.5, -2.4], [6.84, 2.5, -1.0], [44, 40], [-1, 1]) },
  { id: 'pestered', a: 2086, b: 2130, set: 'office', cam: move([5.0, 2.4, 1.2], [5.4, 2.45, 0.9], [6.85, 2.5, 0.6], [6.85, 2.5, 0.6], [38, 32], [1, -1]) },
  { id: 'hoax', a: 2131, b: 2175, set: 'office', cam: move([3.8, 2.0, 2.4], [2.6, 1.9, 2.8], [6.85, 2.4, 0.6], [0, 1.5, 0.6], [42, 46], [-1, 1]) },
  { id: 'today', a: 2176, b: 2235, set: 'office', cam: move([0.2, 1.8, 4.2], [0.1, 1.6, 3.2], [0, 1.4, 0.6], [0, 1.5, 0.6], [46, 40], [1, -1]) },
  { id: 'scroll', a: 2236, b: 2290, set: 'office', cam: move([0.3, 1.6, 2.6], [0.2, 1.55, 2.2], [0, 1.5, 0.65], [0, 1.5, 0.65], [38, 34], [-1, 1]) },
  { id: 'final', a: 2291, b: 2335, set: 'office', cam: move([1.6, 1.7, 3.6], [1.2, 1.65, 3.0], [0.6, 1.5, 0.6], [0.7, 1.6, 0.6], [44, 38], [1, -1]) },
];
const KICKS = [{ f: 159, a: 0.02 }, { f: 908 }, { f: 1145, a: 0.02 }, { f: 1530 }, { f: 1897, a: 0.03 }];
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, KICKS);
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = {
  office: { ...K.LIGHT.warmHall, az: 140, fog: '#e8dcc4', fogNear: 40, fogFar: 200 },
  moon: { ...K.LIGHT.night, sky: '#b8b0f0', ground: '#6a7a6a', hemi: 1.25, sunI: 1.3, skyTop: '#1a1a4a', skyHor: '#7a6ab0', fog: '#5a5090', fogNear: 30, fogFar: 160, sat: 1.15 },
  cape: { ...K.LIGHT.tropic, az: 110 },
};
export const lightFor = K.buildLightFor(SEG, LIGHTS);

// ---------- world ----------
const pop = (f, a, k = 10) => { const t = ramp(f, a, a + k); return f < a ? 0.001 : t < 1 ? 1.15 * Math.sin(t * Math.PI / 2) : 1 + 0.15 * Math.exp(-(f - a - k) * 0.25) * Math.cos((f - a - k) * 0.8); };
const pulse = (f, per = 16) => { const t = (f % per) / per; return t < 0.25 ? Math.sin(t / 0.25 * Math.PI) : 0; };
export const worldAt = (f) => {
  const S = shotAt(f), W = { obj: {} };
  const hi = f < 160 ? 0 : f < 1897 ? 1 : 2; for (let i = 0; i < 3; i++) W.obj['head' + i] = { vis: i === hi };
  W.obj.platen = { y: 1.45 - 0.42 * (f >= 356 && f < 420 ? pulse(f) : 0) };
  for (let i = 0; i < 10; i++) { const f0 = 362 + i * 6, t = (f - f0) / 30; if (t < 0 || t > 1) continue; W.obj['sh' + i] = { x: 4.6 - t * (1.5 + i * 0.3), y: 1.1 + 2.0 * Math.sin(t * Math.PI), z: -3.4 + t * (1.5 + (i % 3)), rx: t * 5, ry: i + t * 3 }; }
  const days = [552, 626, 750, 859, 1715]; days.forEach((d, i) => { W.obj['day' + i] = { s: pop(f, d) }; });
  W.obj.rivals = { s: pop(f, 1441) };
  for (let i = 0; i < 4; i++) W.obj['bar' + i] = { sx: 1, sy: Math.max(0.001, (0.25 + i * 0.35) * smooth(ramp(f, 1493 + i * 6, 1520 + i * 6))) };
  W.obj.letter = { s: pop(f, 2089) };
  W.obj.phone = f < 2176 ? { y: -10 } : { s: pop(f, 2176, 12) };
  const sc = f < 2236 ? 0 : smooth(ramp(f, 2236, 2300)) * 2.2; W.obj.scroll = { y: 1.45 + sc };
  W.obj.ship = { x: CX + 6 + (f > 1290 ? (f - 1290) * 0.08 : 0), z: 16 + (f > 1290 ? (f - 1290) * 0.05 : 0) };
  W.obj.mail = { vis: f >= 1140 && f < 1300 };
  if (S.id === 'prints') { W.puffs = K.burst(f, 362, [4.6, 1.2, -3.4], 8, 0.4, 16, 0.08, 0.4); W.puffColor = '#f4efe0'; }
  if (S.id === 'upclose' || S.id === 'six') W.rings = K.ripple(f, S.a + 6, [0, 2.1, -4.9], 3, 10, 1.8).map((r) => ({ ...r, tx: 0, ty: 2.1, tz: 10 }));
  if (S.id === 'shoot') { W.puffs = K.burst(f, 1531, [0.4, 2.2, 1.6], 12, 1.4, 28, 0.08, 1.2); W.puffColor = '#f2c14e'; }
  if (S.id === 'final') W.rings = K.ripple(f, 2314, [0.6, 1.9, 0.7], 2, 8, 1.0);
  return W;
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], P = K.cardMaker(T, CAST, out), id = S.id, set = S.light;
  const custom = (key, draw, pos, extra = {}) => out.push({ key, draw: (p) => { const g = p.g; g.save(); g.translate(300, 975); g.scale(0.72, 0.72); draw(g); g.restore(); }, x: pos[0], y: pos[1], z: pos[2], s: 1.25, ...extra });
  const bat = (who, opts, pos, extra = {}) => { const fl = opts.flap || 0; out.push({ key: who + JSON.stringify(opts), draw: (p) => { const g = p.g; g.save(); g.translate(300, 975); g.scale(1.15, 1.15);
    g.save(); g.scale(0.74, 1); T.batwings(g, fl); g.restore(); T.rick(g, CAST[who], opts); g.restore(); }, x: pos[0], y: pos[1], z: pos[2], blob: false, ...extra }); };
  const beaver = (opts, pos) => out.push({ key: 'bv' + JSON.stringify(opts), draw: (p) => { const g = p.g; g.save(); g.translate(300, 975); g.scale(1.15, 1.15); T.beavertail(g); T.rick(g, CAST.beaver, opts); g.restore(); }, x: pos[0], y: pos[1], z: pos[2] });
  if (set === 'office') {
    const moonish = f >= 506 && f < 560 || f >= 1600 && f < 1800;
    if (!moonish || id === 'back') {
      P('newsboy', { expr: cyc(f, 1, ['beam', 'grin'], 14), R: 'holdUp', propR: 'book', L: 'wave', talk: f < 260 ? f % 8 < 4 : false, blink: blinkAt(f, 1), look: 0.3 }, NB);
      if (f >= 259) P('newsboy2', { expr: 'grin', R: 'holdUp', propR: 'coin', L: 'up', blink: blinkAt(f, 2) }, [-1.9, 0, 3.2]);
      const shock = ['believes', 'admits2', 'shoot', 'copy'].includes(id);
      CROWD.forEach(([who, x, z], i) => P(who, { expr: id === 'admits2' ? cyc(f, i, ['angry', 'shock', 'laugh'], 12) : shock ? cyc(f, i, ['shock', 'beam', 'think'], 12) : cyc(f, i, ['think', 'smile', 'grin'], 20),
        R: 'holdUp', propR: i % 2 ? 'book' : 'envelope', L: id === 'shoot' ? 'up' : i % 3 === 0 ? 'chin' : 'hang', blink: blinkAt(f, i + 4), look: look(f, i, 0.4) }, [x, id === 'shoot' ? bob(f, i, 0.06) : 0, z]));
      P('locke', { expr: ['locke', 'back'].includes(id) ? 'smugsmile' : id === 'admits' ? 'sly' : 'think', R: 'holdUp', propR: 'book', L: id === 'locke' ? 'wave' : 'chin', blink: blinkAt(f, 3), look: 0.4 }, LOCKE);
      P('editor', { expr: id === 'apology' || id === 'apology2' ? 'smirk' : id === 'sales' || id === 'shoot' ? 'beam' : cyc(f, 5, ['grin', 'think'], 20), R: id === 'apology' ? 'cross' : 'holdUp', propR: id === 'apology' ? undefined : 'cash',
        L: id === 'apology' ? 'cross' : 'hip', blink: blinkAt(f, 5), look: -0.3 }, ED);
      if (id === 'final') bat('bat1', { expr: 'sly', L: 'wave', R: 'hang', flap: 0.5 + 0.5 * Math.sin(f * 0.5), blink: blinkAt(f, 7) }, [1.3, 0, 0.9]);
    }
  } else if (set === 'moon') {
    if (['herds', 'bison', 'day1', 'seas', 'day4'].includes(id)) BISON.forEach((p, i) => custom('bi' + i + (f >> 1), (g) => T.bison(g, {}, { walk: f * 0.12 + i, blink: blinkAt(f, i + 3), flip: i % 2 === 1 }), add3(p, [Math.sin(f * 0.01 + i) * 0.4, 0, 0])));
    if (['goat', 'horn', 'day4', 'unicorn', 'herds'].includes(id)) custom('goat' + (f >> 1), (g) => T.goat(g, {}, { walk: f * 0.1, blink: blinkAt(f, 8) }), GOAT, { s: 1.15 });
    if (['furry', 'batwings', 'trees', 'wait', 'nobody', 'day4'].includes(id)) BATS.forEach((_, i) => { const flap = 0.5 + 0.5 * Math.sin(f * 0.45 + i);
      bat(['bat1', 'bat2', 'bat3', 'bat1'][i], { expr: id === 'wait' || id === 'nobody' ? cyc(f, i, ['sly', 'smirk', 'grin'], 14) : cyc(f, i, ['beam', 'laugh'], 12), L: id === 'nobody' ? 'hip' : 'up', R: id === 'wait' && i === 2 ? 'wave' : 'up', flap, blink: blinkAt(f, i + 9) }, batFly(f, i)); });
    if (['beavers', 'temple', 'unicorn'].includes(id)) BEAV.forEach((p, i) => beaver({ expr: cyc(f, i, ['grin', 'smile'], 15), walk: walkPh(f, 0.1, i), L: 'hang', R: i === 1 ? 'wave' : 'hang', blink: blinkAt(f, i + 12) }, add3(p, [-0.004 * (f - 1664), 0, 0])));
  } else {
    P('herschel', { expr: id === 'nophone' ? 'think' : id === 'cant' ? 'smile' : cyc(f, 2, ['think', 'smile'], 20), R: id === 'nophone' || id === 'letter' ? 'holdUp' : 'point', propR: id === 'nophone' || id === 'letter' ? 'envelope' : undefined,
      L: id === 'nophone' ? 'up' : 'chin', blink: blinkAt(f, 2), look: -0.4 }, HER);
  }
  return out;
};
export const fxAt = () => [];
