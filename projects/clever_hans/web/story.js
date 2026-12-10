// Clever Hans (1904): the horse that read faces. Timed to Raw/voice_tight.wav (81.1 s, 30 fps). Cuts: 1027 "Then" (test stable), 2240 "Today" (lab).
import * as K from './storykit.js';
const { lerp, lerp3, ramp, smooth, add3, q2, cyc, look, blinkAt, arm, walkPh, bob, move, orbit } = K;
export const FPS = 30, TOTAL = 2434;
const BX = 100, CX = 200;

const CAST = {
  osten: { outfit: 'trench', top: '#3a3a44', hat: 'fedora', hatCol: '#1f1a1c', hair: '#f4f0e8', beard: '#f4f0e8', shoes: '#1a1416' },
  pfungst: { outfit: 'suit', top: '#5a4a3a', tie: '#b5243a', hair: '#3a2418', glasses: 'round', moustache: '#3a2418' },
  ex1: { outfit: 'suit', top: '#26304d', tie: '#f7f4ee', hat: 'tophat', moustache: '#c9c2b8', hair: '#c9c2b8' },
  ex2: { outfit: 'uniform', hat: 'cap', moustache: '#3a2418', hair: '#3a2418' },
  ex3: { outfit: 'suit', top: '#6b4e36', tie: '#3f6f4a', hairStyle: 'bald', hair: '#9a948a', glasses: 'round', beard: '#9a948a' },
  w1: { outfit: 'overalls', top: '#4a5a7a', hat: 'flatcap', hatCol: '#5a3a24', moustache: '#5a3b2a' },
  w2: { outfit: 'dress', top: '#7a4fa0', hairStyle: 'ladyhat', hatCol: '#3f6f4a', hair: '#6b4226' },
  w3: { outfit: 'suit', top: '#6b4e36', tie: '#3f6f4a', hat: 'bowler', moustache: '#2b211c' },
  w4: { kid: true, outfit: 'school', top: '#3a6fd1', hat: 'cap', hatCol: '#26304d' },
  w5: { outfit: 'dress', top: '#e0583a', hairStyle: 'ladyhat', hatCol: '#26304d', hair: '#d9a441' },
  w6: { outfit: 'apron', top: '#c08a52', hairStyle: 'bun', hair: '#2b211c' },
  kidA: { kid: true, outfit: 'tee', top: '#e0583a', hairStyle: 'pigtails', hair: '#6b4226' },
  kidB: { kid: true, outfit: 'tee', top: '#3f8f4f', hat: 'cap', hatCol: '#f2c14e' },
  sci: { outfit: 'lab', top: '#f4f4f0', hairStyle: 'bun', hair: '#2b211c', glasses: 'round' },
  tech: { outfit: 'hoodie', top: '#2f5f9a', print: '#7fd8ff', hairStyle: 'curly', hair: '#3a2418' },
};

// ---------- positions ----------
const HA = [0, 0, -1.2], VO = [1.35, 0, -0.75], EASEL = [2.9, 1.55, -2.0];
const HB = [BX + 0.2, 0, -1.4], PF = [BX + 1.7, 0, -0.9], VOB = [BX - 1.4, 0, -0.7], HC = [CX + 1.7, 0, -1.3], SC = [CX - 1.3, 0, -1.2];
const CROWD = [['w1', -4.2, -3.9], ['w2', -3.0, -4.0], ['w3', -1.8, -4.1], ['w4', -0.7, -3.9], ['w5', 0.6, -4.1], ['w6', 1.7, -4.0], ['w1', 3.6, -3.9], ['w3', 4.6, -4.0]];
const EXP = [['ex1', -4.3, 0.1], ['ex2', -2.5, 0.05], ['ex3', -3.4, -0.4]];
const expWalk = (f, i) => lerp3([-8 - i, 0, 1.5 + i * 0.4], [EXP[i][1], 0, EXP[i][2]], smooth(ramp(f, 734 + i * 6, 784 + i * 6)));
const hoof = (H) => add3(H, [0.34, 0.12, 0.02]), eye = (H) => add3(H, [0.62, 1.35, 0.02]);
const TAPS = [445, 451, 457, 461, 469];

