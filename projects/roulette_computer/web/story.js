// Thorp & Shannon's roulette computer (1961). Timed to Raw/voice_tight.wav (76.9 s, 30 fps). One cut: 2180 "Today" (museum).
// The casino and Shannon's basement are joined by a doorway: the camera flies between them (no cuts).
import * as K from './storykit.js';
const { lerp, lerp3, ramp, smooth, add3, q2, cyc, look, blinkAt, arm, walkPh, bob, move, orbit, follow } = K;
export const FPS = 30, TOTAL = 2306;
const LX = 14, MX = 200;

const CAST = {
  thorp: { outfit: 'suit', top: '#3a4a6a', tie: '#b5243a', hair: '#3a2418' },
  shannon: { outfit: 'suit', top: '#6a6a72', tie: '#3a6fd1', hairStyle: 'curly', hair: '#b8b4ac' },
  croupier: { outfit: 'suit', top: '#1f1a1c', tie: '#b5243a', hair: '#1f1a1c', moustache: '#1f1a1c' },
  woman: { outfit: 'dress', top: '#b5243a', hairStyle: 'bun', hair: '#f2c14e' },
  g1: { outfit: 'suit', top: '#e0d4b0', tie: '#3a2418', hat: 'straw', hatCol: '#d9c08a', moustache: '#6b4226' },
  g2: { outfit: 'dress', top: '#3a6fd1', hairStyle: 'ladyhat', hatCol: '#f4f0e8', hair: '#2b211c' },
  g3: { outfit: 'suit', top: '#7a4fa0', tie: '#f2c14e', hairStyle: 'bald', hair: '#9a948a', glasses: 'round' },
  visitor: { outfit: 'hoodie', top: '#3f8f4f', print: '#f4f0e8', hairStyle: 'curly', hair: '#2b211c' },
  visitor2: { kid: true, outfit: 'tee', top: '#e0583a', hairStyle: 'pigtails', hair: '#6b4226' },
  guide: { outfit: 'suit', top: '#26304d', tie: '#7fd8ff', hairStyle: 'bun', hair: '#8a5a32', glasses: 'round' },
};
const TB = [0, 0.85, -1.6], WH = [-1.0, 0.95, -1.6], TH = [1.5, 0, -0.35], SH = [-1.9, 0, -0.25], WO = [0.3, 0, -0.15], CR = [0, 0, -2.6];
const THL = [LX - 1.3, 0, -1.4], SHL = [LX + 0.4, 0, -2.7], W2 = [LX - 2.6, 0.95, -2.4], COMP = [LX + 0.5, 0.92, -3.5];
const walkIn = (f, i) => lerp3([-4.6 + i * 0.9, 0, 4.2], i ? [-1.9, 0, 0.2] : [1.5, 0, 0.2], smooth(ramp(f, 30, 84)));
const DOOR = [8, 1.6, 0.4];

