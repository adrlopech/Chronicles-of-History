// The Cottingley fairies (1917-1983). Timed to Raw/voice_tight.wav (77.8 s, 30 fps). Cuts: 944 "But three years later" (London, 1920), 1592 "For decades" (back to the garden, years later).
import * as K from './storykit.js';
const { lerp, lerp3, ramp, smooth, add3, q2, cyc, look, blinkAt, arm, walkPh, bob, move, orbit, follow } = K;
export const FPS = 30, TOTAL = 2333;
const BX = 100;

const CAST = {
  elsie: { outfit: 'dress', top: '#3f6f4a', hairStyle: 'bun', hair: '#3a2418' },
  frances: { kid: true, outfit: 'dress', top: '#f4a6c8', hairStyle: 'pigtails', hair: '#8a5a32' },
  father: { outfit: 'suit', top: '#6b4e36', tie: '#3f6f4a', hat: 'flatcap', hatCol: '#5a4a3a', moustache: '#3a2418' },
  mother: { outfit: 'apron', top: '#7a4fa0', hairStyle: 'bun', hair: '#6b4226' },
  doyle: { outfit: 'suit', top: '#3a3a44', tie: '#b5243a', hair: '#8a7a6a', moustache: '#8a7a6a' },
  expert: { outfit: 'suit', top: '#5a6a7a', tie: '#f2c14e', hairStyle: 'bald', hair: '#9a948a', glasses: 'round' },
  a1: { outfit: 'suit', top: '#26304d', tie: '#f7f4ee', hat: 'tophat', moustache: '#3a2418' },
  a2: { outfit: 'dress', top: '#e0583a', hairStyle: 'ladyhat', hatCol: '#26304d', hair: '#2b211c' },
  a3: { outfit: 'suit', top: '#6b4e36', tie: '#b5243a', hat: 'bowler', moustache: '#c9c2b8', hair: '#c9c2b8' },
  oldElsie: { outfit: 'dress', top: '#5a7ab8', hairStyle: 'bun', hair: '#d8d4cc', glasses: 'round' },
  oldFrances: { outfit: 'dress', top: '#b5463a', hairStyle: 'curly', hair: '#e4e0d8', glasses: 'round' },
  rep1: { outfit: 'suit', top: '#7a5a3a', tie: '#f2c14e', hairStyle: 'curly', hair: '#3a2418' },
  rep2: { outfit: 'hoodie', top: '#3a6fd1', print: '#f4f0e8', hairStyle: 'bun', hair: '#d9a441' },
};
const FR = [0.75, 0, -0.95], EL = [2.7, 0, 1.9], FA = [3.8, 0, 0.9], MO = [-0.6, 0, 1.6], DO = [BX - 0.8, 0, -1.4], EX = [BX + 3.0, 0, -0.7];
const OE = [0.0, 0, 0.9], OF = [1.0, 0, 1.0], ARG = [['a1', BX - 2.6, 0.6], ['a2', BX - 1.4, 1.4], ['a3', BX + 0.6, 1.2], ['a1', BX + 1.8, 0.4]];
const FY = (f, i) => { const b = [[0.25, 1.35, -0.55], [0.55, 1.6, -0.5], [1.05, 1.5, -0.55], [1.25, 1.15, -0.5]][i]; return [b[0] + 0.06 * Math.sin(f * 0.11 + i * 1.6), b[1] + 0.06 * Math.sin(f * 0.17 + i), b[2]]; };