// ---------- camera plan ----------
const SEG = [
  { id: 'intro', a: 0, b: 35, set: 'yard', cam: orbit(add3(HA, [0.2, 1.0, 0]), 3.0, 2.6, 0.55, 0.2, 1.5, 1.3, 42, [3, -1]) },
  { id: 'berlin', a: 36, b: 96, set: 'yard', cam: move([0.6, 3.6, 6.2], [0.3, 2.4, 4.0], [0, 3.6, -9], [0.2, 1.0, -1.4], [50, 44], [-1, 1]), cinf: 4 },
  { id: 'tap', a: 97, b: 130, set: 'yard', cam: move([1.3, 0.5, 0.6], [1.0, 0.4, 0.2], hoof(HA), add3(hoof(HA), [0, 0.1, 0]), 36, [2, -1]), cinf: 11 },
  { id: 'tap2', a: 131, b: 162, set: 'yard', cam: orbit(add3(HA, [0.2, 0.6, 0]), 2.4, 2.1, -0.6, -0.2, 0.8, 1.0, 40, [-1, 2]) },
  { id: 'experts', a: 163, b: 205, set: 'yard', cam: move([-1.2, 1.7, 3.6], [-1.8, 1.6, 3.2], [-3.4, 1.2, 0], [-3.4, 1.3, 0.1], [44, 40], [1, -1]) },
  { id: 'trick', a: 206, b: 240, set: 'yard', cam: move([-2.6, 1.55, 2.4], [-3.0, 1.5, 2.1], [-3.0, 1.35, 0], [-3.2, 1.4, 0], 36, [-1, 1]) },
  { id: 'owner', a: 241, b: 295, set: 'yard', cam: move([3.6, 1.7, 2.6], [2.8, 1.6, 1.6], [0.6, 1.2, -1.0], [1.35, 1.35, -0.75], [44, 38], [2, -1]) },
  { id: 'name', a: 296, b: 340, set: 'yard', cam: move([2.0, 1.55, 0.9], [1.75, 1.5, 0.55], [1.35, 1.4, -0.75], [1.35, 1.38, -0.75], 34, [-1, 1]) },
  { id: 'asks', a: 341, b: 380, set: 'yard', cam: move([2.8, 1.6, 0.4], [2.5, 1.7, 0.1], [0, 1.1, -2.4], [-0.6, 1.3, -3.0], 44, [1, -2]) },
  { id: 'crowd', a: 381, b: 413, set: 'yard', cam: move([-2.6, 1.5, -1.6], [-0.6, 1.5, -1.8], [-3.0, 1.3, -4.0], [0.0, 1.3, -4.0], 42, [-1, 1]) },
  { id: 'three', a: 414, b: 444, set: 'yard', cam: move([2.6, 1.6, 0.2], [2.75, 1.58, -0.4], EASEL, EASEL, [38, 32], [1, -1]) },
  { id: 'taps', a: 445, b: 482, set: 'yard', cam: move([1.6, 0.8, 1.6], [1.3, 0.75, 1.2], add3(HA, [0.3, 0.5, 0]), add3(HA, [0.3, 0.45, 0]), 40, [-2, 2]) },
  { id: 'adds', a: 483, b: 529, set: 'yard', cam: move([0.6, 1.5, 2.2], [1.6, 1.6, 1.6], add3(HA, [0.4, 1.0, 0]), EASEL, 42, [1, -1]) },
  { id: 'time', a: 530, b: 565, set: 'yard', cam: move([3.4, 1.7, 0.8], [3.2, 1.65, 0.3], EASEL, EASEL, [38, 34], [-1, 1]) },
  { id: 'spells', a: 566, b: 612, set: 'yard', cam: orbit(add3(HA, [1.2, 1.1, -0.4]), 3.0, 2.7, 0.2, 0.7, 1.4, 1.6, 44, [2, -1]) },
  { id: 'crazy', a: 613, b: 671, set: 'yard', cam: move([0.4, 1.5, 1.6], [0.0, 4.2, 5.6], [-0.5, 1.4, -4.0], [-0.5, 1.0, -2.6], [44, 50], [-1, 2]), cinf: 4 },
  { id: 'news', a: 672, b: 733, set: 'yard', cam: move([-3.6, 1.6, -1.0], [-4.3, 1.5, -2.0], [-5.6, 1.4, -3.3], [-5.3, 1.35, -3.4], [42, 34], [1, -1]) },
  { id: 'comm', a: 734, b: 790, set: 'yard', cam: move([-1.0, 1.6, 4.2], [-2.0, 1.6, 3.4], [-6, 1.2, 1.4], [-3.4, 1.2, 0.2], 46, [-2, 1]) },
  { id: 'signals', a: 791, b: 843, set: 'yard', cam: move([0.4, 1.45, 1.4], [0.1, 1.4, 1.0], [-0.6, 1.3, -0.6], [-0.4, 1.25, -0.8], 38, [1, -2]) },
  { id: 'hidden', a: 844, b: 892, set: 'yard', cam: move([3.8, 1.5, 0.2], [3.8, 1.55, -0.4], [2.6, 1.0, -2.6], [2.5, 1.2, -2.9], 42, [-1, 1]) },
  { id: 'nothing', a: 893, b: 922, set: 'yard', cam: move([-2.2, 1.7, 3.2], [-2.6, 1.8, 2.8], [-3.4, 1.6, 0], [-3.4, 1.8, 0.2], 44, [2, -1]) },
  { id: 'sept', a: 923, b: 983, set: 'yard', cam: move([-2.8, 1.8, 2.4], [-3.1, 1.85, 1.9], [-3.4, 1.7, 0], [-3.4, 1.9, 0], [40, 36], [-1, 1]) },
  { id: 'notrick', a: 984, b: 1026, set: 'yard', cam: move([-3.0, 1.8, 3.9], [-3.2, 1.8, 3.4], [-3.4, 1.6, 0], [-3.4, 1.7, 0], [46, 42], [1, -1]) },
  // CUT 1: the test stable
  { id: 'pfungst', a: 1027, b: 1062, set: 'stable', cut: true, cam: move([BX + 2.6, 1.55, 1.2], [BX + 2.3, 1.5, 0.8], add3(PF, [0, 1.35, 0]), add3(PF, [0, 1.35, 0]), 34, [-2, 1]) },
  { id: 'pname', a: 1063, b: 1110, set: 'stable', cam: orbit(add3(PF, [-0.6, 1.1, -0.2]), 3.0, 2.6, 0.5, 0.15, 1.5, 1.4, 42, [1, -1]) },
  { id: 'pasks', a: 1111, b: 1160, set: 'stable', cam: move([BX + 3.2, 1.6, 1.6], [BX + 2.8, 1.6, 1.0], [BX + 0.8, 1.2, -1.2], [BX + 1.0, 1.2, -1.2], 42, [2, -1]) },
  { id: 'unknown', a: 1161, b: 1215, set: 'stable', cam: move([BX + 2.1, 1.55, 0.2], [BX + 1.95, 1.5, -0.1], add3(PF, [-0.15, 1.3, 0]), add3(PF, [-0.15, 1.25, 0]), 34, [-1, 2]) },
  { id: 'knows', a: 1216, b: 1275, set: 'stable', cam: move([BX + 0.5, 1.8, 2.0], [BX - 0.6, 1.9, 1.0], [BX - 1.6, 1.5, -2.6], [BX - 2.6, 1.7, -4.0], 48, [1, -1]) },
  { id: 'n89', a: 1276, b: 1335, set: 'stable', cam: move([BX - 2.6, 1.9, -1.4], [BX - 2.8, 2.0, -1.9], [BX - 3.0, 1.9, -4.4], [BX - 3.2, 2.2, -4.4], 40, [-1, 1]) },
  { id: 'n6', a: 1336, b: 1387, set: 'stable', cam: move([BX - 1.9, 1.5, -2.6], [BX - 2.0, 1.4, -3.0], [BX - 2.2, 1.3, -4.4], [BX - 2.2, 1.25, -4.4], [38, 34], [1, -1]) },
  { id: 'wait', a: 1388, b: 1440, set: 'stable', cam: move([BX + 2.6, 1.5, 0.6], [BX + 2.3, 1.55, 0.2], add3(PF, [0, 1.3, 0]), add3(PF, [0, 1.35, 0]), [38, 32], [-2, 2]) },
  { id: 'only', a: 1441, b: 1500, set: 'stable', cam: move([BX + 1.0, 1.4, 2.6], [BX + 0.9, 1.45, 2.1], [BX + 1.0, 1.2, -1.2], [BX + 1.1, 1.25, -1.2], 42, [1, -1]) },
  { id: 'twist', a: 1501, b: 1555, set: 'hush', cam: move([BX + 0.8, 1.5, 2.0], [BX + 0.85, 1.4, 1.0], eye(HB), eye(HB), [44, 34], [0, -1]) },
  { id: 'eye', a: 1556, b: 1600, set: 'hush', cam: move([BX + 1.0, 1.38, 0.0], [BX + 0.95, 1.36, -0.5], eye(HB), eye(HB), [36, 30], [1, 0]), cinf: 11 },
  { id: 'pov', a: 1601, b: 1634, set: 'hush', cam: move([BX + 0.9, 1.4, -1.3], [BX + 1.05, 1.4, -1.25], add3(PF, [0, 1.3, 0]), add3(PF, [0, 1.3, 0]), [40, 34], [-1, 1]) },
  { id: 'hoof', a: 1635, b: 1690, set: 'hush', cam: move([BX + 0.6, 0.7, 1.2], [BX + 0.8, 0.8, 0.9], hoof(HB), add3(hoof(HB), [0, 0.5, 0]), 42, [2, -1]) },
  { id: 'tense', a: 1691, b: 1750, set: 'hush', cam: move([BX + 2.6, 1.5, 0.4], [BX + 2.25, 1.45, 0.0], add3(PF, [0, 1.3, 0]), add3(PF, [0, 1.3, 0]), [36, 30], [1, -1]) },
  { id: 'lean', a: 1751, b: 1800, set: 'hush', cam: move([BX + 1.2, 1.5, 0.8], [BX + 1.3, 1.45, 0.4], add3(PF, [0, 1.25, 0]), add3(PF, [-0.1, 1.2, 0]), 36, [-1, 2]) },
  { id: 'relax', a: 1801, b: 1840, set: 'hush', cam: move([BX + 2.2, 1.55, 0.6], [BX + 2.0, 1.5, 0.3], add3(PF, [0, 1.3, 0]), add3(PF, [0, 1.3, 0]), 34, [2, -1]) },
  { id: 'tiny', a: 1841, b: 1873, set: 'hush', cam: move([BX + 2.4, 1.45, 0.9], [BX + 2.3, 1.42, 0.6], add3(PF, [0, 1.3, 0]), add3(PF, [0, 1.3, 0]), [34, 30], [-1, 1]) },
  { id: 'stops', a: 1874, b: 1937, set: 'stable', cam: move([BX + 1.6, 0.6, 1.4], [BX + 1.4, 1.0, 2.0], hoof(HB), add3(HB, [0.6, 0.9, 0]), [38, 44], [1, -1]) },
  { id: 'nobody', a: 1938, b: 1980, set: 'stable', cam: move([BX + 0.2, 2.0, 5.2], [BX + 0.3, 1.9, 4.6], [BX + 0.2, 1.1, -1.0], [BX + 0.1, 1.1, -1.0], 50, [-1, 2]) },
  { id: 'notvon', a: 1981, b: 2016, set: 'stable', cam: move([BX - 0.6, 1.55, 0.7], [BX - 0.9, 1.5, 0.4], add3(VOB, [0, 1.35, 0]), add3(VOB, [0, 1.35, 0]), 34, [2, -1]) },
  { id: 'never', a: 2017, b: 2072, set: 'stable', cam: orbit(add3(VOB, [0.2, 1.2, -0.3]), 3.2, 3.0, 0.0, 0.6, 1.45, 1.5, 40, [-1, 1]) },
  { id: 'hot', a: 2073, b: 2120, set: 'stable', cam: move([BX + 2.6, 1.3, 3.2], [BX + 3.0, 1.35, 2.7], [BX + 3.6, 1.2, 0.0], [BX + 3.6, 1.6, -0.6], 42, [1, -1]) },
  { id: 'friend', a: 2121, b: 2176, set: 'stable', cam: move([BX + 3.4, 1.2, 1.9], [BX + 3.6, 1.15, 1.6], [BX + 4.3, 1.0, -0.3], [BX + 4.3, 1.0, -0.3], [36, 32], [-1, 1]) },
  { id: 'best', a: 2177, b: 2239, set: 'stable', cam: move([BX + 0.8, 1.4, 2.0], [BX + 0.6, 1.9, 2.8], add3(HB, [0.3, 1.0, 0]), [BX + 0.2, 2.2, -2.2], [40, 44], [2, -1]) },
  // CUT 2: today
  { id: 'today', a: 2240, b: 2289, set: 'lab', cut: true, cam: move([CX - 0.4, 2.4, 3.6], [CX - 0.8, 2.0, 2.8], [CX - 1.6, 1.3, -1.6], [CX - 1.6, 1.2, -1.6], [48, 44], [-1, 1]) },
  { id: 'ai', a: 2290, b: 2335, set: 'lab', cam: move([CX - 1.6, 1.4, -1.2], [CX - 1.7, 1.3, -1.6], [CX - 1.8, 1.0, -2.6], [CX - 1.8, 1.02, -2.62], [40, 34], [1, -1]) },
  { id: 'screen', a: 2336, b: 2380, set: 'lab', cam: move([CX + 0.2, 2.2, 3.8], [CX + 0.2, 2.0, 3.4], [CX + 0.2, 1.1, -1.2], [CX + 0.2, 1.1, -1.2], 62, [0, -1]) },
  { id: 'final', a: 2381, b: 2433, set: 'lab', cam: move([CX + 2.8, 1.5, 1.2], [CX + 2.6, 1.45, 0.6], add3(HC, [0.4, 1.2, 0]), add3(HC, [0.6, 1.3, 0]), [40, 34], [-1, 1]) },
];
const KICKS = [{ f: 445, a: 0.02 }, { f: 613 }, { f: 984 }, { f: 1363, a: 0.03 }, { f: 1874, a: 0.02 }];
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, KICKS);
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = {
  yard: { ...K.LIGHT.dayOut, az: 120 },
  stable: { ...K.LIGHT.workshop, az: 70 },
  hush: { ...K.LIGHT.workshop, az: 70, sunI: 0.75, sat: 0.9, vig: 0.5, fog: '#7a5a48' },
  lab: { ...K.LIGHT.parlour, az: 60, fog: '#e6eef4' },
};
export const lightFor = K.buildLightFor(SEG, LIGHTS);

