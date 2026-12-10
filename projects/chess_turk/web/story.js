// The Turk (1770-1854): the chess machine with a man inside. Timed to Raw/voice_tight.wav (80.3 s, 30 fps). Cuts: 1278 "Because" (inside the cabinet), 1812 "Crowds" (back to the hall).
import * as K from './storykit.js';
const { lerp, lerp3, ramp, smooth, add3, q2, cyc, look, blinkAt, arm, walkPh, bob, move, orbit, follow } = K;
export const FPS = 30, TOTAL = 2409;
const BX = 100, DX = 14;

const CAST = {
  turk: { outfit: 'kaftan', top: '#3f6f4a', hat: 'turban', moustache: '#1f1a1c', beard: '#1f1a1c', shoes: '#b5243a' },
  kempelen: { outfit: 'suit', top: '#6b4e36', tie: '#f7f4ee', hairStyle: 'long', hair: '#f4f0e8', trim: '#c8a02a' },
  empress: { outfit: 'dress', top: '#5a7ab8', hat: 'crown', hairStyle: 'bun', hair: '#d9c8a0' },
  court1: { outfit: 'suit', top: '#b5463a', tie: '#f7f4ee', hairStyle: 'long', hair: '#f4f0e8' },
  court2: { outfit: 'dress', top: '#e8a0b0', hairStyle: 'bun', hair: '#f4f0e8' },
  court3: { outfit: 'suit', top: '#3f6f4a', tie: '#f2c14e', hairStyle: 'long', hair: '#e9e4da' },
  court4: { outfit: 'dress', top: '#f2c14e', hairStyle: 'ladyhat', hatCol: '#7a4fa0', hair: '#6b4226' },
  franklin: { outfit: 'suit', top: '#7a5a3a', tie: '#f7f4ee', hairStyle: 'bald', hair: '#d9d4cc', glasses: 'round' },
  napoleon: { outfit: 'uniform', hat: 'bicorne', hair: '#3a2418' },
  oper: { outfit: 'suit', top: '#5a4a3a', tie: '#f7f4ee', hair: '#3a2418', moustache: '#3a2418' },
  oper2: { outfit: 'suit', top: '#3a4a5a', tie: '#b5243a', hairStyle: 'curly', hair: '#8a4a2a' },
  oper3: { outfit: 'suit', top: '#4a5a3a', tie: '#f2c14e', hairStyle: 'bald', hair: '#5a4a3a', beard: '#5a4a3a' },
  poe: { outfit: 'suit', top: '#1f1a1c', tie: '#1f1a1c', hairStyle: 'curly', hair: '#1f1a1c', moustache: '#1f1a1c' },
  writer: { outfit: 'suit', top: '#26304d', tie: '#b5243a', hat: 'tophat', moustache: '#6b4226' },
  writer2: { outfit: 'dress', top: '#2f7f7a', hairStyle: 'ladyhat', hatCol: '#b5463a', hair: '#2b211c' },
  wk1: { outfit: 'hoodie', top: '#e0583a', print: '#f2c14e', hairStyle: 'curly', hair: '#2b211c' },
  wk2: { outfit: 'tee', top: '#3a6fd1', hairStyle: 'bun', hair: '#d9a441', glasses: 'round' },
  wk3: { outfit: 'tee', top: '#3f8f4f', hair: '#6b4226' },
  wk4: { outfit: 'hoodie', top: '#7a4fa0', print: '#f4f0e8', hairStyle: 'long', hair: '#2b211c' },
};

const TC = [0, 0, -1.6], TK = [0, 0.55, -2.35], KP = [1.4, 0, -0.85], EM = [-4.6, 0.75, -3.55], OP = [1.9, 0.45, -0.6], POE = [6.1, 0, 1.4];
const COURT = [['court1', -3.0, -0.4], ['court2', -3.7, 0.6], ['court3', 3.0, -0.3], ['court4', 3.9, -1.7], ['court1', -2.3, -3.5], ['court2', 2.4, -3.7]];
const WORK = [['wk1', -3, -2.4], ['wk2', 0, -2.4], ['wk3', 3, -2.4], ['wk4', -3, 0.8], ['wk1', 0, 0.8], ['wk2', 3, 0.8]];
const sqW = (i, k) => add3(TC, [-0.28 + i * 0.08, 1.07, 0.05 - 0.28 + k * 0.08]);
const seatX = (f) => (f < 1490 ? 0.6 : lerp(0.6, -1.5, smooth(ramp(f, 1490, 1522))));

