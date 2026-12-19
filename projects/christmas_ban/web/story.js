// England bans Christmas (1647). Timed to Raw/voice_tight.wav (75.1 s).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2253;
const puritan = (hair, extra = {}) => ({ outfit: 'cassock', hat: 'tophat', hatCol: '#1c1a20', hair, ...extra });
const CAST = {
  speaker: puritan('#9a948a', { moustache: '#9a948a', goatee: '#9a948a' }), preacher: puritan('#3a2418', { glasses: 'round' }), guard: { outfit: 'redcoat', hat: 'bicorne', hair: '#3a2418' },
  baker: { outfit: 'apron', top: '#f3ead6', hat: 'beanie', hatCol: '#f3ead6', hair: '#b85a2a', moustache: '#b85a2a' },
  w1: { outfit: 'dress', top: '#2f6f3a', hat: 'bonnet', hatCol: '#e9dcc0', hair: '#8a5a32' }, m1: { outfit: 'vest', top: '#7a4fa0', hair: '#2b211c' }, m2: { outfit: 'suit', top: '#5a3a24', tie: '#c8242c', hat: 'flatcap', hair: '#d8b060' },
  kid: { kid: true, outfit: 'tee', top: '#c8242c', hat: 'beanie', hatCol: '#2f6f3a', hair: '#d8b060' },
  magistrate: puritan('#e8e4dc', { moustache: '#e8e4dc' }), colonist: { outfit: 'overalls', top: '#8a7a5a', hat: 'straw', hatCol: '#c9a86a', hair: '#6b4226' },
  king: { outfit: 'robe', hat: 'crown', hair: '#1c1a20', hairStyle: 'long', moustache: '#1c1a20' }, lady: { outfit: 'dress', top: '#c8242c', hairStyle: 'bun', hair: '#d8b060' },
};
CAST.m1.outfit = 'suit'; CAST.m1.tie = '#f2c14e';
const PA = K.place('court', 0, 0), MK = K.place('market', 60, 0, { seed: 51 }), CA = K.place('street', 120, 0, { seed: 52 }), WL = K.place('castle', 180, 0), SH = K.place('ship', 240, 0), BO = K.place('street', 300, 0, { seed: 53, night: true }), TH = K.place('throne', 360, 0);
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz);
const crowd = (pl, s, o = {}) => ({ w1: { at: at(pl, s, -1.4, 0.2), expr: ['beam', 'laugh'], R: 'up', ...o }, m1: { at: at(pl, s, 0, 0.6), expr: ['laugh', 'grin'], R: 'up', L: 'wave', ...o }, m2: { at: at(pl, s, 1.9, 0.0), expr: ['grin', 'angry'], R: 'point', ...o }, kid: { at: at(pl, s, 2.6, 0.9), expr: ['laugh'], R: 'up', ...o } });
const B = [
  { f: 0, id: 'ban', set: 'parl', pl: PA, cams: [['wide', 'judge']], focus: 'speaker', cast: { speaker: { at: 'judge', expr: ['stern', 'smugsmile'], R: 'holdUp', propR: 'deed' }, preacher: { at: 'counsel', expr: ['stern'] }, magistrate: { at: 'defendant', expr: ['bored'] } } },
  { f: 108, id: 'nofeast', set: 'market', pl: MK, cams: [['wide', 'stall']], focus: 'guard', cast: { guard: { at: 'centre', expr: ['stern'], R: 'point' }, baker: { at: 'stallL', expr: ['nervous'], R: 'holdUp', propR: 'coffee' } } },
  { f: 243, id: 'popish', set: 'parl', pl: PA, cams: [['table', 'table']], focus: 'preacher', cast: { preacher: { at: 'counsel', expr: ['angry'], R: 'holdUp', propR: 'book', L: 'point' } } },
  { f: 494, id: 'working', set: 'canterbury', pl: CA, cams: [['pavement', 'close']], focus: 'baker', cast: { baker: { at: at(CA, 'doorway', 0.6, 0.5), expr: ['bored', 'nervous'], R: 'holdUp', propR: 'coffee' }, guard: { at: at(CA, 'pavementC', -1.6), expr: ['stern'], R: 'point' } } },
  { f: 665, id: 'shops', set: 'market', pl: MK, cams: [['stall', 'fountain']], focus: 'baker', cast: { baker: { at: 'stallL', expr: ['bored'], R: 'hold' }, preacher: { at: 'left', expr: ['stern'], R: 'point' } } },
  { f: 773, id: 'accept', set: 'market', pl: MK, keep: true, cams: [['fountain', 'fountain']], focus: 'w1', cast: { w1: { at: 'right', expr: ['think', 'smirk'], R: 'chin' } } },
  { f: 855, id: 'canterbury', set: 'canterbury', pl: CA, cams: [['wide', 'low']], cast: crowd(CA, 'pavementC') },
  { f: 1013, id: 'holly', set: 'canterbury', pl: CA, cams: [['close', 'pavement']], focus: 'w1', cast: { w1: { at: at(CA, 'doorway', 0.4, 0.5), expr: ['beam', 'smile'], R: 'up' }, kid: { at: at(CA, 'doorway', 1.6, 0.8), expr: ['laugh'], R: 'point' } } },
  { f: 1077, id: 'king', set: 'canterbury', pl: CA, cams: [['low', 'wide']], cast: crowd(CA, 'centre', { expr: ['laugh', 'angry', 'beam'], R: 'up', L: 'up' }) },
  { f: 1129, id: 'walls', set: 'walls', pl: WL, cams: [['wide', 'gate']], cast: crowd(WL, 'bank', { expr: ['laugh', 'smugsmile'] }) },
  { f: 1252, id: 'riots', set: 'market', pl: MK, cams: [['low', 'wide']], cast: { ...crowd(MK, 'centre', { expr: ['angry', 'laugh'], R: 'up' }), guard: { at: at(MK, 'fountain', 0, 0.4), expr: ['shock', 'nervous'] } } },
  { f: 1327, id: 'stays', set: 'parl', pl: PA, cams: [['judge', 'table']], focus: 'speaker', cast: { speaker: { at: 'judge', expr: ['stern', 'angry'], R: 'point' } } },
  { f: 1375, id: 'ocean', set: 'sea', pl: SH, cams: [['wide', 'rail']], focus: 'colonist', cast: { colonist: { at: 'railC', expr: ['think'], R: 'chin' }, magistrate: { at: at(SH, 'railC', -1.6, -0.4), expr: ['stern'] } } },
  { f: 1491, id: 'fine', set: 'boston', pl: BO, cams: [['pavement', 'close']], focus: 'magistrate', cast: { magistrate: { at: 'pavementC', expr: ['smugsmile', 'stern'], R: 'holdUp', propR: 'coin', L: 'point' }, colonist: { at: at(BO, 'pavementC', 1.4), expr: ['nervous', 'shock'], R: 'holdUp', propR: 'coin' } } },
  { f: 1701, id: 'thirteen', set: 'parl', pl: PA, cams: [['wide', 'judge']], focus: 'speaker', cast: { speaker: { at: 'judge', expr: ['bored', 'sleepy'], R: 'chin' }, preacher: { at: 'counsel', expr: ['bored'] } } },
  { f: 1806, id: 'restoration', set: 'throne', pl: TH, cams: [['approach', 'throne']], focus: 'king', cast: { king: { at: 'throne', expr: ['beam', 'laugh'], R: 'up', L: 'holdUp', propL: 'deed' }, lady: { at: 'courtL1', expr: ['beam'], R: 'up' }, m2: { at: 'courtR1', expr: ['laugh'], R: 'up' } } },
  { f: 1965, id: 'mass', set: 'boston', pl: BO, cams: [['wide', 'pavement']], focus: 'colonist', cast: { colonist: { at: 'pavementC', expr: ['bored', 'sleepy'], R: 'chin' }, magistrate: { at: at(BO, 'pavementC', 1.6), expr: ['stern'] } } },
  { f: 2086, id: 'today', set: 'today', pl: CA, cams: [['low', 'wide']], cast: crowd(CA, 'pavementC', { expr: ['beam', 'laugh'], R: 'wave' }) },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, [{ f: 1077, a: 0.025 }, { f: 1252, a: 0.03 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { parl: { ...K.LIGHT[PA.light], sat: 0.9 }, market: { ...K.LIGHT[MK.light], sat: 0.95, clouds: 0.7 }, canterbury: { ...K.LIGHT[CA.light], atmo: 'snow', atmoAmt: 0.5 }, walls: { ...K.LIGHT[WL.light], atmo: 'snow', atmoAmt: 0.4 },
  sea: { ...K.LIGHT[SH.light] }, boston: { ...K.LIGHT[BO.light], atmo: 'snow', atmoAmt: 0.7 }, throne: { ...K.LIGHT[TH.light] }, today: { ...K.LIGHT.streetNight, atmo: 'snow', atmoAmt: 0.6 } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} };
  if (f >= 1252 && f < 1327) { W.puffs = K.burst(f, 1255, [60, 1.2, 1.0], 14, 1.0, 40, 0.15, 0.5); W.puffColor = '#a8987a'; }
  if (f >= 1806 && f < 1900) { W.puffs = K.burst(f, 1810, [360, 3.0, -7.5], 14, 1.0, 40, 0.08, 1.0); W.puffColor = '#f2c14e'; }
  if (f >= 1491 && f < 1560) { W.rings = K.ripple(f, 1495, [300, 1.6, -2.6], 2, 8, 0.4).map((r) => ({ ...r, tx: 300, ty: 1.6, tz: 4 })); W.ringColor = '#c8242c'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
