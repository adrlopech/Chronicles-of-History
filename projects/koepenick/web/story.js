// The Captain of Köpenick (1906). Timed to Raw/voice_tight.wav (69.1 s, 30 fps). Cuts: 195 (prison), 1902 (wax museum).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2073;
const CAST = {
  voigt: { outfit: 'apron', top: '#6a5a4a', hat: 'flatcap', hatCol: '#4a3a2e', moustache: '#c8c0b4', hair: '#c8c0b4', shoes: '#2a221e' },
  captain: { outfit: 'uniform', hat: 'gendarme', moustache: '#c8c0b4', hair: '#c8c0b4', shoes: '#141218' },
  civvy: { outfit: 'suit', top: '#4a4a52', tie: '#2a2a30', hat: 'bowler', hatCol: '#2a2a30', moustache: '#c8c0b4', hair: '#c8c0b4' },
  sgt: { outfit: 'uniform', hat: 'pickel', moustache: '#3a2418', hair: '#3a2418' },
  s1: { outfit: 'uniform', hat: 'pickel', hair: '#8a5a32' }, s2: { outfit: 'uniform', hat: 'pickel', moustache: '#6b4226', hair: '#6b4226' },
  s3: { outfit: 'uniform', hat: 'pickel', hair: '#d8b060' }, s4: { outfit: 'uniform', hat: 'pickel', moustache: '#2b211c', hair: '#2b211c' },
  mayor: { outfit: 'suit', top: '#2b2f3d', tie: '#f7f4ee', glasses: 'round', moustache: '#6a6a72', goatee: '#6a6a72', hairStyle: 'bald', hair: '#9a948a' },
  treasurer: { outfit: 'suit', top: '#6a5a4a', tie: '#2a2a30', glasses: 'round', hair: '#3a2418' },
  warden: { outfit: 'trench', top: '#5a5a52', hat: 'flatcap', hatCol: '#3a3a40', moustache: '#2b211c', hair: '#2b211c' },
  cellmate: { outfit: 'tee', top: '#8a8478', hat: 'flatcap', hatCol: '#5a5a5a', hair: '#2b211c', goatee: '#2b211c' },
  kaiser: { outfit: 'robe', top: '#26304d', hat: 'pickel', moustache: '#3a2418', hair: '#3a2418' },
  clerk: { outfit: 'suit', top: '#5a4a3a', tie: '#b5243a', hair: '#6b4226' },
  lady: { outfit: 'dress', top: '#7a4fa0', hairStyle: 'bun', hat: 'bonnet', hatCol: '#e9dcc0', hair: '#8a5a32' },
  gent: { outfit: 'suit', top: '#3f6f4a', tie: '#f2c14e', hat: 'bowler', moustache: '#6b4226', hair: '#6b4226' },
  kid: { kid: true, outfit: 'tee', top: '#e0583a', hairStyle: 'pigtails', hair: '#6b4226' },
};
const ST = K.place('street', 0, 0, { seed: 3 }), PR = K.place('prison', 60, 0), CP = K.place('camp', 120, 0), SN = K.place('station', 180, 0), CT = K.place('court', 240, 0), TH = K.place('throne', 300, 0);
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz);
const C3 = (pl, p, l) => [pl.at(p), pl.at(l)];
const soldiers = (pl, base, dx = 0.75, o = {}, n = 5) => Object.fromEntries(['sgt', 's1', 's2', 's3', 's4'].slice(0, n).map((w, i) => [w, { at: typeof base === 'function' ? (f) => K.add3(base(f), [i * dx * 1.6, 0, (i % 2) * 1.0]) : K.add3(base, [i * dx * 1.6, 0, (i % 2) * 1.0]), expr: ['stern', 'neutral'], ...o }]));
const B = [
  { f: 0, id: 'hook', set: 'street', pl: ST, cams: [['pavement', 'close']], focus: 'voigt', cast: { voigt: { at: { from: 'pavementL', to: 'pavementC', f0: 0, f1: 90 }, expr: ['smile', 'think'], R: 'holdUp', propR: 'cash' }, lady: { at: at(ST, 'pavementR', -1.5), expr: ['smile', 'think'] }, gent: { at: at(ST, 'doorway', 3), expr: ['think', 'smirk'] } } },
  { f: 107, id: 'town', set: 'street', pl: ST, cams: [['high', 'pavement']], cast: { captain: { at: { from: at(ST, 'road', -5), to: at(ST, 'road', 1), f0: 107, f1: 194 }, expr: ['smugsmile', 'stern'], R: 'point' }, ...soldiers(ST, (f) => K.lerp3(at(ST, 'road', -7.5, 0.6), at(ST, 'road', -1.5, 0.6), K.smooth(K.ramp(f, 107, 194))), -0.7, { R: 'hang', L: 'hang' }), gent: { at: at(ST, 'pavementC', 2), expr: ['shock'] } } },
  { f: 195, id: 'prison', set: 'prison', pl: PR, cut: true, cams: [['wide', 'cell']], focus: 'voigt', cast: { voigt: { at: { from: 'cell1', to: 'corridor', f0: 210, f1: 300 }, expr: ['bored', 'think'], L: 'hang', check: false }, warden: { at: 'guard', expr: ['stern', 'bored'], R: 'point' } } },
  { f: 368, id: 'nojob', set: 'street', pl: ST, cams: [['pavement', 'close']], focus: 'voigt', shotLen: 26, cast: { voigt: { at: at(ST, 'doorway', -2), expr: ['nervous', 'bored'], R: 'chin' }, gent: { at: at(ST, 'doorway', -0.8), expr: ['stern'], R: 'point', flip: true } } },
  { f: 442, id: 'shop', set: 'street', pl: ST, cams: [['low', 'close']], focus: 'voigt', cast: { voigt: { at: { from: at(ST, 'pavementL', 1), to: at(ST, 'doorway', 1.5), f0: 442, f1: 520 }, expr: ['sly', 'smirk'], R: 'holdUp', propR: 'coin' }, clerk: { at: at(ST, 'doorway', 2.6), expr: ['smile', 'grin'], R: 'holdUp', propR: 'bill' } } },
  { f: 568, id: 'mirror', set: 'street', pl: ST, cams: [[[at(ST, 'doorway', 2.2, 2.4).map((v, i) => v + [0, 1.4, 0][i]), at(ST, 'doorway', 1.4, 0).map((v, i) => v + [0, 1.4, 0][i])], [at(ST, 'doorway', 1.8, 2.0).map((v, i) => v + [0, 1.45, 0][i]), at(ST, 'doorway', 1.4, 0).map((v, i) => v + [0, 1.5, 0][i])]]], cinf: 6, focus: 'captain', cast: { captain: { at: at(ST, 'doorway', 1.4, 0.3), expr: ['smugsmile', 'beam'], R: 'hip', L: 'hip' } } },
  { f: 666, id: 'grenadiers', set: 'street', pl: ST, cams: [['wide', 'low']], focus: 'captain', cast: { captain: { at: { from: at(ST, 'centre', -3), to: at(ST, 'centre', -0.5), f0: 666, f1: 760 }, expr: ['stern', 'smugsmile'], R: 'hang' }, ...soldiers(ST, at(ST, 'centre', 0.8, -0.6), 0.75, { R: 'hang', L: 'hang' }) } },
  { f: 786, id: 'order', set: 'street', pl: ST, keep: true, cams: [['close', 'close']], focus: 'sgt', cast: { captain: { at: at(ST, 'centre', -0.5), expr: ['angry', 'stern'], R: 'point' }, ...soldiers(ST, at(ST, 'centre', 0.8, -0.6), 0.75, { R: 'up', expr: ['shock', 'stern'] }) } },
  { f: 860, id: 'range', set: 'camp', pl: CP, cams: [['wide', 'cannon']], focus: 'captain', cast: { captain: { at: 'centre', expr: ['smugsmile', 'stern'], R: 'point' }, ...soldiers(CP, at(CP, 'centre', 1.4, -1.8), 0.8, { R: 'hang', L: 'hang' }, 3), sgt: { at: { from: 'gate', to: at(CP, 'centre', 1.4), f0: 860, f1: 940 }, expr: ['grin'] } } },
  { f: 943, id: 'wait', set: 'camp', pl: CP, keep: true, cams: [['fire', 'fire']], focus: 's2', cast: { s2: { at: at(CP, 'fire', -0.6), expr: ['think', 'nervous'], R: 'chin' } } },
  { f: 1017, id: 'train', set: 'station', pl: SN, cams: [['platform', 'loco']], focus: 'captain', cast: { captain: { at: { from: 'platformL', to: 'platformC', f0: 1017, f1: 1100 }, expr: ['smugsmile'], R: 'point' }, ...soldiers(SN, (f) => K.lerp3(at(SN, 'platformL', -3.5, 0.6), at(SN, 'platformL', 0, 0.6), K.smooth(K.ramp(f, 1017, 1100))), -0.75, { R: 'hang', L: 'hang' }, 3) } },
  { f: 1134, id: 'warrant', set: 'court', pl: CT, cams: [['wide', 'high']], focus: 'mayor', cast: { mayor: { at: 'judge', expr: ['angry', 'shock'], R: 'point' }, captain: { at: 'defendant', expr: ['stern'], R: 'hang' }, ...soldiers(CT, at(CT, 'aisle', -1.8), 0.9, { R: 'hang', L: 'hang' }, 3) } },
  { f: 1198, id: 'points', set: 'court', pl: CT, keep: true, cams: [['table', 'table']], focus: 'captain', cast: { captain: { at: 'defendant', expr: ['smugsmile', 'sly'], R: 'point', flip: true }, mayor: { at: 'judge', expr: ['shock', 'nervous'], R: 'up', L: 'up' } } },
  { f: 1246, id: 'treasury', set: 'court', pl: CT, keep: true, cams: [['table', 'high']], focus: 'treasurer', cast: { treasurer: { at: 'counsel', expr: ['nervous', 'shock'], R: 'holdUp', propR: 'cash' }, mayor: { at: at(CT, 'defendant', -1.4, 0.6), expr: ['angry'] } } },
  { f: 1403, id: 'receipt', set: 'court', pl: CT, keep: true, cams: [['table', 'table']], focus: 'captain', cast: { captain: { at: at(CT, 'counsel', -1.7, 0.7), expr: ['sly', 'smugsmile'], R: 'holdUp', propR: 'deed' }, treasurer: { at: at(CT, 'counsel', 1.4, 0.7), expr: ['think', 'shock'] } } },
  { f: 1532, id: 'still', set: 'court', pl: CT, cams: [['wide', 'wide']], focus: 'sgt', cast: { ...soldiers(CT, at(CT, 'aisle', -1.8), 0.9, { still: true, expr: ['stern', 'bored'] }, 3), captain: { at: { from: 'defendant', to: 'door', f0: 1540, f1: 1630 }, expr: ['smirk'], R: 'wave' } } },
  { f: 1632, id: 'leave', set: 'station', pl: SN, cams: [['low', 'platform']], focus: 'civvy', cast: { civvy: { at: { from: 'platformC', to: 'edge', f0: 1632, f1: 1676 }, expr: ['smirk', 'smugsmile'], R: 'holdUp', propR: 'briefcase' }, lady: { at: 'bench', expr: ['bored'] } } },
  { f: 1677, id: 'snitch', set: 'prison', pl: PR, cams: [['corridor', 'guard']], focus: 'cellmate', cast: { cellmate: { at: 'corridor', expr: ['sly', 'smugsmile'], R: 'point' }, warden: { at: 'guard', expr: ['think', 'stern'], R: 'holdUp', propR: 'cash' } } },
  { f: 1789, id: 'four', set: 'prison', pl: PR, cams: [['cell', 'wide']], focus: 'voigt', cast: { voigt: { at: 'cell1', expr: ['bored', 'sleepy'], check: false }, warden: { at: 'corridor', expr: ['stern'], R: 'point' } } },
  { f: 1829, id: 'kaiser', set: 'throne', pl: TH, cams: [[[[301.2, 2.8, 2.5], [300, 2.2, -7]], [[300.6, 2.4, -0.5], [300, 2.2, -7]]]], focus: 'kaiser', cast: { kaiser: { at: 'throne', expr: ['laugh', 'smugsmile'], R: 'holdUp', propR: 'deed' }, s1: { at: 'guardL', expr: ['stern'], still: true }, s3: { at: 'guardR', expr: ['stern'], still: true } } },
  { f: 1902, id: 'wax', set: 'wax', pl: TH, cut: true, cams: [[[[300 + 2.6, 1.7, 5.6], [300, 1.6, 1.2]], [[300 + 1.2, 1.6, 3.6], [300, 1.7, 1.0]]]], focus: 'captain', cast: { captain: { at: [300, 0.5, 1.0], expr: 'neutral', still: true, R: 'hip', L: 'hip' }, lady: { at: [298.6, 0, 3.0], expr: ['shock', 'beam'], R: 'point' }, kid: { at: [301.3, 0, 2.9], expr: ['laugh', 'beam'], R: 'up' }, gent: { at: [302.4, 0, 3.6], expr: ['think', 'smirk'], R: 'chin' } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, [{ f: 786 }, { f: 1198, a: 0.025 }, { f: 1309, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { street: { ...K.LIGHT[ST.light] }, prison: { ...K.LIGHT[PR.light] }, camp: { ...K.LIGHT[CP.light], hfog: 0.06, atmoAmt: 0.2 }, station: { ...K.LIGHT[SN.light] },
  court: { ...K.LIGHT[CT.light] }, throne: { ...K.LIGHT[TH.light] }, wax: { ...K.LIGHT[TH.light], vig: 0.3 } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, pop = (a) => (f < a ? 0.001 : Math.min(1.15, 1 + 0.15 * Math.sin(Math.min(1, (f - a) / 8) * Math.PI)));
  W.obj.cashbox = { s: f < 1246 ? 1 : 1, ry: f >= 1290 && f < 1400 ? 0.3 * Math.sin((f - 1290) * 0.2) : 0 };
  if (f >= 1309 && f < 1420) { W.puffs = [...K.burst(f, 1309, [241.2, 1.2, 0.6], 8, 0.5, 26, 0.06, 0.6), ...K.burst(f, 1372, [241.2, 1.2, 0.6], 6, 0.4, 24, 0.04, 0.5)]; W.puffColor = '#f2c14e'; }
  if (f >= 832 && f < 880) W.rings = K.ripple(f, 832, [2.8, 1.6, 0.9], 2, 8, 1.0).map((r) => ({ ...r, tx: 2.8, ty: 1.6, tz: 6 }));
  return W; };
export const worldAt = (f) => world0(D.warp(f));   // effects were written against the beat plan: follow the real sentence starts
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f);
  for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