const SEG = [
  { id: 'intro', a: 0, b: 33, set: 'hall', cam: orbit(add3(TC, [0, 1.2, 0]), 3.4, 3.0, 0.5, 0.2, 1.7, 1.5, 42, [3, -1]) },
  { id: 'vienna', a: 34, b: 96, set: 'hall', cam: move([0.4, 4.0, 6.0], [0.2, 2.6, 3.6], [0, 4.4, -5.8], [0, 1.2, -1.8], [50, 44], [-1, 1]), cinf: 4 },
  { id: 'plays', a: 97, b: 150, set: 'hall', cam: move([0.9, 1.7, -0.6], [0.6, 1.55, -0.9], add3(TC, [0, 1.07, 0]), add3(TC, [0, 1.2, -0.2]), [38, 34], [2, -1]), cinf: 11 },
  { id: 'beats', a: 151, b: 190, set: 'hall', cam: move([2.6, 1.6, 1.4], [2.3, 1.55, 0.9], add3(OP, [0, 0.9, 0]), add3(OP, [-0.3, 0.9, -0.3]), 40, [-1, 2]) },
  { id: 'problem', a: 191, b: 240, set: 'hall', cam: move([0.4, 1.9, 0.6], [0.2, 1.8, -0.2], add3(TK, [0, 1.0, 0]), add3(TK, [0, 1.05, 0]), [40, 32], [1, -1]) },
  { id: 'exist', a: 241, b: 300, set: 'hall', cam: move([0.3, 0.8, 0.6], [0.1, 0.65, 0.1], add3(TC, [0, 0.55, 0.3]), add3(TC, [0, 0.55, 0.3]), [42, 36], [-2, 1]), cinf: 11 },
  { id: 'exist2', a: 301, b: 340, set: 'hall', cam: orbit(add3(TK, [0, 1.0, 0]), 2.2, 2.0, -0.4, -0.1, 1.7, 1.6, 38, [1, -1]) },
  { id: 'kempelen', a: 341, b: 400, set: 'hall', cam: move([3.4, 1.6, 1.8], [2.6, 1.6, 0.9], add3(KP, [0, 1.3, 0]), add3(KP, [0, 1.35, 0]), [42, 36], [2, -1]) },
  { id: 'empress', a: 401, b: 440, set: 'hall', cam: move([-2.6, 1.8, -1.2], [-3.2, 1.75, -1.8], add3(EM, [0, 0.9, 0]), add3(EM, [0, 0.95, 0]), [42, 36], [-1, 1]) },
  { id: 'theresa', a: 441, b: 471, set: 'hall', cam: move([-3.4, 1.7, -2.0], [-3.6, 1.65, -2.3], add3(EM, [0, 1.0, 0]), add3(EM, [0, 1.0, 0]), [34, 30], [1, -1]) },
  { id: 'wooden', a: 472, b: 526, set: 'hall', cam: move([-1.2, 1.9, 0.6], [-0.7, 1.85, 0.0], add3(TK, [0, 1.0, 0]), add3(TK, [0, 1.15, 0]), [40, 34], [2, -1]) },
  { id: 'cabinet', a: 527, b: 579, set: 'hall', cam: move([-1.6, 1.2, 1.2], [1.4, 1.2, 1.0], add3(TC, [0, 0.6, 0]), add3(TC, [0, 0.6, 0]), 42, [-1, 1]) },
  { id: 'opens', a: 580, b: 639, set: 'hall', cam: move([2.0, 1.4, 1.6], [1.4, 1.2, 1.0], add3(TC, [0.4, 0.8, 0]), add3(TC, [0, 0.6, 0]), [42, 38], [1, -1]) },
  { id: 'gears', a: 640, b: 690, set: 'hall', cam: move([0, 1.3, 0.7], [0.1, 1.2, 0.35], add3(TC, [-0.1, 0.55, 0.3]), add3(TC, [0.1, 0.55, 0.3]), 40, [-1, 2]), cinf: 11 },
  { id: 'nothing', a: 691, b: 720, set: 'hall', cam: move([2.4, 1.7, 1.2], [2.6, 1.75, 0.8], add3(KP, [-0.4, 1.2, 0]), add3(KP, [-0.4, 1.25, 0]), 44, [1, -1]) },
  { id: 'lifts', a: 721, b: 778, set: 'hall', cam: move([-0.9, 1.5, 0.2], [-0.7, 1.7, -0.4], add3(TK, [0.2, 0.9, 0]), add3(TK, [0.3, 1.3, 0]), [38, 34], [-2, 1]) },
  { id: 'moves', a: 779, b: 824, set: 'hall', cam: move([0.7, 1.6, -0.9], [0.5, 1.5, -1.1], add3(TC, [0, 1.07, 0]), add3(TC, [0.05, 1.07, 0]), [34, 30], [1, -1]), cinf: 11 },
  { id: 'tours', a: 825, b: 870, set: 'hall', cam: move([0.2, 1.6, 1.0], [0.3, 3.4, 2.6], add3(TC, [0, 1.3, 0]), [0, 4.5, -5.8], [42, 46], [-1, 1]) },
  { id: 'world', a: 871, b: 916, set: 'hall', cam: move([0.3, 3.4, 2.4], [0.2, 2.2, 2.6], [0, 4.5, -5.8], add3(TC, [0.6, 1.2, 0.4]), [46, 44], [1, -1]) },
  { id: 'franklin', a: 917, b: 975, set: 'hall', cam: move([3.6, 1.6, 1.4], [3.0, 1.55, 0.8], add3(OP, [0, 0.9, 0]), add3(OP, [-0.3, 0.95, -0.2]), [42, 36], [-1, 2]) },
  { id: 'napoleon', a: 976, b: 1018, set: 'hall', cam: move([3.2, 1.5, 0.4], [2.9, 1.5, 0.0], add3(OP, [0, 0.9, 0]), add3(OP, [0, 0.95, 0]), [36, 32], [2, -1]) },
  { id: 'story', a: 1019, b: 1062, set: 'hall', cam: orbit(add3(TC, [0.9, 1.1, 0.4]), 2.8, 2.5, 0.8, 0.4, 1.6, 1.5, 42, [-1, 1]) },
  { id: 'illegal', a: 1063, b: 1103, set: 'hall', cam: move([1.3, 1.5, -0.3], [1.1, 1.45, -0.6], add3(TC, [0.1, 1.07, 0]), add3(TC, [0.15, 1.07, 0]), [36, 32], [-1, 1]) },
  { id: 'sweep', a: 1104, b: 1160, set: 'hall', cam: move([0.2, 1.8, 1.4], [0.0, 1.9, 1.9], add3(TC, [0, 1.2, -0.2]), add3(TC, [0, 1.1, 0]), [42, 48], [3, -2]) },
  { id: 'off', a: 1161, b: 1198, set: 'hall', cam: move([2.8, 1.4, 0.8], [2.6, 1.35, 0.4], add3(OP, [0, 0.9, 0]), add3(OP, [0, 0.9, 0]), 38, [-2, 1]) },
  { id: 'wait', a: 1199, b: 1240, set: 'hall', cam: move([-1.4, 1.6, 1.8], [-1.8, 1.6, 1.4], [-3.2, 1.3, 0], [-3.3, 1.3, 0.1], 42, [1, -1]) },
  { id: 'angry', a: 1241, b: 1277, set: 'hall', cam: move([0.5, 1.75, -0.6], [0.35, 1.72, -1.0], add3(TK, [0, 1.05, 0]), add3(TK, [0, 1.05, 0]), [34, 28], [-1, 1]) },
  // CUT 1: inside the cabinet
  { id: 'inside', a: 1278, b: 1336, set: 'inside', cut: true, cam: move([BX + 2.6, 1.6, 1.9], [BX + 2.0, 1.4, 1.5], [BX + 0.6, 1.2, -0.6], [BX + 0.6, 1.1, -0.3], [48, 42], [-1, 1]) },
  { id: 'man', a: 1337, b: 1364, set: 'inside', cam: move([BX + 1.5, 1.35, 0.9], [BX + 1.35, 1.32, 0.7], [BX + 0.6, 1.3, -0.2], [BX + 0.6, 1.3, -0.2], [34, 30], [1, -1]) },
  { id: 'seat', a: 1365, b: 1404, set: 'inside', cam: move([BX + 0.4, 0.9, 1.8], [BX + 0.0, 0.9, 1.6], [BX + 0.6, 0.5, -0.2], [BX + 0.2, 0.5, -0.2], 42, [-1, 2]) },
  { id: 'seat2', a: 1405, b: 1440, set: 'inside', cam: orbit([BX + 0.6, 0.8, -0.2], 2.0, 1.8, 0.5, 0.1, 1.2, 1.1, 42, [1, -1]) },
  { id: 'door', a: 1441, b: 1489, set: 'inside', cam: move([BX - 1.6, 1.4, 1.6], [BX - 1.2, 1.4, 1.2], [BX + 3.3, 1.2, 0.2], [BX + 3.0, 1.2, 0.2], 44, [-1, 1]) },
  { id: 'slides', a: 1490, b: 1555, set: 'inside', cam: follow((f) => [BX + seatX(f), 0, -0.2], [0.8, 1.4, 2.0], [0.5, 1.35, 1.8], 42, [1, -1], [0, 1.1, 0]) },
  { id: 'magnets', a: 1556, b: 1615, set: 'inside', cam: move([BX - 0.6, 1.9, 1.2], [BX + 0.2, 2.1, 1.0], [BX - 0.2, 3.0, -0.6], [BX + 0.4, 3.1, -0.8], [44, 40], [-1, 2]) },
  { id: 'levers', a: 1616, b: 1660, set: 'inside', cam: move([BX - 0.2, 2.0, 1.2], [BX - 0.4, 1.9, 0.9], [BX - 1.5, 1.7, -0.8], [BX - 1.5, 1.8, -0.8], 42, [1, -1]) },
  { id: 'candle', a: 1661, b: 1713, set: 'inside', cam: move([BX + 2.0, 1.2, 0.2], [BX + 1.9, 1.15, -0.3], [BX + 1.6, 1.05, -1.0], [BX + 1.6, 1.05, -1.0], [36, 30], [-1, 1]), cinf: 11 },
  { id: 'best', a: 1714, b: 1762, set: 'inside', cam: move([BX - 0.2, 1.5, 1.6], [BX - 0.6, 1.45, 1.3], [BX - 1.5, 1.2, -0.2], [BX - 1.5, 1.25, -0.2], 40, [1, -1]) },
  { id: 'turns', a: 1763, b: 1811, set: 'inside', cam: orbit([BX - 1.5, 1.2, -0.2], 2.2, 2.0, 0.6, 0.1, 1.4, 1.3, 40, [-1, 1]) },
  // CUT 2: back in the hall
  { id: 'crowds', a: 1812, b: 1847, set: 'hall', cut: true, cam: move([0.4, 2.8, 4.0], [0.0, 2.4, 3.2], [0, 1.3, -1.6], [0, 1.3, -1.6], [50, 46], [-1, 1]) },
  { id: 'writers', a: 1848, b: 1886, set: 'hall', cam: move([1.4, 1.6, 4.6], [1.8, 1.6, 4.2], [3.1, 1.3, 2.1], [3.2, 1.3, 2.2], 42, [1, -1]) },
  { id: 'poe', a: 1887, b: 1950, set: 'hall', cam: move([4.4, 1.6, 3.6], [4.6, 1.7, 3.2], add3(POE, [0, 1.3, 0]), [5.3, 2.1, 0.9], [40, 42], [-1, 1]) },
  { id: 'person', a: 1951, b: 1992, set: 'hall', cam: move([5.6, 1.6, 2.8], [4.8, 1.7, 2.6], add3(POE, [0, 1.3, 0]), add3(TC, [0, 1.0, 0]), 44, [2, -1]) },
  { id: 'prove', a: 1993, b: 2028, set: 'hall', cam: move([-0.2, 1.6, 1.6], [-0.5, 1.6, 1.2], [-1.6, 1.3, -0.6], [-1.6, 1.35, -0.6], 40, [-1, 1]) },
  { id: 'phila', a: 2029, b: 2073, set: 'hall', cam: move([0.2, 2.2, 1.6], [0.1, 3.2, 0.6], add3(TC, [0, 1.3, 0]), [0, 4.5, -5.8], [44, 40], [1, -1]) },
  { id: 'fire', a: 2074, b: 2120, set: 'fire', cam: move([1.6, 1.4, 2.6], [1.2, 1.5, 1.8], add3(TC, [0, 0.8, 0]), add3(TC, [0, 1.0, 0]), [46, 40], [-2, 2]) },
  { id: 'burns', a: 2121, b: 2165, set: 'fire', cam: move([-1.0, 1.7, 0.6], [-0.7, 1.75, 0.0], add3(TK, [0, 1.0, 0]), add3(TK, [0, 1.05, 0]), [38, 34], [1, -1]) },
  { id: 'burns2', a: 2166, b: 2209, set: 'fire', cam: move([1.4, 1.8, 1.8], [4.0, 1.7, 0.6], add3(TC, [0, 1.0, 0]), [9, 1.5, 0.4], [42, 46], [-1, 1]) },
  { id: 'today', a: 2210, b: 2260, set: 'office', cam: move([5.0, 1.7, 0.5], [12.0, 1.8, 2.8], [10, 1.5, 0.4], [DX, 1.1, -1.6], [46, 50], [1, -1]) },
  { id: 'web', a: 2261, b: 2318, set: 'office', cam: move([DX - 1.4, 1.5, -0.8], [DX - 1.0, 1.45, -1.2], [DX + 0.5, 1.1, -2.4], [DX + 0.5, 1.1, -2.4], [44, 40], [-1, 2]) },
  { id: 'named', a: 2319, b: 2368, set: 'office', cam: move([DX + 2.6, 1.6, 2.6], [DX + 1.8, 1.9, 1.4], [DX + 1.0, 1.2, -1.0], [DX + 0.5, 2.6, -5.9], 46, [1, -1]) },
  { id: 'mturk', a: 2369, b: 2408, set: 'office', cam: move([DX + 0.6, 2.4, -2.4], [DX + 0.55, 2.6, -3.2], [DX + 0.5, 2.7, -5.9], [DX + 0.5, 2.8, -5.9], [42, 38], [-1, 1]) },
];
const KICKS = [{ f: 98 }, { f: 779, a: 0.02 }, { f: 1111, a: 0.04 }, { f: 1337, a: 0.02 }, { f: 2077, a: 0.03 }];
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, KICKS);
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = {
  hall: { ...K.LIGHT.warmHall, az: 130, el: 55, fog: '#efe6dc' },
  inside: { ...K.LIGHT.workshop, sunI: 1.0, sat: 0.95, vig: 0.4, fog: '#5a3a28' },
  fire: { ...K.LIGHT.warmHall, sun: '#ff8a4a', sunI: 1.4, sky: '#ffb080', ground: '#5a2a1a', fog: '#8a4a3a', vig: 0.45 },
  office: { ...K.LIGHT.parlour, az: 70, fog: '#eef2f4' },
};
export const lightFor = K.buildLightFor(SEG, LIGHTS);