const SEG = [
  { id: 'intro', a: 0, b: 41, set: 'garden', cam: move([0.6, 3.6, 7.0], [0.4, 2.4, 5.0], [0, 1.6, -6], [0.6, 1.0, -1.2], [48, 44], [-1, 1]), cinf: 4 },
  { id: 'girls', a: 42, b: 102, set: 'garden', cam: orbit([1.4, 1.0, 0.4], 3.6, 3.2, 0.5, 0.1, 1.6, 1.5, 44, [2, -1]) },
  { id: 'photo', a: 103, b: 138, set: 'garden', cam: move([1.0, 1.6, 2.8], [1.2, 1.55, 2.5], [2.3, 1.3, 1.3], [2.3, 1.3, 1.25], [40, 36], [-1, 1]), cinf: 11 },
  { id: 'fairies', a: 139, b: 184, set: 'garden', cam: move([0.95, 1.45, 1.4], [0.85, 1.4, 1.0], [0.75, 1.4, -0.55], [0.75, 1.4, -0.55], [38, 32], [1, -1]), cinf: 11 },
  { id: 'sherlock', a: 185, b: 228, set: 'garden', cam: move([-2.8, 1.2, 2.2], [-2.6, 1.1, 2.05], [-1.6, 0.6, 1.75], [-1.6, 0.6, 1.75], [38, 32], [-1, 1]) },
  { id: 'believes', a: 229, b: 280, set: 'garden', cam: move([1.6, 1.5, 1.6], [1.2, 1.4, 0.8], add3(FR, [0, 1.0, 0]), [0.7, 1.25, -1.2], [44, 38], [1, -1]) },
  { id: 'elsie', a: 281, b: 340, set: 'garden', cam: move([3.6, 1.6, 4.0], [3.2, 1.55, 3.5], add3(EL, [0, 1.35, 0]), add3(EL, [0, 1.35, 0]), [40, 34], [-1, 1]) },
  { id: 'cousin', a: 341, b: 380, set: 'garden', cam: move([1.4, 1.1, 1.0], [1.2, 1.05, 0.6], add3(FR, [0, 0.9, 0]), add3(FR, [0, 0.9, 0]), [40, 34], [1, -1]) },
  { id: 'nine', a: 381, b: 418, set: 'garden', cam: orbit(add3(FR, [0, 0.8, 0]), 1.9, 1.7, 0.6, 0.2, 1.1, 1.1, 38, [-1, 1]) },
  { id: 'wet', a: 419, b: 465, set: 'garden', cam: follow((f) => lerp3([0.4, 0, -1.4], [0.0, 0, 1.0], smooth(ramp(f, 419, 465))), [1.6, 1.2, 2.2], [1.4, 1.1, 2.0], 42, [1, -1], [0, 0.8, 0]) },
  { id: 'stream', a: 466, b: 516, set: 'garden', cam: move([1.4, 1.1, 3.0], [-2.4, 0.7, -0.8], [0.0, 0.8, 1.0], [-3.4, 0.2, -2.6], [42, 36], [1, 1]), ease: 'io' },
  { id: 'says', a: 517, b: 560, set: 'garden', cam: move([0.8, 1.3, 3.6], [0.4, 1.25, 3.2], [-0.3, 1.0, 1.3], [-0.3, 1.0, 1.3], [42, 38], [1, -1]) },
  { id: 'playing', a: 561, b: 598, set: 'garden', cam: move([0.4, 1.0, 2.6], [0.2, 0.95, 2.3], add3([0.0, 0, 1.0], [0, 0.85, 0]), add3([0.0, 0, 1.0], [0, 0.85, 0]), [36, 32], [-1, 1]) },
  { id: 'nobody', a: 599, b: 634, set: 'garden', cam: move([-1.6, 1.5, 3.4], [-1.8, 1.5, 3.0], add3(MO, [0, 1.3, 0]), add3(MO, [0, 1.3, 0]), [38, 34], [1, -1]) },
  { id: 'borrows', a: 635, b: 694, set: 'garden', cam: move([4.6, 1.6, 3.4], [4.2, 1.55, 2.8], [3.2, 1.2, 1.4], [2.5, 1.3, 1.3], [42, 38], [-1, 1]) },
  { id: 'click', a: 695, b: 754, set: 'garden', cam: move([1.8, 1.5, 2.6], [1.6, 1.45, 2.2], [2.3, 1.3, 1.3], [0.75, 1.3, -0.8], [40, 44], [1, -1]) },
  { id: 'four', a: 755, b: 804, set: 'garden', cam: move([1.0, 1.45, 1.1], [0.85, 1.42, 0.8], [0.75, 1.4, -0.55], [0.75, 1.4, -0.55], [36, 32], [-1, 1]), cinf: 11 },
  { id: 'dancing', a: 805, b: 855, set: 'garden', cam: orbit([0.75, 1.4, -0.55], 1.8, 1.6, 0.3, 0.9, 1.5, 1.45, 38, [1, -1]), cinf: 11 },
  { id: 'shrugs', a: 856, b: 898, set: 'garden', cam: move([4.6, 1.6, 2.2], [4.4, 1.55, 1.8], add3(FA, [0, 1.3, 0]), add3(FA, [0, 1.3, 0]), [38, 32], [-1, 1]) },
  { id: 'cutouts', a: 899, b: 943, set: 'garden', cam: orbit(add3(FA, [-0.4, 1.2, 0]), 2.4, 2.1, 0.2, 0.7, 1.5, 1.4, 40, [1, -1]) },
  // CUT 1: London 1920
  { id: 'years', a: 944, b: 996, set: 'study', cut: true, cam: move([BX + 0.6, 2.4, 4.2], [BX + 0.2, 2.0, 3.0], [BX, 2.6, -4.9], [BX - 0.8, 1.3, -1.4], [48, 44], [1, -1]), cinf: 4 },
  { id: 'doyle', a: 997, b: 1053, set: 'study', cam: move([BX + 0.4, 1.6, 0.6], [BX + 0.1, 1.55, 0.2], add3(DO, [0, 1.35, 0]), add3(DO, [0, 1.35, 0]), [38, 32], [-1, 1]) },
  { id: 'wait', a: 1054, b: 1100, set: 'study', cam: move([BX - 2.4, 2.2, 1.2], [BX - 3.4, 2.3, 0.2], [BX - 5.85, 2.4, -1.5], [BX - 5.85, 2.4, -1.5], [42, 36], [1, -1]) },
  { id: 'detective', a: 1101, b: 1152, set: 'study', cam: orbit(add3(DO, [-0.6, 1.3, 0]), 2.8, 2.5, -0.6, -0.1, 1.6, 1.5, 42, [-1, 1]) },
  { id: 'yes', a: 1153, b: 1200, set: 'hush', cam: move([BX + 0.6, 1.6, 0.8], [BX + 0.3, 1.55, 0.4], add3(DO, [0, 1.35, 0]), add3(DO, [0, 1.4, 0]), [36, 30], [1, -1]) },
  { id: 'spirits', a: 1201, b: 1256, set: 'hush', cam: move([BX - 0.6, 1.5, 1.6], [BX - 0.4, 1.8, 0.8], add3(DO, [0, 1.3, 0]), add3(DO, [0, 2.2, 0]), [42, 40], [-1, 1]) },
  { id: 'y1920', a: 1257, b: 1305, set: 'study', cam: move([BX + 0.6, 1.8, 0.4], [BX + 0.3, 1.7, -0.4], [BX - 0.3, 1.2, -2.0], [BX - 0.3, 1.5, -2.0], [42, 38], [1, -1]) },
  { id: 'strand', a: 1306, b: 1342, set: 'study', cam: move([BX - 0.1, 1.6, -0.6], [BX - 0.2, 1.55, -0.9], [BX - 0.3, 1.5, -2.0], [BX - 0.3, 1.5, -2.0], [40, 34], [-1, 1]) },
  { id: 'arguing', a: 1343, b: 1380, set: 'study', cam: move([BX + 0.4, 1.8, 4.2], [BX + 0.0, 1.7, 3.6], [BX - 0.4, 1.2, 0.8], [BX - 0.4, 1.2, 0.8], [46, 42], [1, -1]) },
  { id: 'arguing2', a: 1381, b: 1411, set: 'study', cam: orbit([BX - 0.4, 1.2, 0.9], 2.8, 2.5, 0.5, -0.2, 1.5, 1.5, 42, [-2, 1]) },
  { id: 'expert', a: 1412, b: 1457, set: 'study', cam: move([BX + 4.2, 1.6, 1.2], [BX + 3.9, 1.55, 0.8], add3(EX, [0, 1.3, 0]), add3(EX, [0, 1.3, 0]), [38, 32], [-1, 1]) },
  { id: 'nofake', a: 1458, b: 1514, set: 'study', cam: move([BX + 3.0, 1.6, 1.2], [BX + 2.9, 1.4, 0.6], [BX + 3.0, 0.82, -1.4], [BX + 3.0, 1.15, -0.9], [40, 36], [1, -1]) },
  { id: 'more', a: 1515, b: 1558, set: 'study', cam: move([BX + 2.2, 2.2, -1.4], [BX + 2.6, 2.25, -2.0], [BX + 2.6, 2.2, -4.8], [BX + 3.0, 2.3, -4.8], [44, 40], [-1, 1]) },
  { id: 'five', a: 1559, b: 1591, set: 'study', cam: move([BX + 3.0, 2.3, -1.8], [BX + 3.0, 2.3, -2.2], [BX + 3.0, 2.3, -4.8], [BX + 3.0, 2.3, -4.8], [44, 40], [1, -1]) },
  // CUT 2: the garden, decades later
  { id: 'decades', a: 1592, b: 1642, set: 'later', cut: true, cam: move([0.4, 3.0, 6.4], [0.5, 2.0, 4.6], [0, 1.6, -4], [0.5, 1.2, 0.9], [48, 44], [-1, 1]) },
  { id: 'nothing', a: 1643, b: 1677, set: 'later', cam: move([0.6, 1.6, 3.2], [0.5, 1.55, 2.8], [0.5, 1.3, 0.95], [0.5, 1.3, 0.95], [40, 36], [1, -1]) },
  { id: 'reporters', a: 1678, b: 1712, set: 'later', cam: move([-2.6, 1.6, 4.2], [-2.8, 1.6, 3.8], [-2.0, 1.3, 2.4], [-2.0, 1.3, 2.4], [42, 38], [-1, 1]) },
  { id: 'research', a: 1713, b: 1749, set: 'later', cam: orbit([-1.0, 1.3, 1.8], 3.0, 2.7, 0.9, 0.4, 1.6, 1.5, 42, [1, -1]) },
  { id: 'smile', a: 1750, b: 1803, set: 'later', cam: move([0.5, 1.55, 3.4], [0.5, 1.5, 3.0], [0.5, 1.4, 0.95], [0.5, 1.4, 0.95], [46, 42], [-1, 1]) },
  { id: 'y1983', a: 1804, b: 1852, set: 'later', cam: move([0.6, 2.0, 2.4], [0.6, 2.3, 1.8], [0.5, 1.4, 0.9], [0.6, 2.6, -0.6], [44, 40], [1, -1]) },
  { id: 'admit', a: 1853, b: 1879, set: 'later', cam: move([1.6, 1.5, 2.6], [1.4, 1.5, 2.3], add3(OF, [0, 1.3, 0]), add3(OF, [0, 1.3, 0]), [38, 34], [-1, 1]) },
  { id: 'drawings', a: 1880, b: 1942, set: 'later', cam: move([-1.4, 1.9, 1.0], [-1.5, 1.75, 0.75], [-1.6, 0.81, 0.2], [-1.6, 0.81, 0.2], [42, 38], [1, -1]), cinf: 11 },
  { id: 'cutout', a: 1943, b: 1981, set: 'later', cam: move([-0.8, 1.3, 1.0], [-0.95, 1.25, 0.85], [-1.25, 1.1, 0.25], [-1.25, 1.1, 0.25], [36, 32], [-1, 1]), cinf: 11 },
  { id: 'hatpins', a: 1982, b: 2035, set: 'later', cam: orbit([-1.25, 0.95, 0.3], 1.1, 1.0, 0.5, 1.4, 1.1, 1.0, 38, [1, -1]), cinf: 11 },
  { id: 'excuse', a: 2036, b: 2090, set: 'later', cam: move([0.2, 1.55, 2.6], [0.1, 1.5, 2.2], add3(OE, [0, 1.3, 0]), add3(OE, [0, 1.3, 0]), [38, 32], [1, -1]) },
  { id: 'kids', a: 2091, b: 2135, set: 'later', cam: orbit([0.5, 1.2, 0.95], 3.0, 2.7, -0.4, 0.2, 1.6, 1.5, 42, [-1, 1]) },
  { id: 'quiet', a: 2136, b: 2170, set: 'later', cam: move([0.4, 1.5, 3.2], [0.45, 1.48, 3.0], [0.5, 1.4, 0.95], [0.5, 1.4, 0.95], [44, 40], [1, -1]) },
  { id: 'quiet2', a: 2171, b: 2205, set: 'later', cam: move([-0.6, 1.6, 3.0], [-0.4, 1.7, 3.4], [0.5, 1.2, 0.95], [0.4, 1.4, 0.6], [42, 46], [-1, 1]) },
  { id: 'swears', a: 2206, b: 2263, set: 'later', cam: move([1.5, 1.55, 2.4], [1.3, 1.5, 2.1], add3(OF, [0, 1.3, 0]), add3(OF, [0, 1.35, 0]), [38, 32], [-1, 1]) },
  { id: 'fifth', a: 2264, b: 2332, set: 'later', cam: move([0.6, 1.9, 3.6], [0.5, 1.8, 2.8], [0.4, 1.6, -0.4], [0.4, 1.7, -0.4], [44, 38], [1, -1]) },
];
const KICKS = [{ f: 139, a: 0.02 }, { f: 695 }, { f: 1313, a: 0.02 }, { f: 1853, a: 0.03 }];
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, KICKS);
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = {
  garden: { ...K.LIGHT.dayOut, az: 140 },
  study: { ...K.LIGHT.warmHall, az: 100 },
  hush: { ...K.LIGHT.warmHall, az: 100, sunI: 1.0, vig: 0.5, sat: 0.95, fog: '#8a7060' },
  later: { ...K.LIGHT.dayOut, az: 200, el: 30, sun: '#ffd8a8', sky: '#ffe0c0', skyHor: '#ffc8a0', fog: '#f0d0b0', sat: 1.1 },
};
export const lightFor = K.buildLightFor(SEG, LIGHTS);