const SEG = [
  { id: 'intro', a: 0, b: 34, set: 'casino', cam: move([0.4, 2.7, 5.4], [0.3, 2.6, 4.4], [0, 3.7, -5.8], [0, 1.6, -2.0], [48, 44], [-1, 1]), cinf: 4 },
  { id: 'walk', a: 35, b: 82, set: 'casino', cam: follow((f) => lerp3(walkIn(f, 0), walkIn(f, 1), 0.5), [0.4, 1.6, 3.4], [0.6, 1.6, 2.8], 46, [2, -1], [0, 1.2, 0]) },
  { id: 'casino', a: 83, b: 117, set: 'casino', cam: orbit([0, 1.0, -1.6], 4.2, 3.8, 0.4, 0.1, 2.0, 1.8, 44, [1, -1]) },
  { id: 'hidden', a: 118, b: 166, set: 'casino', cam: move([0.0, 1.5, 2.6], [-0.2, 1.4, 2.0], [-0.2, 1.0, -0.3], [-0.2, 1.0, -0.3], [44, 40], [-1, 1]) },
  { id: 'shoe', a: 167, b: 219, set: 'casino', cam: move([-1.2, 0.35, 0.8], [-1.4, 0.3, 0.5], [-1.75, 0.05, -0.35], [-1.75, 0.05, -0.35], [38, 32], [1, -1]), cinf: 11 },
  { id: 'works', a: 220, b: 262, set: 'casino', cam: move([-0.4, 1.5, -0.6], [-0.6, 1.4, -0.9], add3(WH, [0, 0.05, 0]), add3(WH, [0, 0.05, 0]), [40, 34], [-1, 2]) },
  { id: 'door', a: 263, b: 300, set: 'lab', cam: move([4.2, 1.7, 1.6], [LX - 3.2, 1.7, 1.2], DOOR, add3(THL, [0, 1.2, 0]), [46, 44], [0, -2]) },
  { id: 'thorp', a: 301, b: 339, set: 'lab', cam: move([LX - 0.6, 1.55, 0.4], [LX - 0.8, 1.5, 0.0], add3(THL, [0, 1.3, 0]), add3(THL, [0, 1.3, 0]), [36, 32], [1, -1]) },
  { id: 'blackjack', a: 340, b: 373, set: 'lab', cam: move([LX - 2.6, 1.6, -1.2], [LX - 2.8, 1.5, -1.5], [LX - 2.8, 0.97, -1.72], [LX - 2.8, 0.97, -1.72], [38, 32], [-1, 1]), cinf: 11 },
  { id: 'shannon', a: 374, b: 414, set: 'lab', cam: move([LX + 1.4, 1.6, -1.0], [LX + 1.2, 1.55, -1.4], add3(SHL, [0, 1.3, 0]), add3(SHL, [0, 1.35, 0]), [38, 32], [-1, 1]) },
  { id: 'theory', a: 415, b: 446, set: 'lab', cam: move([LX - 2.6, 2.2, -3.6], [LX - 3.0, 2.3, -4.2], [LX - 3.4, 2.5, -5.85], [LX - 3.4, 2.6, -5.85], [42, 36], [1, -1]) },
  { id: 'phone', a: 447, b: 490, set: 'lab', cam: move([LX - 3.0, 2.0, -4.0], [LX - 3.6, 2.0, -4.4], [LX - 3.4, 2.05, -5.85], [LX - 3.4, 2.05, -5.85], [40, 34], [-1, 1]) },
  { id: 'today1', a: 491, b: 528, set: 'lab', cam: orbit(add3(SHL, [-0.4, 1.2, 0]), 2.6, 2.3, 0.6, 0.2, 1.6, 1.5, 42, [1, -1]) },
  { id: 'idea', a: 529, b: 581, set: 'lab', cam: move([LX - 0.2, 1.6, 0.8], [LX - 0.6, 1.55, 0.4], add3(THL, [0, 1.3, 0]), add3(THL, [0, 1.4, 0]), [40, 34], [-1, 2]) },
  { id: 'ball', a: 582, b: 621, set: 'lab', cam: move([LX - 2.0, 1.6, -1.6], [LX - 2.2, 1.5, -1.8], W2, W2, [38, 32], [1, -1]), cinf: 11 },
  { id: 'physics', a: 622, b: 662, set: 'lab', cam: orbit(W2, 1.6, 1.4, 0.6, 1.4, 1.75, 1.6, 40, [-1, 1]) },
  { id: 'time', a: 663, b: 714, set: 'lab', cam: move([LX - 0.4, 1.6, 0.8], [LX - 1.0, 1.6, 0.6], add3(THL, [-0.4, 1.1, -0.4]), add3(THL, [-0.6, 1.0, -0.6]), 44, [1, -1]) },
  { id: 'lands', a: 715, b: 753, set: 'lab', cam: move([LX - 2.4, 1.3, -1.9], [LX - 2.5, 1.25, -2.0], W2, W2, [32, 28], [-1, 1]), cinf: 11 },
  { id: 'build', a: 754, b: 811, set: 'lab', cam: move([LX + 1.6, 1.7, -1.4], [LX + 1.0, 1.6, -2.0], add3(COMP, [0, 0.3, 0]), COMP, [42, 36], [1, -1]) },
  { id: 'basement', a: 812, b: 839, set: 'lab', cam: move([LX + 3.6, 2.4, 3.4], [LX + 3.2, 2.2, 2.8], [LX - 0.4, 1.4, -3.0], [LX - 0.4, 1.6, -5.8], 48, [-1, 1]) },
  { id: 'transistors', a: 840, b: 887, set: 'lab', cam: move([LX + 0.75, 1.25, -3.15], [LX + 0.6, 1.15, -3.25], COMP, COMP, [36, 30], [1, -1]), cinf: 11 },
  { id: 'cigs', a: 888, b: 933, set: 'lab', cam: move([LX + 0.7, 1.15, -2.9], [LX + 0.8, 1.2, -2.85], [LX + 0.65, 0.93, -3.5], [LX + 0.7, 0.95, -3.5], [38, 36], [-1, 1]) },
  { id: 'back', a: 934, b: 980, set: 'casino', cam: move([LX - 3.6, 1.7, 1.0], [2.4, 1.6, 1.8], DOOR, add3(SH, [0, 1.3, 0]), [44, 46], [0, 2]) },
  { id: 'taps', a: 981, b: 1030, set: 'casino', cam: move([-0.8, 1.4, 1.6], [-1.1, 1.35, 1.2], add3(SH, [0, 1.3, 0]), add3(SH, [0, 1.3, 0]), [38, 34], [-1, 1]) },
  { id: 'toe', a: 1031, b: 1067, set: 'casino', cam: move([-1.3, 0.3, 0.4], [-1.4, 0.28, 0.25], [-1.75, 0.05, -0.35], [-1.75, 0.05, -0.35], [34, 30], [1, -1]), cinf: 11 },
  { id: 'math', a: 1068, b: 1112, set: 'casino', cam: move([2.4, 1.5, 1.2], [2.1, 1.45, 0.8], add3(TH, [0, 1.3, 0]), add3(TH, [0, 1.35, 0]), [38, 32], [1, -1]) },
  { id: 'note', a: 1113, b: 1160, set: 'casino', cam: move([2.4, 1.75, 0.9], [2.2, 1.72, 0.7], add3(TH, [0.15, 1.55, 0]), add3(TH, [0.15, 1.55, 0]), [36, 32], [-1, 1]) },
  { id: 'wire', a: 1161, b: 1219, set: 'casino', cam: orbit(add3(TH, [0, 1.4, 0]), 1.6, 1.4, 0.9, 0.4, 1.45, 1.4, 36, [1, -1]) },
  { id: 'wait', a: 1220, b: 1276, set: 'casino', cam: move([0.6, 1.5, 1.6], [0.5, 1.45, 1.1], add3(WO, [0, 1.3, 0]), add3(WO, [0, 1.3, 0]), [40, 34], [-1, 1]) },
  { id: 'vegas', a: 1277, b: 1305, set: 'casino', cam: move([3.6, 3.2, 4.4], [2.6, 3.0, 4.6], [0, 1.0, -1.6], [-0.6, 1.0, -1.6], 48, [1, -1]) },
  { id: 'yes', a: 1306, b: 1362, set: 'hush', cam: move([2.6, 1.7, 1.2], [2.4, 1.7, 0.9], add3(TH, [0, 1.4, 0]), add3(TH, [0, 1.45, 0]), [38, 34], [-1, 1]) },
  { id: 'snap', a: 1363, b: 1399, set: 'hush', cam: move([2.3, 1.7, 0.8], [2.2, 1.7, 0.6], add3(TH, [0.12, 1.5, 0]), add3(TH, [0.12, 1.5, 0]), [36, 32], [1, -1]) },
  { id: 'paint', a: 1400, b: 1450, set: 'hush', cam: move([-0.8, 1.4, 1.2], [-1.0, 1.4, 0.8], add3(SH, [0, 1.35, 0]), add3(SH, [0, 1.35, 0]), [36, 32], [-1, 1]) },
  { id: 'gum', a: 1451, b: 1513, set: 'hush', cam: orbit([0, 1.2, -0.3], 3.0, 2.6, 0.2, -0.3, 1.5, 1.4, 40, [1, -1]) },
  { id: 'tolab', a: 1514, b: 1560, set: 'lab', cam: move([3.6, 1.7, 1.2], [LX - 2.6, 1.9, -1.8], DOOR, [LX - 1.6, 2.0, -5.8], [46, 44], [0, 2]) },
  { id: 'gain', a: 1561, b: 1625, set: 'lab', cam: move([LX - 1.6, 1.9, -3.0], [LX - 1.5, 1.95, -3.6], [LX - 1.6, 2.0, -5.8], [LX - 1.6, 2.3, -5.8], [42, 38], [1, -1]) },
  { id: 'n44', a: 1626, b: 1682, set: 'lab', cam: move([LX + 1.2, 1.6, -1.2], [LX + 1.0, 1.55, -1.6], add3(SHL, [0, 1.3, 0]), add3(SHL, [0, 1.35, 0]), [36, 30], [-1, 1]) },
  { id: 'edge', a: 1683, b: 1745, set: 'lab', cam: move([LX - 0.8, 1.6, -3.2], [LX - 1.0, 1.55, -3.8], [LX - 1.2, 1.5, -5.8], [LX - 0.9, 1.4, -5.8], [42, 36], [1, -1]) },
  { id: 'tovegas', a: 1746, b: 1790, set: 'casino', cam: move([LX - 3.6, 1.7, 1.0], [1.4, 1.6, 0.8], DOOR, add3(WH, [0, 0.1, 0]), [46, 42], [0, -2]) },
  { id: 'match', a: 1791, b: 1830, set: 'casino', cam: orbit([0.3, 1.0, -1.4], 2.6, 2.3, -0.3, 0.2, 1.5, 1.4, 42, [1, -1]) },
  { id: 'breaking', a: 1831, b: 1865, set: 'casino', cam: move([2.2, 1.45, 0.6], [2.0, 1.42, 0.4], add3(TH, [0, 1.4, 0]), add3(TH, [0, 1.4, 0]), [34, 30], [-1, 1]) },
  { id: 'woman', a: 1866, b: 1918, set: 'casino', cam: move([0.0, 1.5, 1.4], [0.9, 1.5, 1.2], add3(WO, [0, 1.3, 0]), add3(TH, [0, 1.3, 0]), [42, 44], [1, -1]) },
  { id: 'stares', a: 1919, b: 1947, set: 'casino', cam: move([0.7, 1.35, 0.8], [0.6, 1.33, 0.6], add3(WO, [0, 1.4, 0]), add3(WO, [0, 1.4, 0]), [32, 28], [-1, 1]) },
  { id: 'ear', a: 1948, b: 1985, set: 'casino', cam: move([2.4, 1.75, 0.9], [2.2, 1.72, 0.7], add3(TH, [0.15, 1.55, 0]), add3(TH, [0.15, 1.55, 0]), [36, 32], [1, -1]) },
  { id: 'bug', a: 1986, b: 2019, set: 'casino', cam: orbit(add3(TH, [0.1, 1.5, 0]), 1.6, 1.5, 0.5, 0.9, 1.75, 1.75, 34, [-1, 1]) },
  { id: 'nervous', a: 2020, b: 2054, set: 'casino', cam: move([0, 1.6, 2.6], [-0.2, 1.55, 2.2], [-0.2, 1.0, -0.3], [-0.2, 1.0, -0.3], [44, 40], [1, -1]) },
  { id: 'pack', a: 2055, b: 2079, set: 'casino', cam: move([1.8, 1.7, 3.2], [2.6, 1.7, 3.6], [0.4, 1.1, 0.4], [1.6, 1.1, 1.6], 44, [-1, 1]) },
  { id: 'tell', a: 2080, b: 2125, set: 'casino', cam: move([2.6, 1.7, 3.6], [3.2, 1.8, 3.4], [3.0, 1.2, 2.4], [5.2, 2.2, 1.0], [44, 40], [1, -1]) },
  { id: 'y1966', a: 2126, b: 2179, set: 'casino', cam: move([3.4, 2.0, 3.0], [3.8, 2.1, 2.6], [5.2, 2.2, 1.0], [5.2, 2.2, 1.0], [38, 34], [-1, 1]) },
  // CUT: the museum
  { id: 'museum', a: 2180, b: 2240, set: 'museum', cut: true, cam: move([MX + 0.4, 2.0, 3.6], [MX + 0.2, 1.8, 2.4], [MX, 1.8, -3.0], [MX, 1.3, -2.0], [46, 42], [1, -1]) },
  { id: 'case', a: 2241, b: 2279, set: 'museum', cam: move([MX + 0.5, 1.5, -1.0], [MX + 0.35, 1.4, -1.3], [MX, 1.05, -2.0], [MX, 1.05, -2.0], [34, 30], [-1, 1]), cinf: 11 },
  { id: 'notcasino', a: 2280, b: 2305, set: 'museum', cam: move([MX + 1.4, 1.6, 0.4], [MX + 1.8, 1.7, 1.0], [MX, 1.2, -2.0], [MX, 2.4, -4.0], [40, 44], [1, -1]) },
];
const KICKS = [{ f: 195, a: 0.02 }, { f: 229 }, { f: 1363, a: 0.03 }, { f: 1589 }, { f: 1928, a: 0.02 }];
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const CHECK_OK = ['tolab'];   // the camera wipes past the door frame on purpose
export const camAt = K.buildCamera(SEG, KICKS);
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = {
  casino: { ...K.LIGHT.casino },
  hush: { ...K.LIGHT.casino, sunI: 0.9, vig: 0.55, sat: 1.0 },
  lab: { ...K.LIGHT.workshop, az: 160 },
  museum: { ...K.LIGHT.parlour, az: 60 },
};
export const lightFor = K.buildLightFor(SEG, LIGHTS);

