// Poyais (1822): the man who sold a country that didn't exist. Timed to Raw/voice_tight.wav (77.8 s, 30 fps). Cuts: 1266 "In 1822" (beach), 2037 "And MacGregor" (Paris).
import * as K from './storykit.js';
const { lerp, lerp3, ramp, smooth, add3, q2, cyc, look, blinkAt, arm, walkPh, bob, move, orbit, follow } = K;
export const FPS = 30, TOTAL = 2333;
const BX = 200, CX = 400;

// ---------- characters ----------
const CAST = {
  macgregor: { outfit: 'redcoat', pants: '#f3ead6', hat: 'bicorne', hair: '#8a4a2a', shoes: '#1a1416' },
  gent1: { outfit: 'suit', top: '#26304d', tie: '#f7f4ee', hat: 'tophat', moustache: '#3a2418', shoes: '#141218' },
  gent2: { outfit: 'suit', top: '#6b4e36', tie: '#b5463a', hat: 'tophat', hatCol: '#3a2418', shoes: '#2a2018' },
  gent3: { outfit: 'vest', top: '#3f6f4a', hair: '#c9c2b8', hairStyle: 'bald', moustache: '#c9c2b8', shoes: '#2a2018' },
  lady1: { outfit: 'dress', top: '#2f7f7a', hairStyle: 'ladyhat', hatCol: '#b5463a', hair: '#6b4226' },
  lady2: { outfit: 'dress', top: '#7a4fa0', hairStyle: 'ladyhat', hatCol: '#3f6f4a', hair: '#2b211c' },
  banker: { outfit: 'suit', top: '#7a7f8a', tie: '#2b2f3d', hairStyle: 'bald', hair: '#c9c2b8', glasses: 'round', moustache: '#c9c2b8' },
  shoe: { outfit: 'apron', top: '#c08a52', pants: '#4a5a7a', hat: 'flatcap', hatCol: '#5a3a24', moustache: '#5a3b2a' },
  kid: { kid: true, outfit: 'tee', top: '#d9a441', pants: '#4a5a7a', hat: 'flatcap', hatCol: '#8a6a4a' },
  fr1: { outfit: 'suit', top: '#3a6fd1', tie: '#f7f4ee', hat: 'tophat', moustache: '#2b211c' },
  fr2: { outfit: 'dress', top: '#e0583a', hairStyle: 'ladyhat', hatCol: '#3a6fd1', hair: '#8a5a32' },
  fr3: { outfit: 'suit', top: '#5a4a7a', tie: '#f2c14e', hairStyle: 'curly', hair: '#2b211c', goatee: '#2b211c' },
  collector: { outfit: 'suit', top: '#2f5f9a', tie: '#f2c14e', hairStyle: 'spiky', hair: '#9a948a', glasses: 'round', moustache: '#9a948a' },
  bidder: { outfit: 'hoodie', top: '#e0583a', print: '#f2c14e', hairStyle: 'curly', hair: '#2b211c' },
  bidder2: { outfit: 'tee', top: '#3f8f4f', hairStyle: 'bun', hair: '#d9a441' },
};