// ---------- world ----------
const pop = (f, a, k = 10) => { const t = ramp(f, a, a + k); return f < a ? 0.001 : t < 1 ? 1.15 * Math.sin(t * Math.PI / 2) : 1 + 0.15 * Math.exp(-(f - a - k) * 0.25) * Math.cos((f - a - k) * 0.8); };
export const worldAt = (f) => {
  const S = shotAt(f), W = { obj: {} };
  const ci = f < 860 ? 0 : f < 980 ? 1 : f < 2050 ? 2 : 3; for (let i = 0; i < 4; i++) W.obj['city' + i] = { vis: i === ci };
  const open = f >= 590 && f < 1278 ? smooth(ramp(f, 590, 625)) * (1 - smooth(ramp(f, 700, 720))) : 0;
  W.obj.doorL = { ry: -1.6 * open }; W.obj.doorM = { ry: 1.6 * open }; W.obj.doorR = { ry: 1.7 * open };
  // the Turk's move (piece 9 slides one square) and the sweep (all fly off)
  const mv = smooth(ramp(f, 790, 812)); W.obj.pc9 = { x: -0.28 + 3 * 0.08, z: 0.05 - 0.28 + (7 - 2 * mv) * 0.08, y: 1.07 + 0.08 * Math.sin(mv * Math.PI) };
  if (f >= 1063 && f < 1111) { const t = smooth(ramp(f, 1070, 1090)); W.obj.pc2 = { x: -0.28 + 3 * 0.08 + t * 0.24, z: 0.05 - 0.28 + 0 * 0.08 + t * 0.4, y: 1.07 + 0.08 * Math.sin(t * Math.PI) }; }
  if (f >= 1111 && f < 1278) for (let n = 0; n < 12; n++) { const t = Math.min(1, (f - 1111 - n * 1.5) / 22); if (t <= 0) continue; const a = n * 2.1;
    W.obj['pc' + n] = { x: Math.cos(a) * 0.2 + t * (0.8 + n * 0.08) * (n % 2 ? 1 : -1), y: lerp(1.1, 0.02, t) + 0.6 * Math.sin(t * Math.PI), z: 0.1 + t * (0.6 + n * 0.1), rx: t * 6, rz: t * 4 }; }
  W.obj.essay = { s: pop(f, 1926) };
  W.fire = f >= 2077 && f < 2215 ? smooth(ramp(f, 2077, 2130)) : 0;
  if (W.fire) { W.puffs = K.burst(f, 2080, add3(TC, [0, 1.4, 0]), 14, 1.6, 60, 0.35, 1.6).slice(0, 14); W.puffColor = '#4a3a3a'; }
  // inside: magnets swing, lever pumps, door light spills
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) W.obj[`mag${i}_${k}`] = { rz: 0.15 * Math.sin(f * 0.08 + i + k * 1.3), rx: 0.1 * Math.sin(f * 0.06 + k) };
  W.obj.lever = { x: seatX(f) - 0.1, rz: 0.2 * Math.sin(f * 0.09) }; W.obj.seat = { x: seatX(f) }; W.doorOpen = f >= 1448 && f < 1540 ? smooth(ramp(f, 1448, 1466)) * (1 - smooth(ramp(f, 1520, 1540))) : 0;
  if (S.id === 'plays' || S.id === 'moves') W.rings = K.ripple(f, S.id === 'moves' ? 812 : 120, add3(TC, [0, 1.08, 0.05]), 2, 10, 0.5);
  if (S.id === 'lifts') W.rings = K.ripple(f, 734, add3(TK, [0.3, 1.0, 0.3]), 2, 9, 0.6);
  if (S.id === 'sweep') { W.puffs = K.burst(f, 1111, add3(TC, [0, 1.1, 0.1]), 12, 0.8, 20, 0.08, 0.6); W.puffColor = '#f4efe0'; }
  if (S.id === 'mturk') W.rings = K.ripple(f, 2378, [DX + 0.5, 2.8, -5.85], 2, 9, 1.6);
  return W;
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], P = K.cardMaker(T, CAST, out), id = S.id;
  if (S.light === 'hall' || S.light === 'fire') {
    const fire = S.light === 'fire', burn = fire ? smooth(ramp(f, 2121, 2200)) : 0;
    const R = id === 'lifts' ? arm('hold', 'up', smooth(ramp(f, 734, 760))) : id === 'moves' ? 'point' : id === 'sweep' ? arm('up', 'point', smooth(ramp(f, 1104, 1116))) : 'hold';
    P('turk', { pose: 'sit', expr: id === 'angry' || id === 'sweep' ? 'stern' : id === 'exist2' ? 'sly' : fire ? 'shock' : 'neutral', R, L: 'staff', propL: 'pipe', blink: false, look: 0.3, headTilt: id === 'sweep' ? -6 : 0 }, TK, { alpha: 1 - 0.6 * burn });
    if (f < 860 || (f >= 1812 && f < 2029)) P('kempelen', { expr: id === 'nothing' || id === 'opens' ? 'beam' : cyc(f, 1, ['smugsmile', 'grin'], 22), R: id === 'opens' || id === 'gears' ? 'point' : 'wave', L: 'hip', look: -0.5, blink: blinkAt(f, 1) }, f >= 1812 ? [-1.6, 0, -0.6] : KP);
    if (f < 860) P('empress', { pose: 'sit', expr: id === 'lifts' || id === 'moves' ? 'shock' : cyc(f, 2, ['smile', 'think'], 25), R: id === 'lifts' ? 'mouth' : 'hang', L: 'hang', blink: blinkAt(f, 2), look: 0.6 }, EM);
    const opp = f < 860 ? 'court1' : f < 976 ? 'franklin' : f < 1812 ? 'napoleon' : null;
    if (opp && id !== 'tours' && id !== 'world') P(opp, { pose: 'sit', expr: opp === 'napoleon' ? (f < 1104 ? (id === 'illegal' ? 'sly' : 'smirk') : 'shock') : opp === 'franklin' ? cyc(f, 5, ['think', 'smile'], 18) : (id === 'beats' ? 'shock' : 'think'),
      R: id === 'illegal' ? 'point' : id === 'off' ? 'up' : 'chin', L: id === 'off' ? 'up' : 'hang', look: -0.6, blink: blinkAt(f, 5) && id !== 'off' }, OP);
    if (!fire) COURT.forEach(([who, x, z], i) => { if (f < 860 && i === 0) return; const wow = ['moves', 'lifts', 'sweep', 'off', 'wait', 'crowds'].includes(id);
      P(who, { expr: wow ? cyc(f, i, ['shock', 'think', 'nervous'], 12) : cyc(f, i, ['smile', 'think', 'grin'], 20), L: wow && i % 2 ? 'up' : i % 3 === 0 ? 'chin' : 'hang', R: id === 'wait' ? 'chin' : 'hang', blink: blinkAt(f, i + 6) && !wow, look: look(f, i, 0.4) }, [x, 0, z]); });
    if (f >= 1812 && f < 2029) {
      P('poe', { expr: id === 'person' ? 'smirk' : id === 'prove' ? 'think' : 'stern', R: id === 'person' ? 'point' : 'holdUp', propR: id === 'person' ? undefined : 'book', L: 'chin', look: -0.6, blink: blinkAt(f, 8) }, POE, { flip: id === 'person' });
      P('writer', { expr: cyc(f, 9, ['think', 'grin'], 16), R: 'holdUp', propR: 'book', L: 'chin', blink: blinkAt(f, 9) }, [3.4, 0, 2.4]);
      P('writer2', { expr: cyc(f, 10, ['think', 'shock'], 20), R: 'holdUp', propR: 'clipboard', L: 'hang', blink: blinkAt(f, 10) }, [2.8, 0, 1.9]);
    }
  } else if (S.light === 'inside') {
    const who = f < 1714 ? 'oper' : f < 1763 ? 'oper2' : 'oper3';
    const sx = seatX(f), slideK = f >= 1490 && f < 1522;
    P(who, { pose: 'sit', expr: id === 'man' ? 'smirk' : id === 'door' ? 'nervous' : slideK ? 'shock' : id === 'levers' ? 'think' : cyc(f, 3, ['think', 'smile'], 18), R: id === 'levers' || id === 'magnets' ? 'up' : 'hold', propR: id === 'candle' ? undefined : undefined,
      L: id === 'magnets' ? 'point' : 'hang', look: id === 'door' ? 0.9 : -0.3, blink: blinkAt(f, 3) && !slideK }, [BX + sx, 0.75, -0.2], { squash: 0 });
  } else {
    WORK.forEach(([who, x, z], i) => P(who, { pose: 'sit', expr: cyc(f, i, ['think', 'bored', 'smile', 'sleepy'], 24), R: i % 2 ? 'hold' : 'chin', L: 'hang', blink: blinkAt(f, i), look: -0.3 }, [DX + x + 0.5, 0.45, z + 0.5]));
  }
  return out;
};
export const fxAt = () => [];
