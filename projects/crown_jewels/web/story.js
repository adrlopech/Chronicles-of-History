// Thomas Blood steals the Crown Jewels (1671). Timed to Raw/voice_tight.wav (66.9 s). Cuts: 228 (Jewel House), 1605 (Whitehall).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2008;
const CAST = {
  blood: { outfit: 'cassock', hat: 'tophat', hatCol: '#1c1a20', hair: '#5a3a24', moustache: '#5a3a24', shoes: '#141218' },
  wife: { outfit: 'dress', top: '#3a2e4a', hat: 'bonnet', hatCol: '#2a2230', hair: '#3a2418' },
  edwards: { outfit: 'suit', top: '#4a4a52', tie: '#f7f4ee', hairStyle: 'bald', hair: '#e8e4dc', moustache: '#e8e4dc', glasses: 'round' },
  mrsed: { outfit: 'dress', top: '#6a5a7a', hat: 'bonnet', hatCol: '#f3ead6', hair: '#e8e4dc' },
  nephew: { outfit: 'suit', top: '#5a3a24', tie: '#c08a52', hair: '#8a5a32' },
  hunt: { outfit: 'suit', top: '#3f4a3a', tie: '#c08a52', hair: '#2b211c', goatee: '#2b211c', hat: 'bowler', hatCol: '#2a2a30' },
  perrot: { outfit: 'suit', top: '#6a4a2a', tie: '#3a2418', hair: '#b85a2a', moustache: '#b85a2a' },
  g1: { outfit: 'redcoat', hat: 'bicorne', hair: '#3a2418' }, g2: { outfit: 'redcoat', hat: 'bicorne', moustache: '#6b4226', hair: '#6b4226' },
  king: { outfit: 'robe', hat: 'crown', hair: '#1c1a20', hairStyle: 'long', moustache: '#1c1a20' },
  lord: { outfit: 'kaftan', top: '#2f4a7a', hair: '#d8c8a8', hairStyle: 'long' }, lady: { outfit: 'dress', top: '#3f6f4a', hairStyle: 'bun', hair: '#d8b060' },
};
const CA = K.place('castle', 0, 0), PR = K.place('prison', 60, 0), TH = K.place('throne', 120, 0);
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz), path = (a, b, f0, f1) => ({ from: a, to: b, f0, f1 });
const CELL2 = [59.4, 0, -2.2];
const B = [
  { f: 0, id: 'hook', set: 'tower', pl: CA, cams: [['wide', 'gate']], focus: 'blood', cast: { blood: { at: path(at(CA, 'field', -1), 'bridge', 0, 110), expr: ['sly', 'smile'], R: 'hang', L: 'hang' }, g1: { at: at(CA, 'bankL', -1), expr: ['bored'], still: true } } },
  { f: 120, id: 'out', set: 'tower', pl: CA, cams: [['gate', 'bridge']], focus: 'blood', cast: { blood: { at: path('gate', at(CA, 'bank', 0.3), 120, 225), expr: ['smugsmile', 'sly'], R: 'cross', L: 'cross' }, g2: { at: at(CA, 'bankL', -1.5), expr: ['bored'], still: true } } },
  { f: 228, id: 'flatten', set: 'jewel', pl: PR, cut: true, cams: [['cell', 'cell']], focus: 'blood', cast: { blood: { at: CELL2, expr: ['angry', 'smirk'], R: 'up', propR: 'mallet', check: false } } },
  { f: 280, id: 'keeper', set: 'jewel', pl: PR, cams: [['corridor', 'guard']], focus: 'edwards', cast: { edwards: { at: 'guard', expr: ['smile', 'sleepy'], L: 'chin' }, blood: { at: path('door', 'corridor', 290, 390), expr: ['smile', 'sly'] } } },
  { f: 469, id: 'ache', set: 'jewel', pl: PR, cams: [['wide', 'corridor']], focus: 'wife', cast: { wife: { at: at(PR, 'corridor', -1), expr: ['nervous', 'shock'], R: 'hold', L: 'hold' }, blood: { at: at(PR, 'corridor', -2), expr: ['think'] }, edwards: { at: path('guard', at(PR, 'corridor', 0.4), 579, 640), expr: ['shock', 'nervous'], R: 'point' } } },
  { f: 603, id: 'gloves', set: 'jewel', pl: PR, cams: [['wide', 'guard']], focus: 'blood', cast: { blood: { at: at(PR, 'corridor', 1.6, 1.4), expr: ['beam', 'smile'], R: 'holdUp', propR: 'envelope' }, mrsed: { at: at(PR, 'guard', -0.6, -0.4), expr: ['beam', 'laugh'], R: 'up' }, edwards: { at: 'guard', expr: ['grin'] } } },
  { f: 706, id: 'friends', set: 'jewel', pl: PR, keep: true, cams: [['wide', 'guard']], focus: 'edwards', cast: { blood: { at: at(PR, 'corridor', 1.8, 1.6), expr: ['laugh', 'grin'], R: 'wave' }, edwards: { at: 'guard', expr: ['laugh', 'beam'], R: 'point' } } },
  { f: 742, id: 'nephew', set: 'jewel', pl: PR, cams: [['wide', 'corridor']], focus: 'nephew', cast: { blood: { at: at(PR, 'corridor', -0.4), expr: ['smile', 'sly'], R: 'point' }, nephew: { at: path('door', at(PR, 'corridor', -1.4), 742, 820), expr: ['smile'] }, hunt: { at: path('door', at(PR, 'corridor', -2.4, 0.6), 750, 830), expr: ['sly'] }, perrot: { at: path('door', at(PR, 'corridor', -3.2, 0.2), 760, 838), expr: ['smirk'] }, edwards: { at: at(PR, 'corridor', 0.8, -0.2), expr: ['smile'], R: 'point' } } },
  { f: 868, id: 'mallet', set: 'jewel', pl: PR, cams: [['cell', 'cell']], focus: 'blood', cast: { blood: { at: CELL2, expr: ['angry'], R: 'up', propR: 'mallet', check: false }, edwards: { at: [61.4, 0, -2.0], expr: ['shock', 'nervous'], R: 'up', L: 'up', check: false } } },
  { f: 955, id: 'squash', set: 'jewel', pl: PR, keep: true, cams: [[[[60.6, 1.5, -0.4], [60.0, 0.95, -3.0]], [[60.3, 1.35, -0.8], [60.0, 0.9, -3.0]]]], cast: { blood: { at: CELL2, expr: ['smirk', 'angry'], R: 'hold', propR: 'mallet', check: false } } },
  { f: 1058, id: 'sceptre', set: 'jewel', pl: PR, cams: [['cell', 'cell']], focus: 'hunt', cast: { hunt: { at: [59.3, 0, -2.3], expr: ['smirk', 'sly'], R: 'hold', check: false }, perrot: { at: [61.1, 0, -2.3], expr: ['nervous'], check: false } } },
  { f: 1126, id: 'orb', set: 'jewel', pl: PR, keep: true, cams: [[[[61.6, 1.4, -0.3], [61.1, 1.0, -2.3]], [[61.3, 1.3, -0.6], [61.1, 0.8, -2.3]]]], cast: { perrot: { at: [61.1, 0, -2.3], expr: ['nervous', 'smirk', 'shock'], R: 'hold', L: 'hold', check: false } } },
  { f: 1213, id: 'alarm', set: 'jewel', pl: PR, cams: [['corridor', 'wide']], focus: 'edwards', cast: { edwards: { at: at(PR, 'corridor', 0.6), expr: ['angry', 'shock'], R: 'up', L: 'up' } } },
  { f: 1264, id: 'chase', set: 'tower', pl: CA, cams: [['tower', 'bridge'], ['gate', 'wide']], focus: 'blood', cast: { blood: { at: path('gate', at(CA, 'bridge', 0, 1.8), 1264, 1400), expr: ['shock', 'nervous'], R: 'hang' }, hunt: { at: path(at(CA, 'gate', -1.8, 1.4), at(CA, 'bankL', -1.6), 1264, 1410), expr: ['nervous'] }, g1: { at: path(at(CA, 'gate', -1.0, 0.6), at(CA, 'bridge', -1.2, 1.0), 1290, 1410), expr: ['angry'], R: 'point' }, g2: { at: path(at(CA, 'gate', 1.4, 0.4), at(CA, 'bank', 2.8, 1.0), 1300, 1414), expr: ['angry'] } } },
  { f: 1416, id: 'gallant', set: 'tower', pl: CA, cams: [['bridge', 'bridge']], focus: 'blood', cast: { blood: { at: at(CA, 'bank', 0.2, -0.4), expr: ['smugsmile', 'grin'], R: 'up' }, g1: { at: at(CA, 'bank', -0.8, -0.7), expr: ['stern'], R: 'point' }, g2: { at: at(CA, 'bank', 1.1, -0.9), expr: ['stern'] } } },
  { f: 1518, id: 'wait', set: 'tower', pl: CA, keep: true, cams: [['gate', 'gate']], focus: 'g1', cast: { g1: { at: at(CA, 'bank', -0.8, -0.7), expr: ['think'], R: 'chin' } } },
  { f: 1605, id: 'king', set: 'whitehall', pl: TH, cut: true, cams: [[[[121.2, 2.8, 2.5], [120, 2.2, -7]], [[120.6, 2.4, -0.5], [120, 2.2, -7]]]], focus: 'king', cast: { king: { at: 'throne', expr: ['think', 'smirk'], R: 'chin' }, blood: { at: 'carpet1', expr: ['nervous', 'smile'] }, lord: { at: 'courtL1', expr: ['shock'] }, lady: { at: 'courtR1', expr: ['think'] }, g1: { at: 'guardL', still: true, expr: 'stern' }, g2: { at: 'guardR', still: true, expr: 'stern' } } },
  { f: 1676, id: 'pardon', set: 'whitehall', pl: TH, keep: true, cams: [[[[120.9, 2.2, -1.5], [120, 2.4, -8]], [[120.4, 2.6, -3.0], [120, 2.6, -8]]]], focus: 'king', cast: { king: { at: 'throne', expr: ['laugh', 'smugsmile'], R: 'holdUp', propR: 'deed' }, blood: { at: 'carpet1', expr: ['beam', 'laugh'], R: 'up' } } },
  { f: 1713, id: 'land', set: 'tower', pl: CA, cams: [[[[3, 1.6, 11], [0, 1.4, 5.5]], [[1.5, 1.5, 9], [0, 1.5, 5.5]]]], focus: 'blood', cast: { blood: { at: at(CA, 'field', 0, 3), expr: ['beam', 'laugh', 'smugsmile'], R: 'holdUp', propR: 'deed', L: 'up' } } },
  { f: 1840, id: 'promised', set: 'jewel', pl: PR, cams: [['guard', 'guard']], focus: 'edwards', cast: { edwards: { at: 'guard', expr: ['bored', 'nervous'], R: 'holdUp', propR: 'coin' }, mrsed: { at: at(PR, 'guard', -0.7, -0.5), expr: ['nervous'] } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const CHECK_OK = SHOTS.map((s) => s.id).filter((id) => /^(flatten|mallet|squash|sceptre|orb)/.test(id));   // the jewels are filmed through the bars on purpose
export const camAt = K.buildCamera(SEG, [{ f: 868 }, { f: 955, a: 0.03 }, { f: 1213 }, { f: 1676, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { tower: { ...K.LIGHT[CA.light] }, jewel: { ...K.LIGHT[PR.light] }, whitehall: { ...K.LIGHT[TH.light] } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, sm = (a, b) => K.smooth(K.ramp(f, a, b));
  W.obj.crown = { ry: f * 0.015, sy: 1 - 0.6 * sm(955, 975), sx: 1 + 0.25 * sm(955, 975), sz: 1 + 0.25 * sm(955, 975), vis: f < 1210 };
  W.obj.sceptreA = { x: 59.45 - 0.15 * sm(1080, 1100), rz: 0.3 * sm(1080, 1100) }; W.obj.sceptreB = { x: 59.85 + 0.15 * sm(1080, 1100), rz: -0.3 * sm(1080, 1100) };
  W.obj.orb = { y: 0.95 - 0.5 * sm(1150, 1185), x: 60.55 + 0.5 * sm(1130, 1160), z: -3.0 + 0.7 * sm(1130, 1160), vis: f < 1190 };
  W.obj.crown2 = { vis: f >= 1380 && f < 1605, y: f < 1395 ? 1.2 - 1.18 * sm(1380, 1395) : 0.02, ry: f * 0.02 };
  if ((f >= 228 && f < 280) || (f >= 868 && f < 1213)) { const f0 = f - (f % 22); W.rings = [...K.ripple(f, f0, [60.0, 1.0, -3.0], 2, 8, 0.45), ...K.ripple(f, f0 + 11, [60.55, 1.0, -3.0], 1, 8, 0.3)]; W.ringColor = '#f2c14e';   // the jewels glint while they are handled
    W.puffs = K.burst(f, f0, [60.2, 1.05, -2.9], 6, 0.35, 22, 0.025, 0.35); W.puffColor = '#fff2b0'; }
  if (f >= 1213 && f < 1264) { W.rings = K.ripple(f, 1213, [60.6, 1.9, 0.4], 3, 8, 1.0).map((r) => ({ ...r, tx: 60.6, ty: 1.9, tz: 6 })); W.ringColor = '#d63a32'; }
  if (f >= 1713 && f < 1800) { W.puffs = K.burst(f, 1730, [0, 1.6, 3], 10, 0.7, 30, 0.07, 0.9); W.puffColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));   // effects were written against the beat plan: follow the real sentence starts
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