// ---------- positions ----------
const MGD = [0.0, 0, -3.45];
const mgWalk = (f) => lerp3([-6.0, 0, 1.8], [-0.9, 0, -1.6], smooth(ramp(f, 0, 100)));
const QUEUE = [[2.5, -1.5, 'gent1'], [3.4, -0.9, 'lady1'], [4.3, -0.3, 'banker'], [5.2, 0.3, 'gent2'], [6.0, 0.9, 'lady2'], [6.2, -0.9, 'kid'], [5.4, -1.6, 'gent3']];
const SETTLERS = [[-1.6, 0.6, 'shoe'], [-0.8, 1.3, 'lady1'], [0.3, 1.0, 'gent2'], [1.2, 1.5, 'kid'], [-2.5, 1.6, 'gent3'], [2.0, 0.5, 'lady2']];
const FRQ = [[0.6, -0.9, 'fr1'], [1.5, -0.1, 'fr2'], [2.4, 0.7, 'fr3'], [3.3, 1.5, 'gent1']];
const shipPath1 = (f) => (f < 1690 ? lerp3([BX - 16, 0, 15], [BX + 4, 0, 12], smooth(ramp(f, 1266, 1410))) : lerp3([BX + 4, 0, 12], [BX + 36, 0, 34], smooth(ramp(f, 1690, 1760))));
/** a passenger spot on a ship deck: local lx along the hull, lz across (sails stand at lx -1.15 and 1.25: keep 0.4 m clear) */
const DECK_X = [-2.2, -0.45, 0.35, 2.1];
const heading = (path, f) => { const a = path(f), b = path(f + 1); return Math.atan2(-(b[2] - a[2]), b[0] - a[0] + 1e-6) || 0.1; };
const deck = (p, ry, lx, lz) => [p[0] + lx * Math.cos(ry) + lz * Math.sin(ry), 0.62, p[2] - lx * Math.sin(ry) + lz * Math.cos(ry)];
const shipPath2 = (f) => lerp3([BX + 34, 0, 24], [BX + 7, 0, 13], smooth(ramp(f, 1785, 1870)));
const shipTop = (p, dy = 1.6) => add3(p, [0, dy, 0]);