// ---------- world ----------
const pop = (f, a, k = 10) => { const t = ramp(f, a, a + k); return f < a ? 0.001 : t < 1 ? 1.15 * Math.sin(t * Math.PI / 2) : 1 + 0.15 * Math.exp(-(f - a - k) * 0.25) * Math.cos((f - a - k) * 0.8); };
const TAPS = [1004, 1013, 1022, 1031, 1043];
const ballPos = (f, r, f0, f1) => { const t = ramp(f, f0, f1), a = f * 0.32 * (1 - 0.6 * t), rr = r * (1.1 - 0.35 * smooth(t)); return [Math.cos(a) * rr, 0.1 - 0.02 * t, Math.sin(a) * rr]; };
export const worldAt = (f) => {
  const S = shotAt(f), W = { obj: {} };
  W.obj.wheel = { ry: -f * 0.06 }; W.obj.wheel2 = { ry: -f * 0.07 };
  const b1 = ballPos(f, 0.38, 220, 262 + 200); W.obj.wheelBall = { x: b1[0], y: b1[1], z: b1[2] };
  const b2 = ballPos(f, 0.42, 582, 750); W.obj.wheel2Ball = { x: b2[0], y: b2[1], z: b2[2] };
  W.obj.toe = { y: 0.02 - 0.012 * TAPS.reduce((m, t) => Math.max(m, f >= t && f < t + 5 ? 1 : 0), 0) };
  W.obj.gainBar = { sy: Math.max(0.001, 1.5 * smooth(ramp(f, 1575, 1615))) }; W.obj.edgeBar = { sy: Math.max(0.001, 0.17 * smooth(ramp(f, 1700, 1720))) };
  W.obj.l44 = { s: pop(f, 1589) }; W.obj.l5 = { s: pop(f, 1717) }; W.obj.y66 = { s: pop(f, 2119) };
  W.obj.comp = { s: S.id === 'transistors' || S.id === 'cigs' ? 1 : 1 };
  for (let i = 0; i < 3; i++) { const t = f * 0.12 + i * 2.1; W.obj['jb' + i] = { x: SHLx() + 0.3 * Math.cos(t), y: 1.9 + 0.35 * Math.abs(Math.sin(t)), z: -2.6 }; }
  if (S.id === 'shoe' || S.id === 'toe') W.rings = (S.id === 'toe' ? TAPS : [180, 195, 205]).flatMap((t) => K.ripple(f, t, [-1.75, 0.06, -0.35], 1, 30, 0.3)).slice(0, 10);
  if (S.id === 'hidden') W.rings = K.ripple(f, 125, [-0.2, 1.0, -0.3], 3, 12, 1.2);
  if (S.id === 'note' || S.id === 'ear' || S.id === 'math') { W.rings = K.ripple(f, S.a + 4, add3(TH, [0.15, 1.6, 0.05]), 3, 9, 0.3); W.ringColor = '#f2c14e'; }
  if (S.id === 'idea') W.rings = K.ripple(f, 551, add3(THL, [0, 2.0, 0]), 3, 8, 0.6);
  if (S.id === 'build') { W.puffs = K.burst(f, 760, add3(COMP, [0, 0.08, 0]), 10, 0.15, 12, 0.03, 0.3); W.puffColor = '#fff0a0'; }
  if (S.id === 'snap' || S.id === 'breaking') { W.puffs = K.burst(f, S.id === 'snap' ? 1363 : 1838, add3(TH, [0.15, 1.55, 0.05]), 8, 0.12, 10, 0.03, 0.2); W.puffColor = '#fff0a0'; }
  if (S.id === 'match') { W.puffs = K.burst(f, 1796, [0.5, 1.0, -1.1], 12, 0.6, 24, 0.05, 0.6); W.puffColor = '#f2c14e'; }
  if (S.id === 'y1966') W.rings = K.ripple(f, 2119, [5.2, 2.2, 1.05], 2, 9, 1.4);
  return W;
};
const SHLx = () => LX + 1.7;

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], P = K.cardMaker(T, CAST, out), id = S.id, set = S.light;
  // Thorp with the earpiece: speaker bud + wire drawn over the card
  const thorp = (opts, pos, ear = false) => out.push({ key: 'th' + ear + JSON.stringify(opts), draw: (p) => { const g = p.g; g.save(); g.translate(300, 975); g.scale(1.15, 1.15); T.rick(g, CAST.thorp, opts);
    if (ear) { g.strokeStyle = '#d8b89a'; g.lineWidth = 3; g.beginPath(); g.moveTo(112, -560); g.quadraticCurveTo(130, -480, 70, -400); g.stroke(); g.fillStyle = '#5a5a62'; g.beginPath(); g.ellipse(112, -565, 12, 9, 0, 0, 7); g.fill(); g.strokeStyle = '#1f1a1c'; g.lineWidth = 3; g.stroke(); }
    g.restore(); }, x: pos[0], y: pos[1], z: pos[2] });
  if (set === 'casino' || set === 'hush') {
    const seated = f >= 85, wv = f < 85, sit = 'stand';
    const thO = { pose: sit, walk: wv ? walkPh(f) : undefined, expr: { works: 'grin', math: 'think', note: 'smile', wire: 'smirk', yes: 'nervous', snap: 'shock', breaking: 'shock', ear: 'nervous', bug: 'nervous', nervous: 'nervous', match: 'beam', pack: 'nervous', tell: 'sly', y1966: 'smugsmile' }[id] || cyc(f, 1, ['smile', 'think'], 20),
      R: id === 'snap' || id === 'ear' ? 'mouth' : id === 'match' ? 'up' : 'hang', L: 'hang', look: id === 'stares' ? 0.3 : -0.4, blink: blinkAt(f, 1) && !['snap', 'ear'].includes(id) };
    const shO = { pose: sit, walk: wv ? walkPh(f, 0.1, 1) : undefined, expr: { works: 'beam', taps: 'think', toe: 'think', paint: 'sly', gum: 'smirk', nervous: 'nervous', match: 'laugh', pack: 'nervous', tell: 'wink' }[id] || cyc(f, 2, ['smile', 'grin'], 22),
      R: id === 'paint' ? 'holdUp' : 'hang', propR: id === 'paint' ? 'flask' : undefined, L: 'hang', look: 0.4, blink: blinkAt(f, 2) };
    if (id === 'pack' || id === 'tell' || id === 'y1966') { const t = smooth(ramp(f, 2055, 2140)); thorp({ ...thO, pose: 'stand', walk: walkPh(f), L: 'holdUp', propL: 'briefcase' }, lerp3([1.5, 0, 0.3], [4.2, 0, 2.4], t), true); P('shannon', { ...shO, pose: 'stand', walk: walkPh(f, 0.1, 1) }, lerp3([-1.9, 0, 0.3], [3.4, 0, 2.6], t)); }
    else { thorp(thO, seated ? TH : walkIn(f, 0), seated); P('shannon', shO, seated ? SH : walkIn(f, 1)); }
    if (f >= 85) P('woman', { pose: sit, expr: id === 'stares' || id === 'woman' || id === 'bug' ? 'think' : cyc(f, 3, ['smile', 'grin'], 18), R: id === 'stares' ? 'point' : 'hang', L: 'chin', look: id === 'stares' || id === 'woman' || id === 'ear' ? 0.9 : 0.2, blink: blinkAt(f, 3) && id !== 'stares' }, WO);
    P('croupier', { expr: id === 'wait' ? 'stern' : cyc(f, 4, ['smugsmile', 'bored'], 30), R: f % 90 < 40 ? 'point' : 'hang', L: 'hang', blink: blinkAt(f, 4), look: look(f, 4, 0.5) }, CR);
    P('g1', { expr: id === 'match' ? 'angry' : cyc(f, 5, ['grin', 'think'], 20), R: 'holdUp', propR: 'cigar', L: 'hang', blink: blinkAt(f, 5) }, [2.6, 0, -2.3]);
    P('g2', { expr: cyc(f, 6, ['smile', 'shock'], 26), R: 'holdUp', propR: 'coin', L: 'hang', blink: blinkAt(f, 6) }, [-2.8, 0, -2.4]);
    P('g3', { expr: cyc(f, 7, ['bored', 'think'], 28), R: 'hang', L: 'chin', blink: blinkAt(f, 7) }, [-4.2, 0, 2.9]);
  } else if (set === 'lab') {
    thorp({ expr: { idea: 'beam', thorp: 'smile', time: 'think', gain: 'beam', edge: 'smugsmile', blackjack: 'smirk' }[id] || cyc(f, 1, ['think', 'smile'], 20), R: ['idea', 'gain'].includes(id) ? 'up' : id === 'time' ? 'point' : 'holdUp', propR: id === 'blackjack' || id === 'thorp' ? 'cash' : undefined, L: 'chin', blink: blinkAt(f, 1), look: -0.3 }, THL);
    const juggling = id === 'shannon' || id === 'today1';
    P('shannon', { expr: { shannon: 'beam', n44: 'laugh', build: 'think', today1: 'grin' }[id] || cyc(f, 2, ['smile', 'think'], 22), R: juggling ? 'up' : id === 'build' ? 'hold' : 'hang', L: juggling ? 'up' : id === 'build' ? 'holdUp' : 'hip', propL: id === 'build' ? 'wrench' : undefined, blink: blinkAt(f, 2), look: 0.3 }, SHL);
  } else {
    P('visitor', { expr: cyc(f, 8, ['think', 'shock'], 24), R: 'holdUp', propR: 'phone', L: 'chin', blink: blinkAt(f, 8), look: -0.3 }, [MX - 1.3, 0, -1.0]);
    P('visitor2', { expr: 'beam', R: 'point', L: 'hang', blink: blinkAt(f, 9), look: -0.6 }, [MX + 1.1, 0, -0.9]);
    P('guide', { expr: 'smile', R: 'wave', L: 'hang', blink: blinkAt(f, 10), look: 0.4 }, [MX + 2.4, 0, -2.4]);
  }
  return out;
};
export const fxAt = () => [];