// ---------- world ----------
const pop = (f, a, k = 10) => { const t = ramp(f, a, a + k); return f < a ? 0.001 : t < 1 ? 1.15 * Math.sin(t * Math.PI / 2) : 1 + 0.15 * Math.exp(-(f - a - k) * 0.25) * Math.cos((f - a - k) * 0.8); };
export const worldAt = (f) => {
  const S = shotAt(f), W = { obj: {} };
  const showF = f >= 139 && f < 280 || f >= 700 && f < 944;
  for (let i = 0; i < 4; i++) { const p = FY(f, i); W.obj['fy' + i] = showF ? { x: p[0], y: p[1], z: p[2], rz: 0.15 * Math.sin(f * 0.1 + i) } : { vis: false }; }
  W.obj.flash = { s: f >= 695 && f < 712 ? 1 + 2 * (1 - (f - 695) / 17) : 0.001 };
  W.obj.strand = { s: pop(f, 1313) }; for (let i = 0; i < 5; i++) W.obj['ph' + i] = { s: f < 1515 ? 0.001 : pop(f, 1520 + i * 10) };
  W.obj.y83 = { s: f >= 1592 ? pop(f, 1812) : 0.001 }; W.obj.fifth = { s: f >= 2264 ? pop(f, 2284, 14) : 0.001 };
  const later = f >= 1592; W.obj.gift = { vis: later }; W.obj.pins = { vis: later }; W.obj.cutout = later ? { rz: 0.1 * Math.sin(f * 0.07) } : { vis: false }; W.obj.camera = { vis: !later };
  if (S.id === 'click') W.rings = K.ripple(f, 695, [2.3, 1.3, 1.05], 3, 8, 0.4);
  if (S.id === 'fairies' || S.id === 'four' || S.id === 'dancing') { W.puffs = K.burst(f, S.a, [0.75, 1.4, -0.55], 12, 0.5, 40, 0.025, 0.3); W.puffColor = '#fff4b0'; }
  if (S.id === 'wet') { W.puffs = K.burst(f, 425, add3(lerp3([0.4, 0, -1.4], [0.0, 0, 1.0], smooth(ramp(f, 419, 465))), [0, 0.6, 0]), 10, 0.3, 20, 0.04, -0.4); W.puffColor = '#a8d8f0'; }
  if (S.id === 'spirits' || S.id === 'yes') { W.puffs = K.burst(f, 1160, add3(DO, [0, 2.0, 0]), 12, 1.2, 60, 0.15, 0.4); W.puffColor = '#e8f0ff'; }
  if (S.id === 'strand') W.rings = K.ripple(f, 1313, [BX - 0.3, 1.5, -1.95], 2, 9, 1.0);
  if (S.id === 'arguing' || S.id === 'arguing2') { W.puffs = K.burst(f, 1350, [BX - 0.4, 2.2, 0.9], 10, 1.2, 24, 0.07, 0.6); W.puffColor = '#f4efe0'; }
  if (S.id === 'fifth') { W.rings = K.ripple(f, 2290, [0.4, 1.7, -0.35], 3, 10, 0.7); W.ringColor = '#f2c14e'; }
  return W;
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], P = K.cardMaker(T, CAST, out), id = S.id, set = S.light;
  if (set === 'garden') {
    const frPos = id === 'wet' ? lerp3([0.4, 0, -1.4], [0.0, 0, 1.0], smooth(ramp(f, 419, 465))) : ['says', 'playing', 'nobody'].includes(id) ? [0.0, 0, 1.0] : FR;
    P('frances', { expr: { fairies: 'beam', believes: 'beam', four: 'beam', dancing: 'laugh', wet: 'grin', playing: 'beam', nobody: 'nervous', cousin: 'smile', nine: 'grin', click: 'smile' }[id] || cyc(f, 2, ['smile', 'grin'], 20),
      L: id === 'dancing' || id === 'playing' ? 'up' : 'hang', R: id === 'says' || id === 'playing' ? 'point' : 'hang', walk: id === 'wet' ? walkPh(f) : undefined, look: id === 'four' || id === 'fairies' ? 0.6 : -0.3, blink: blinkAt(f, 2) }, frPos);
    const elPos = id === 'borrows' ? lerp3([3.4, 0, 1.0], [2.7, 0, 1.9], smooth(ramp(f, 640, 680))) : EL;
    P('elsie', { expr: { click: 'smirk', borrows: 'sly', elsie: 'smile', shrugs: 'smugsmile', cutouts: 'smugsmile' }[id] || cyc(f, 1, ['smile', 'sly'], 22), R: ['borrows', 'click'].includes(id) ? 'holdUp' : 'hang', propR: ['borrows', 'click'].includes(id) ? 'radiobox' : undefined,
      L: id === 'click' ? 'point' : 'hip', look: -0.6, blink: blinkAt(f, 1) && id !== 'click' }, elPos);
    if (['shrugs', 'cutouts', 'borrows', 'nobody', 'intro', 'girls'].includes(id)) P('father', { expr: id === 'shrugs' || id === 'cutouts' ? 'bored' : id === 'nobody' ? 'smirk' : 'smile', R: id === 'cutouts' ? 'holdUp' : id === 'shrugs' ? 'up' : 'hang', propR: id === 'cutouts' ? 'envelope' : undefined,
      L: id === 'shrugs' ? 'up' : 'hip', look: -0.5, blink: blinkAt(f, 3) }, FA);
    if (['says', 'playing', 'nobody', 'girls', 'intro'].includes(id)) P('mother', { expr: id === 'nobody' ? 'smirk' : cyc(f, 4, ['think', 'smile'], 20), R: 'hip', L: id === 'nobody' ? 'cross' : 'hang', look: 0.4, blink: blinkAt(f, 4) }, MO);
  } else if (set === 'study' || set === 'hush') {
    P('doyle', { expr: { doyle: 'smile', yes: 'think', spirits: 'beam', y1920: 'beam', strand: 'beam', detective: 'smugsmile', wait: 'smile' }[id] || 'smile', R: id === 'y1920' || id === 'strand' ? 'point' : id === 'spirits' ? 'up' : 'holdUp',
      propR: ['doyle', 'detective', 'years'].includes(id) ? 'pipe' : undefined, L: id === 'spirits' ? 'up' : 'hip', look: 0.3, blink: blinkAt(f, 1) && id !== 'spirits' }, DO);
    P('expert', { expr: id === 'nofake' ? 'shock' : 'think', R: 'holdUp', propR: 'magnifier', L: id === 'nofake' ? 'up' : 'chin', look: -0.3, blink: blinkAt(f, 2) }, EX);
    if (f >= 1343) ARG.forEach(([who, x, z], i) => P(who, { expr: cyc(f, i, ['angry', 'laugh', 'shock', 'beam'], 9), L: i % 2 ? 'point' : 'up', R: i % 2 ? 'hip' : 'point', talk: f % 6 < 3, blink: false, look: i % 2 ? -0.7 : 0.7 }, [x, bob(f, i, 0.05), z], { flip: i % 2 === 1 }));
  } else {
    const askers = ['reporters', 'research', 'nothing', 'decades', 'smile', 'kids'].includes(id);
    P('oldElsie', { expr: { smile: 'smugsmile', admit: 'laugh', excuse: 'think', quiet: 'sly', quiet2: 'smile', y1983: 'grin', kids: 'smile' }[id] || cyc(f, 1, ['smile', 'smugsmile'], 22), R: id === 'excuse' ? 'chin' : 'hang', L: id === 'admit' ? 'up' : 'hip', look: 0.5, blink: blinkAt(f, 1) }, OE);
    P('oldFrances', { expr: { swears: 'stern', fifth: 'beam', smile: 'smile', admit: 'grin', quiet: 'smirk' }[id] || cyc(f, 2, ['smile', 'think'], 22), R: id === 'swears' ? 'up' : id === 'fifth' ? 'point' : 'hang', L: 'hang', look: id === 'fifth' ? -0.6 : -0.4, blink: blinkAt(f, 2) }, OF);
    if (askers) { P('rep1', { expr: cyc(f, 5, ['think', 'grin'], 14), R: 'holdUp', propR: 'clipboard', L: 'point', talk: f % 8 < 4, blink: blinkAt(f, 5) }, [-2.2, 0, 2.2]); P('rep2', { expr: cyc(f, 6, ['shock', 'think'], 18), R: 'holdUp', propR: 'phone', L: 'hang', blink: blinkAt(f, 6) }, [-1.0, 0, 2.8]); }
  }
  return out;
};
export const fxAt = () => [];