// ---------- camera plan (each segment = one composition, <= 2.2 s) ----------
const SEG = [
  { id: 'walk', a: 0, b: 54, set: 'london', cam: follow(mgWalk, [1.7, 1.35, 2.7], [1.2, 1.4, 2.3], 40, [-5, -1], [0, 1.2, 0]), focus: (f) => add3(mgWalk(f), [0, 1.2, 0]) },
  { id: 'walk2', a: 55, b: 100, set: 'london', cam: follow(mgWalk, [1.2, 1.4, 2.3], [0.4, 1.5, 1.8], [40, 36], [-1, 2], [0, 1.25, 0]), focus: (f) => add3(mgWalk(f), [0, 1.2, 0]) },
  { id: 'sells', a: 101, b: 155, set: 'london', tr: 6, cam: move([0.2, 1.9, 0.6], [-1.2, 2.2, -1.6], [-2.4, 2.4, -4.8], [-2.4, 2.45, -4.8], [42, 34], [-3, 1]) },
  { id: 'line', a: 156, b: 203, set: 'london', cam: move([-1.0, 2.3, -1.2], [3.4, 3.6, 6.6], [-2.4, 2.3, -4.8], [2.4, 1.0, -0.8], [40, 50], [1, 0]), cinf: 4 },
  { id: 'gregor', a: 204, b: 245, set: 'london', cam: move([0.6, 1.55, -1.2], [0.25, 1.5, -1.55], [0, 1.4, -3.45], [0, 1.38, -3.45], 32, [-2, 1]) },
  { id: 'wars', a: 246, b: 300, set: 'london', cam: move([3.4, 1.9, -0.8], [4.6, 1.95, -1.7], [6.84, 2.3, -2.6], [6.84, 2.4, -2.6], [40, 34], [2, -1]) },
  { id: 'title', a: 301, b: 338, set: 'london', cam: move([1.3, 1.6, -0.7], [0.7, 1.6, -1.2], [0.1, 1.5, -3.5], [0.1, 1.55, -3.5], 36, [1, -1]) },
  { id: 'cazique', a: 339, b: 395, set: 'london', cam: move([0.6, 1.8, 0.4], [0.7, 2.1, -0.2], [0.4, 2.2, -3.8], [0.8, 2.8, -4.4], 46, [-1, 2]) },
  { id: 'ruler', a: 396, b: 430, set: 'london', cam: move([6.3, 1.7, 3.8], [5.4, 1.65, 3.2], [2.2, 1.2, -0.6], [1.6, 1.2, -1.0], 44, [2, -1]) },
  { id: 'paradise', a: 431, b: 470, set: 'london', cam: move([-1.0, 2.0, -1.6], [-1.9, 2.3, -2.9], [-2.4, 2.3, -4.8], [-2.4, 2.35, -4.8], [38, 32], [-1, 1]) },
  { id: 'globe', a: 471, b: 503, set: 'london', cam: orbit([-0.75, 1.07, -2.75], 0.95, 0.7, 0.7, -0.2, 1.45, 1.25, 40, [2, -2]) },
  { id: 'flag', a: 504, b: 539, set: 'london', cam: move([3.6, 1.9, -2.4], [4.0, 2.1, -2.8], [5.4, 2.0, -4.2], [5.5, 2.5, -4.2], 46, [-2, 1]) },
  { id: 'guide', a: 540, b: 600, set: 'london', cam: move([1.0, 1.5, -1.3], [0.5, 1.45, -1.6], [0.1, 1.3, -3.4], [0.2, 1.25, -3.2], 34, [1, -1]) },
  { id: 'capital', a: 601, b: 653, set: 'london', cam: move([-1.6, 2.0, -2.4], [-1.9, 2.1, -3.2], [-2.6, 2.4, -4.8], [-2.67, 2.55, -4.8], [42, 36], [-2, 2]) },
  { id: 'fake', a: 654, b: 705, set: 'london', cam: move([2.3, 1.55, 0.3], [1.8, 1.5, -0.2], [1.0, 1.3, -1.6], [0.8, 1.3, -1.9], 36, [2, -1]) },
  { id: 'press', a: 706, b: 765, set: 'london', cam: move([3.5, 1.7, 0.5], [4.2, 1.8, -0.4], [5.2, 1.3, -2.2], [5.2, 1.25, -2.2], [42, 38], [-1, 2]) },
  { id: 'dollars', a: 766, b: 833, set: 'london', cam: move([2.6, 1.7, -0.9], [1.8, 1.6, -1.3], [0.8, 1.0, -2.85], [0.6, 1.0, -2.9], 42, [2, -2]) },
  { id: 'loves', a: 834, b: 880, set: 'london', cam: move([6.3, 1.7, 3.9], [5.2, 1.65, 3.2], [2.6, 1.2, -0.4], [2.2, 1.2, -0.6], 44, [-2, 1]) },
  { id: 'bonds', a: 881, b: 940, set: 'london', cam: move([-2.4, 1.6, -0.4], [-3.4, 1.55, -1.3], [-4.6, 0.9, -3.2], [-4.7, 1.6, -3.1], [42, 38], [1, -1]) },
  { id: 'swap', a: 941, b: 1000, set: 'london', cam: move([2.1, 1.5, -0.7], [1.6, 1.5, -1.15], [0.3, 1.25, -2.6], [0.3, 1.25, -2.7], 38, [-1, 1]) },
  { id: 'swap2', a: 1001, b: 1044, set: 'london', cam: move([1.0, 1.35, -1.5], [0.65, 1.3, -1.85], [0.3, 1.2, -2.7], [0.25, 1.2, -2.8], 34, [1, -2]) },
  { id: 'shoe', a: 1045, b: 1100, set: 'london', cam: move([2.3, 1.55, 0.1], [1.7, 1.5, -0.35], [1.0, 1.3, -1.55], [0.95, 1.3, -1.6], 34, [-2, 1]) },
  { id: 'princess', a: 1101, b: 1155, set: 'london', cam: orbit([0.5, 1.2, -2.4], 2.3, 1.85, 0.95, 0.3, 1.65, 1.5, 40, [1, -1]) },
  { id: 'wait', a: 1156, b: 1210, set: 'london', cam: move([6.0, 1.6, 3.8], [4.5, 1.6, 2.7], [2.0, 1.2, -0.6], [1.8, 1.25, -0.8], [44, 38], [0, -3]) },
  { id: 'nobody', a: 1211, b: 1265, set: 'london', cam: move([-3.4, 1.9, -0.4], [-5.2, 2.2, -1.6], [-6.84, 2.4, -2.2], [-6.84, 2.4, -2.2], [40, 30], [-2, 1]) },
  // CUT 1: the beach
  { id: 'ship', a: 1266, b: 1320, set: 'beach', cut: true, cam: follow(shipPath1, [-7.5, 1.4, 7.5], [-5.5, 1.1, 6.0], 44, [3, 0], [0, 1.4, 0]), focus: (f) => add3(shipPath1(f), [0, 1.4, 0]) },
  { id: 'packet', a: 1321, b: 1351, set: 'beach', cam: follow(shipPath1, [-4.6, 0.7, 2.6], [-4.0, 0.75, 2.1], 40, [1, -2], [-3.0, 0.4, 0]), focus: (f) => add3(shipPath1(f), [-3.0, 0.4, 0]) },
  { id: 'sails', a: 1352, b: 1410, set: 'beach', cam: move([BX - 2, 1.6, 4.0], [BX, 2.6, 6.2], add3(shipPath1(1352), [0, 1.6, 0]), [BX + 3, 1.5, 11], 46, [-1, 1]) },
  { id: 'step', a: 1411, b: 1462, set: 'beach', cam: move([BX - 3.2, 1.45, 4.6], [BX - 2.0, 1.5, 3.7], [BX, 1.1, 1.2], [BX - 0.3, 1.1, 1.0], 42, [2, -1]) },
  { id: 'look', a: 1463, b: 1502, set: 'beach', cam: move([BX + 1.6, 1.6, 3.3], [BX + 1.0, 1.55, 2.7], [BX - 0.4, 1.3, 0.7], [BX - 0.6, 1.3, 0.6], 40, [-1, 2]) },
  { id: 'nocap', a: 1503, b: 1568, set: 'beach', cam: move([BX + 0.4, 1.6, 0.6], [BX + 1.0, 1.65, -0.9], [BX + 1.6, 1.55, -3.2], [BX + 3.2, 2.2, -8.0], [38, 44], [1, -2]) },
  { id: 'jungle', a: 1569, b: 1628, set: 'beach', cam: move([BX + 1.0, 1.9, -0.4], [BX - 1.2, 6.2, 8.4], [BX + 0.6, 1.4, -4.0], [BX, 1.0, -4.0], [44, 50], [-2, 0]), cinf: 4 },
  { id: 'rain', a: 1629, b: 1686, set: 'beach', cam: move([BX - 0.6, 1.65, 4.4], [BX - 0.3, 1.6, 3.7], [BX - 0.5, 1.3, 0.6], [BX - 0.6, 1.3, 0.5], 42, [2, -2]) },
  { id: 'storm', a: 1687, b: 1748, set: 'storm', cam: move([BX - 0.4, 1.55, -1.6], [BX + 0.6, 1.7, -1.0], add3(shipPath1(1690), [0, 1.8, 0]), add3(shipPath1(1748), [0, 1.8, 0]), [44, 48], [-3, 2]) },
  { id: 'fever', a: 1749, b: 1784, set: 'storm', cam: move([BX - 3.0, 1.45, 0.8], [BX - 3.6, 1.35, 0.2], [BX - 5.5, 0.9, -2.3], [BX - 5.6, 0.9, -2.4], 42, [1, -1]) },
  { id: 'second', a: 1785, b: 1833, set: 'storm', cam: move([BX - 1.0, 1.7, 3.2], [BX + 0.6, 1.9, 4.0], add3(shipPath2(1785), [0, 2.0, 0]), add3(shipPath2(1833), [0, 1.8, 0]), 44, [2, -1]) },
  { id: 'more', a: 1834, b: 1878, set: 'storm', cam: follow(shipPath2, [-3.6, 1.6, 4.2], [-2.8, 1.5, 3.4], 40, [-1, 2], [0, 1.4, 0]), focus: (f) => add3(shipPath2(f), [0, 1.4, 0]) },
  { id: 'people', a: 1879, b: 1950, set: 'dusk', cam: move([BX + 0.6, 4.2, 5.4], [BX - 1.6, 5.6, 3.4], [BX - 0.6, 0.5, -1.6], [BX - 1.0, 0.4, -2.2], 46, [0, -1]), cinf: 4 },
  { id: 'least', a: 1951, b: 1995, set: 'dusk', cam: move([BX - 3.8, 1.05, 1.5], [BX - 4.3, 0.95, 0.5], [BX - 4.6, 0.85, -1.4], [BX - 4.6, 0.85, -1.4], 38, [1, -1]) },
  { id: 'home', a: 1996, b: 2036, set: 'dusk', cam: move([BX - 0.3, 1.2, 2.3], [BX + 0.7, 1.9, 4.8], [BX - 0.5, 0.6, 0.4], [BX - 0.6, 0.7, 0.2], [40, 46], [-1, 0]) },
  // CUT 2: Paris, then today's auction room through the doorway
  { id: 'paris', a: 2037, b: 2072, set: 'paris', cut: true, cam: move([CX - 0.4, 1.55, -0.4], [CX - 0.9, 1.5, -0.95], [CX - 1.4, 1.4, -2.95], [CX - 1.4, 1.38, -2.95], 32, [-2, 1]) },
  { id: 'france', a: 2073, b: 2104, set: 'paris', cam: move([CX + 0.6, 1.8, 0.6], [CX + 1.2, 2.2, 1.6], [CX - 1.5, 2.4, -3.6], [CX - 1.6, 2.7, -3.6], [40, 46], [1, -1]) },
  { id: 'selling', a: 2105, b: 2140, set: 'paris', cam: move([CX + 2.7, 1.6, 1.9], [CX + 2.0, 1.6, 1.3], [CX + 0.6, 1.2, -1.0], [CX + 0.2, 1.2, -1.4], 42, [-1, 2]) },
  { id: 'again', a: 2141, b: 2176, set: 'paris', cam: orbit([CX - 0.6, 1.3, -1.8], 2.7, 2.2, 0.95, 0.4, 1.7, 1.65, 40, [2, -1]) },
  { id: 'today', a: 2177, b: 2220, set: 'today', cam: move([CX + 2.8, 1.7, 0.9], [CX + 7.6, 1.6, 1.5], [CX + 5.4, 1.6, 0.6], [CX + 10.6, 1.15, -1.4], 44, [0, -2]) },
  { id: 'collect', a: 2221, b: 2261, set: 'today', cam: move([CX + 11.8, 1.6, 1.4], [CX + 11.2, 1.55, 1.0], [CX + 10.0, 1.3, -0.65], [CX + 10.2, 1.25, -0.9], 40, [-2, 1]) },
  { id: 'real', a: 2262, b: 2332, set: 'today', cam: move([CX + 10.6, 1.75, -0.55], [CX + 10.6, 1.4, -0.95], [CX + 10.6, 1.02, -1.4], [CX + 10.6, 1.02, -1.41], [40, 34], [1, -1]), cinf: 11 },
];
const KICKS = [{ f: 101 }, { f: 370 }, { f: 919, a: 0.04 }, { f: 1720, a: 0.03 }, { f: 2105 }];
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, KICKS);
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = {
  london: { ...K.LIGHT.warmHall, az: 140, el: 60, fog: '#efe2cc' },
  beach: { ...K.LIGHT.tropic },
  storm: { ...K.LIGHT.stormy },
  dusk: { ...K.LIGHT.stormy, sun: '#ffc89a', sky: '#d8b8c0', skyHor: '#e8b8a0', skyTop: '#5a5a8a', sunI: 1.0, fog: '#b8a0a8' },
  paris: { ...K.LIGHT.warmHall, az: 100, fog: '#f0dcd0' },
  today: { ...K.LIGHT.parlour, az: 80 },
};
export const lightFor = K.buildLightFor(SEG, LIGHTS);