// ---------- world state ----------
const tapAt = (f, list) => { for (const t of list) { const d = f - t; if (d >= 0 && d < 6) return Math.sin(d / 6 * Math.PI); } return 0; };
const tapsIn = (f, a, b, per = 9) => (f >= a && f < b ? tapAt(f, [a + Math.floor((f - a) / per) * per]) : 0);
const pop = (f, a, k = 10) => { const t = ramp(f, a, a + k); return f < a ? 0.001 : t < 1 ? 1.15 * Math.sin(t * Math.PI / 2) : 1 + 0.15 * Math.exp(-(f - a - k) * 0.25) * Math.cos((f - a - k) * 0.8); };
export const worldAt = (f) => {
  const S = shotAt(f), W = { obj: {} };
  const bi = f < 483 ? 0 : f < 530 ? 1 : f < 566 ? 2 : 3; for (let i = 0; i < 4; i++) W.obj['board' + i] = { vis: i === bi };
  W.obj.qmark = { s: f >= 893 && f < 923 ? pop(f, 895) : 0.001 }; W.obj.report = { s: pop(f, 964) };
  W.obj.bar1 = { sy: Math.max(0.001, 1.6 * smooth(ramp(f, 1225, 1300))) }; W.obj.bar2 = { sy: Math.max(0.001, 0.11 * smooth(ramp(f, 1345, 1365))) };
  W.obj.lbl1 = { s: pop(f, 1293) }; W.obj.lbl2 = { s: pop(f, 1363) };
  const warmOn = f >= 2093 && f < 2177 && Math.floor((f - 2093) / 21) % 2 === 0; W.obj.warm = { s: warmOn ? pop(f, 2093 + Math.floor((f - 2093) / 21) * 21, 6) : 0.001 };
  W.obj.cold = { s: f >= 2093 && f < 2177 && !warmOn ? pop(f, 2093 + Math.floor((f - 2093) / 21) * 21, 6) : 0.001 }; W.obj.best = { s: f >= 2177 ? pop(f, 2189) : 0.001 };
  W.obj.papers = { y: 0.04 * Math.sin(f * 0.1) };
  if (S.id === 'taps') W.rings = TAPS.flatMap((t) => K.ripple(f, t, add3(hoof(HA), [0, -0.1, 0]), 1, 30, 0.6)).slice(0, 10);
  if (S.id === 'tap' || S.id === 'tap2') W.rings = K.ripple(f, 100, add3(hoof(HA), [0, -0.1, 0]), 3, 10, 0.5);
  if (S.id === 'hoof') W.rings = K.ripple(f, 1636, add3(hoof(HB), [0, -0.1, 0]), 3, 10, 0.5);
  if (S.id === 'crazy') { W.puffs = K.burst(f, 615, [-0.5, 2.2, -4.0], 14, 1.6, 30, 0.12, 1.2); W.puffColor = '#f2c14e'; }
  if (S.id === 'notrick') W.rings = K.ripple(f, 990, [-3.4, 1.9, 0.05], 2, 8, 1.2);
  if (S.id === 'stops') W.rings = K.ripple(f, 1914, add3(HB, [0.6, 1.0, 0]), 2, 8, 1.0);
  return W;
};