// ---------- world state ----------
const pulse = (f, per = 18) => { const t = (f % per) / per; return t < 0.2 ? Math.sin(t / 0.2 * Math.PI) : 0; };
export const worldAt = (f) => {
  const S = shotAt(f), W = { obj: {} };
  const pop = (a, k = 10) => { const t = ramp(f, a, a + k); return f < a ? 0.001 : t < 1 ? 1.15 * Math.sin(t * Math.PI / 2) : 1 + 0.15 * Math.exp(-(f - a - k) * 0.25) * Math.cos((f - a - k) * 0.8); };
  W.obj.title = { s: pop(370) }; W.obj.bondSign = { s: pop(906) };
  W.obj.flag = { y: lerp(1.0, 2.55, smooth(ramp(f, 508, 532))) };
  W.obj.cash = { s: f < 881 ? 0.35 : lerp(0.35, 1.25, smooth(ramp(f, 885, 925))) };
  W.obj.platen = { y: 1.35 - 0.36 * (f >= 706 && f < 840 ? pulse(f) : 0) };
  for (let i = 0; i < 8; i++) { const f0 = 712 + i * 13, t = (f - f0) / 34; if (t < 0 || t > 1.4) continue; const k = Math.min(1, t);
    const p = lerp3([5.2, 1.0, -2.2], [0.9 - i * 0.08, 0.9 + i * 0.004, -2.85 + (i % 3) * 0.05], k); W.obj['note' + i] = { x: p[0], y: p[1] + 1.3 * Math.sin(Math.PI * k), z: p[2], rx: -Math.PI / 2 + (1 - k) * 4, ry: i + k * 3 }; }
  W.obj.book = { ry: 0.08 * Math.sin(f * 0.05) };
  if (f >= 1266 && f < 2037) {
    const p1 = shipPath1(f), p2 = shipPath2(f); W.obj.ship1 = { x: p1[0], z: p1[2], ry: Math.atan2(-(shipPath1(f + 1)[2] - p1[2]), shipPath1(f + 1)[0] - p1[0] + 1e-6) || 0.1 };
    W.obj.ship2 = { x: p2[0], z: p2[2], ry: Math.PI - 0.4 };
    W.rain = f >= 1629 && f < 1879 ? smooth(ramp(f, 1629, 1645)) : 0;
    if (f >= 1651 && f < 1700) W.bugs = [BX - 1.5, 1.6, 0.8];
    if (S.id === 'step') W.puffs = SETTLERS.flatMap(([x, z], i) => K.burst(f, 1411 + i * 6, [BX + x, 0.05, z + 1.4], 2, 0.25, 16, 0.08, 0.1)).slice(0, 14);
    W.puffColor = '#e8d8a8';
  }
  if (S.id === 'sells' || S.id === 'line') W.rings = K.ripple(f, 101, [-2.4, 2.4, -4.75], 3, 7, 1.4).map((r) => ({ ...r, tx: -2.4, ty: 2.4, tz: 0 }));
  if (S.id === 'bonds') W.puffs = K.burst(f, 919, [-4.6, 0.6, -3.1], 10, 0.7, 20, 0.1, 0.8), W.puffColor = '#8fbf6a';
  if (S.id === 'real') W.rings = K.ripple(f, 2306, [CX + 10.6, 1.04, -1.4], 2, 8, 0.5);
  return W;
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], P = K.cardMaker(T, CAST, out), id = S.id;
  const mg = (o, pos = MGD) => P('macgregor', { blink: blinkAt(f, 1), look: look(f, 1, 0.4), ...o }, pos);
  const queue = (mood, skip = -1) => QUEUE.forEach(([x, z, who], i) => { if (i === skip) return; const m = mood(i);
    P(who, { blink: blinkAt(f, i + 4) && m.expr !== 'laugh', look: look(f, i + 4, 0.4), ...m }, [x, m.y || 0, z]); });
  if (S.light === 'london') {
    if (f < 101) mg({ expr: cyc(f, 1, ['smirk', 'smugsmile']), walk: walkPh(f), R: 'hang', L: 'hang' }, mgWalk(f));
    else if (id === 'cazique' || id === 'title') mg({ expr: f < 370 ? 'smirk' : 'beam', R: f < 370 ? 'hold' : 'up', propR: f < 370 ? 'deed' : undefined, L: 'hip', headTilt: f > 370 ? 4 : 0 });
    else if (id === 'guide' || id === 'capital' || id === 'fake') mg({ expr: id === 'fake' ? 'wink' : 'grin', R: 'holdUp', propR: 'book', L: 'point' });
    else if (id === 'swap' || id === 'swap2') mg({ expr: 'smugsmile', R: arm('hang', 'holdUp', smooth(ramp(f, 975, 990))), propR: 'bill', L: 'hip' });
    else if (id === 'shoe' || id === 'princess') mg({ expr: 'grin', R: 'holdUp', propR: 'deed', L: 'wave' });
    else if (id === 'wait' || id === 'nobody') mg({ expr: 'smirk', L: 'hip', R: 'chin' });
    else mg({ expr: cyc(f, 1, ['grin', 'smugsmile', 'beam'], 20), R: f > 101 && f < 125 ? 'point' : 'wave', L: 'hip' });
    const front = id === 'swap' || id === 'swap2' ? 1 : id === 'shoe' || id === 'princess' ? 6 : id === 'fake' ? 2 : -1;
    if (front === 1) P('lady1', { expr: cyc(f, 2, ['beam', 'grin']), R: arm('holdUp', 'hang', smooth(ramp(f, 990, 1000))), propR: 'cash', L: f > 1000 ? 'holdUp' : 'hang', propL: f > 1000 ? 'bill' : undefined, blink: blinkAt(f, 2) }, [0.55, 0, -1.75]);
    if (front === 6) P('shoe', { expr: id === 'princess' ? 'beam' : 'grin', L: 'holdUp', propL: 'boot', R: id === 'princess' ? 'wave' : 'hang', blink: blinkAt(f, 6), squash: q2(bob(f, 2, 0.04)) }, [0.95, 0, -1.6]);
    if (front === 2) P('banker', { expr: 'think', R: 'holdUp', propR: 'magnifier', L: 'chin', look: -0.4 }, [1.0, 0, -1.65]);
    const mood = {
      line: (i) => ({ expr: cyc(f, i, ['grin', 'beam', 'think']), R: i % 2 ? 'holdUp' : 'hang', propR: i % 2 ? 'cash' : undefined }),
      ruler: (i) => ({ expr: cyc(f, i, ['beam', 'laugh'], 10), L: 'up', R: i % 2 ? 'up' : 'wave', y: bob(f, i, 0.06) }),
      loves: (i) => ({ expr: cyc(f, i, ['beam', 'laugh', 'grin'], 9), L: 'up', R: 'holdUp', propR: 'cash', y: bob(f, i, 0.08) }),
      wait: (i) => ({ expr: f < 1180 ? 'think' : cyc(f, i, ['think', 'shock', 'nervous'], 10), L: i % 2 ? 'chin' : 'hang', R: 'hang' }),
    }[id] || ((i) => ({ expr: cyc(f, i, ['grin', 'think', 'smile', 'beam'], 18), R: i % 3 === 0 ? 'holdUp' : 'hang', propR: i % 3 === 0 ? 'cash' : undefined, L: i % 3 === 1 ? 'chin' : 'hang' }));
    queue(mood, front === 1 ? 1 : front === 2 ? 2 : -1);
  } else if (S.light === 'beach' || S.light === 'storm' || S.light === 'dusk') {
    if (id === 'ship' || id === 'packet' || id === 'sails') {
      const p = shipPath1(f); SETTLERS.slice(0, 4).forEach(([x, z, who], i) => P(who, { expr: cyc(f, i, ['beam', 'grin']), L: i % 2 ? 'wave' : 'hang', R: 'hang', blink: blinkAt(f, i + 4) }, deck(p, heading(shipPath1, f), DECK_X[i], i % 2 ? 0.55 : 0.35)));
    } else if (id === 'fever') {
      [[-5.3, -2.3, 'gent2'], [-6.3, -2.1, 'lady1'], [-4.6, -2.0, 'kid']].forEach(([x, z, who], i) => P(who, { pose: 'sit', expr: cyc(f, i, ['sleepy', 'nervous'], 20), L: 'hang', R: i === 1 ? 'mouth' : 'hang', blink: blinkAt(f, i) }, [BX + x, 0.4, z], { blob: false }));
    } else if (id === 'second' || id === 'more') {
      const p = shipPath2(f); ['fr1', 'fr2', 'fr3', 'gent1'].forEach((who, i) => P(who, { expr: 'beam', L: 'wave', R: i % 2 ? 'up' : 'hang', blink: blinkAt(f, i + 9) }, deck(p, Math.PI - 0.4, DECK_X[i], i % 2 ? 0.55 : 0.35)));
      SETTLERS.slice(0, 3).forEach(([x, z, who], i) => P(who, { expr: 'shock', L: 'up', R: 'up', blink: false }, [BX + x, 0, z]));
    } else if (id === 'people' || id === 'least' || id === 'home') {
      P('shoe', { expr: 'sleepy', L: 'hang', R: 'hang', look: -0.3, blink: blinkAt(f, 6) }, id === 'least' ? [BX - 4.6, 0, -1.3] : [BX - 0.8, 0, -0.6]);
    } else {
      const walkIn = id === 'step' ? 1 - smooth(ramp(f, 1411, 1450)) : 0;
      SETTLERS.forEach(([x, z, who], i) => {
        const m = { step: { expr: 'beam', L: 'wave', R: 'hang' }, look: { expr: cyc(f, i, ['think', 'neutral'], 14), L: i === 0 ? 'holdUp' : 'chin', propL: i === 0 ? 'magnifier' : undefined, R: 'hang', look: q2(Math.sin(f * 0.08 + i) * 0.7) },
          nocap: { expr: cyc(f, i, ['shock', 'nervous'], 12), L: 'up', R: i % 2 ? 'mouth' : 'up' }, jungle: { expr: 'shock', L: 'up', R: 'up' },
          rain: { expr: cyc(f, i, ['nervous', 'angry', 'shock'], 9), L: f > 1651 && i === 0 ? 'up' : 'hip', R: f > 1651 ? 'wave' : 'mouth' },
          storm: { expr: cyc(f, i, ['shock', 'angry'], 8), L: 'up', R: 'wave' } }[id] || { expr: 'neutral' };
        P(who, { blink: blinkAt(f, i + 4) && !['shock'].includes(m.expr), look: m.look ?? look(f, i, 0.5), walk: walkIn > 0 ? walkPh(f, 0.09, i * 0.2) : undefined, ...m }, [BX + x, bob(f, i, walkIn > 0 ? 0.05 : 0), z + 2.2 * walkIn]);
      });
    }
  } else if (S.light === 'paris') {
    P('macgregor', { expr: id === 'paris' ? 'wink' : cyc(f, 1, ['grin', 'smugsmile']), R: id === 'again' ? 'holdUp' : 'point', propR: id === 'again' ? 'deed' : undefined, L: 'hip', blink: blinkAt(f, 1), look: 0.4 }, [CX - 1.4, 0, -2.95]);
    FRQ.forEach(([x, z, who], i) => P(who, { expr: cyc(f, i, ['beam', 'grin', 'think'], 14), R: i % 2 ? 'holdUp' : 'wave', propR: i % 2 ? 'cash' : undefined, L: 'hang', blink: blinkAt(f, i + 2), y: 0 }, [CX + x, id === 'again' ? bob(f, i, 0.06) : 0, z]));
  } else {
    P('collector', { expr: f < 2240 ? 'think' : 'beam', R: 'holdUp', propR: 'magnifier', L: 'hang', look: -0.5, blink: blinkAt(f, 3) }, [CX + 10.0, 0, -0.65]);
    P('bidder', { pose: 'sit', expr: 'grin', R: f > 2230 ? 'up' : 'hang', L: 'hang', blink: blinkAt(f, 4) }, [CX + 7.4, 0.5, 1.6], { blob: false });
    P('bidder2', { pose: 'sit', expr: cyc(f, 5, ['shock', 'grin'], 20), R: 'hang', L: f > 2245 ? 'up' : 'hang', blink: blinkAt(f, 5) }, [CX + 8.2, 0.5, 1.6], { blob: false });
  }
  return out;
};
export const fxAt = () => [];