// ---------- actors ----------
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], P = K.cardMaker(T, CAST, out), id = S.id;
  const horse = (opts, pos, extra = {}) => out.push({ key: 'hans' + JSON.stringify(opts), draw: (p) => { const g = p.g; g.save(); g.translate(300, 975); g.scale(0.72, 0.72); T.horse(g, {}, opts); g.restore(); },
    x: pos[0], y: pos[1], z: pos[2], s: 1.3, ...extra });
  const hb = blinkAt(f, 9);
  if (S.light === 'yard') {
    const tap = id === 'taps' ? tapAt(f, TAPS) : ['tap', 'tap2', 'adds', 'time', 'spells', 'intro'].includes(id) ? tapsIn(f, S.a + 4, S.b - 4) : 0;
    horse({ tap, blink: hb, look: id === 'crazy' ? 0.8 : 0.5, nod: id === 'crazy' ? 0.3 * Math.abs(Math.sin(f * 0.15)) : 0, expr: ['crazy', 'news'].includes(id) ? 'proud' : '' }, HA);
    const asking = ['owner', 'name', 'asks', 'three', 'taps', 'adds', 'time', 'spells', 'tap', 'tap2', 'intro', 'berlin'].includes(id);
    P('osten', { expr: id === 'name' ? 'smile' : id === 'crazy' ? 'beam' : asking ? cyc(f, 2, ['smile', 'think'], 25) : 'smugsmile', R: ['three', 'adds', 'time', 'spells'].includes(id) ? 'point' : 'hang', L: asking ? 'hip' : 'wave',
      look: -0.6, blink: blinkAt(f, 2), lean: id === 'taps' ? 0.06 : 0 }, VO);
    CROWD.forEach(([who, x, z], i) => { const crazy = id === 'crazy' || id === 'news';
      P(who, { expr: crazy ? cyc(f, i, ['laugh', 'beam'], 9) : ['taps', 'three'].includes(id) ? cyc(f, i, ['shock', 'think'], 16) : cyc(f, i, ['grin', 'think', 'smile'], 20), L: crazy ? 'up' : i % 3 === 0 ? 'chin' : 'hang', R: crazy ? (i % 2 ? 'up' : 'wave') : 'hang',
        blink: blinkAt(f, i + 3) && !crazy, look: look(f, i, 0.4) }, [x, crazy ? bob(f, i, 0.08) : 0, z]); });
    if (f >= 734) EXP.forEach(([who, x, z], i) => {
      let pos = f < 791 ? expWalk(f, i) : [x, 0, z], m = { expr: 'stern', L: 'hang', R: 'holdUp', propR: 'clipboard' };
      if (id === 'signals' && i === 0) pos = [-0.7, 0, -0.5], m = { expr: 'think', R: 'holdUp', propR: 'magnifier', L: 'hang', look: 0.6 };
      if (id === 'hidden' && i === 1) pos = [2.4, 0, -2.9], m = { expr: 'think', R: 'holdUp', propR: 'magnifier', L: 'chin', look: -0.5 };
      if (id === 'nothing') m = { expr: cyc(f, i, ['bored', 'think'], 12), L: 'up', R: 'up' };
      if (id === 'sept' || id === 'notrick') m = { expr: i === 1 ? 'stern' : 'neutral', R: 'holdUp', propR: 'clipboard', L: i === 0 ? 'point' : 'hang' };
      P(who, { blink: blinkAt(f, i + 6), look: look(f, i + 6, 0.4), walk: f < 790 ? walkPh(f, 0.1, i) : undefined, ...m }, pos);
    });
    else EXP.forEach(([who, x, z], i) => P(who, { expr: id === 'trick' || id === 'experts' ? cyc(f, i, ['think', 'nervous'], 14) : 'think', L: i === 1 ? 'chin' : 'hang', R: i === 0 ? 'holdUp' : 'hang', propR: i === 0 ? 'clipboard' : undefined, blink: blinkAt(f, i + 6) }, [x, 0, z]));
  } else if (S.light === 'stable' || S.light === 'hush') {
    const hush = S.light === 'hush', tap = ['hoof', 'tense', 'lean'].includes(id) || id === 'pasks' ? tapsIn(f, S.a + 2, S.b - 2, 10) : id === 'stops' ? tapsIn(f, 1874, 1910, 10) : 0;
    horse({ tap, blink: hb && id !== 'eye', look: ['twist', 'eye', 'pov', 'hoof', 'tense', 'lean', 'relax', 'tiny'].includes(id) ? 0.9 : 0.5, rosette: id === 'best', expr: id === 'best' ? 'proud' : '' }, HB);
    const pexpr = { pfungst: 'smile', pname: 'smile', pasks: 'think', unknown: 'sly', knows: 'think', n89: 'beam', n6: 'shock', wait: 'shock', only: 'think', tense: 'nervous', lean: 'nervous', relax: 'smile', tiny: 'smile', stops: 'smile', best: 'laugh' }[id] || 'neutral';
    const leanAmt = id === 'lean' ? 0.12 * smooth(ramp(f, 1751, 1770)) : id === 'tense' ? 0.04 : 0;
    if (id !== 'notvon' && id !== 'never' && id !== 'hot' && id !== 'friend')
      P('pfungst', { expr: pexpr, R: ['pasks', 'unknown'].includes(id) ? 'holdUp' : id === 'n89' ? 'point' : id === 'wait' ? 'mouth' : 'hang', propR: ['pasks', 'unknown'].includes(id) ? 'envelope' : undefined, L: ['n89', 'n6', 'knows'].includes(id) ? 'hip' : id === 'wait' ? 'up' : 'hang',
        look: hush ? -0.7 : -0.4, blink: blinkAt(f, 3) && !['tense', 'lean'].includes(id), lean: leanAmt, headTilt: id === 'relax' ? -4 : 0 }, PF);
    if (['nobody', 'notvon', 'never', 'best'].includes(id)) P('osten', { expr: id === 'never' ? 'beam' : 'smile', R: 'point', L: 'hip', look: 0.6, blink: blinkAt(f, 2) }, VOB);
    if (['hot', 'friend', 'best', 'nobody'].includes(id)) {
      P('kidA', { expr: id === 'friend' ? 'think' : 'grin', L: 'point', R: 'hang', walk: walkPh(f, 0.08), look: 0.6, blink: blinkAt(f, 12) }, [BX + 3.0 + 0.3 * Math.sin(f * 0.05), 0, 0.3]);
      const w = Math.floor((f - 2093) / 21) % 2 === 0; P('kidB', { expr: f < 2093 ? 'smile' : w ? 'beam' : 'stern', L: w ? 'up' : 'hang', R: w ? 'wave' : 'cross', look: -0.5, blink: blinkAt(f, 13) }, [BX + 4.3, 0, -0.5]);
    }
  } else {
    horse({ tap: tapsIn(f, 2390, 2425, 11), blink: hb, look: -0.2 }, HC);
    P('sci', { expr: id === 'ai' ? 'think' : 'smile', R: 'holdUp', propR: 'clipboard', L: 'hang', look: 0.4, blink: blinkAt(f, 2) }, SC);
    P('tech', { expr: cyc(f, 4, ['grin', 'think'], 20), R: 'holdUp', propR: 'phone', L: 'hang', look: 0.3, blink: blinkAt(f, 4) }, [CX - 2.9, 0, -1.6]);
  }
  return out;
};
export const fxAt = () => [];
