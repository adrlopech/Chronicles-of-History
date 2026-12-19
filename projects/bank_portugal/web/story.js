// Alves Reis and the Bank of Portugal notes (1924-25). Timed to Raw/voice_tight.wav (76.4 s). Cuts: 256 (Reis's office), 1885 (prison).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2292;
const CAST = {
  reis: { outfit: 'suit', top: '#2b2f3d', tie: '#b5243a', hair: '#1c1a20', moustache: '#1c1a20', shoes: '#141218' },
  waterlow: { outfit: 'suit', top: '#4a4a52', tie: '#2f4a7a', hairStyle: 'bald', hair: '#d8d4cc', moustache: '#d8d4cc', glasses: 'round' },
  printer: { outfit: 'apron', top: '#6a6a72', hat: 'flatcap', hatCol: '#3a3a40', hair: '#6b4226' },
  marang: { outfit: 'suit', top: '#5a5a62', tie: '#f2c14e', hat: 'bowler', hatCol: '#2a2a30', glasses: 'round', hair: '#d8b060' },
  hennies: { outfit: 'suit', top: '#3f4a3a', tie: '#1c1a20', hat: 'fedora', hair: '#3a2418', moustache: '#3a2418' },
  notary: { outfit: 'suit', top: '#3a2e22', tie: '#f7f4ee', hairStyle: 'bald', hair: '#9a948a', glasses: 'round', goatee: '#9a948a' },
  teller: { outfit: 'suit', top: '#6a5a4a', tie: '#2f4a7a', hair: '#2b211c', glasses: 'round' },
  inspector: { outfit: 'trench', top: '#8a7a5a', hat: 'fedora', hair: '#2b211c', moustache: '#2b211c' },
  banker: { outfit: 'suit', top: '#1c1a20', tie: '#e6c25a', hat: 'tophat', hair: '#9a948a', moustache: '#9a948a' },
  judge: { outfit: 'robe', top: '#1c1a20', hair: '#f3ead6', hairStyle: 'curly' },
  warden: { outfit: 'trench', top: '#4a5a4a', hat: 'flatcap', hatCol: '#2a3a2a', hair: '#2b211c', moustache: '#2b211c' },
  lady: { outfit: 'dress', top: '#2f5f9a', hat: 'ladyhat', hatCol: '#e9dcc0', hair: '#3a2418' },
};
const PS = K.place('press', 0, 0), CT = K.place('court', 60, 0), ST = K.place('street', 120, 0, { seed: 6 }), SN = K.place('station', 180, 0), PR = K.place('prison', 240, 0);
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz), path = (a, b, f0, f1) => ({ from: a, to: b, f0, f1 });
const B = [
  { f: 0, id: 'hook', set: 'press', pl: PS, cams: [['wide', 'press']], focus: 'reis', cast: { reis: { at: at(PS, 'centre', -1.2), expr: ['smugsmile', 'sly'], R: 'holdUp', propR: 'deed' }, waterlow: { at: at(PS, 'centre', 1.0), expr: ['think', 'smile'] }, printer: { at: 'press', expr: ['bored', 'think'], R: 'hold' } } },
  { f: 129, id: 'printer', set: 'press', pl: PS, keep: true, cams: [['press', 'desk']], focus: 'waterlow', cast: { waterlow: { at: at(PS, 'centre', 1.0), expr: ['think', 'smile'], R: 'holdUp', propR: 'deed' } } },
  { f: 202, id: 'yes', set: 'press', pl: PS, keep: true, cams: [['desk', 'desk']], focus: 'waterlow', cast: { waterlow: { at: at(PS, 'centre', 1.0), expr: ['beam', 'grin'], R: 'thumb' } } },
  { f: 256, id: 'office', set: 'office', pl: CT, cut: true, cams: [['table', 'table']], focus: 'reis', cast: { reis: { at: 'counsel', expr: ['sly', 'smugsmile'], R: 'holdUp', propR: 'scroll' } } },
  { f: 370, id: 'contract', set: 'office', pl: CT, keep: true, cams: [['wide', 'table']], focus: 'reis', cast: { reis: { at: 'counsel', expr: ['sly', 'smirk'], R: 'holdUp', propR: 'deed' } } },
  { f: 501, id: 'notary', set: 'office', pl: CT, cams: [['wide', 'witness']], focus: 'notary', shotLen: 30, cast: { notary: { at: 'judge', expr: ['bored', 'sleepy'], R: 'hold' }, reis: { at: at(CT, 'defendant', 1.6, -1.8), expr: ['smile', 'sly'], R: 'holdUp', propR: 'deed' } } },
  { f: 586, id: 'traced', set: 'office', pl: CT, cams: [['table', 'table']], focus: 'reis', shotLen: 30, cast: { reis: { at: 'counsel', expr: ['think', 'sly'], R: 'hold', propR: 'scroll', L: 'holdUp', propL: 'cash' } } },
  { f: 697, id: 'london', set: 'station', pl: SN, cams: [['platform', 'loco']], focus: 'marang', cast: { marang: { at: path('platformL', 'platformC', 697, 800), expr: ['smugsmile', 'smile'], R: 'holdUp', propR: 'briefcase' }, hennies: { at: path(at(SN, 'platformL', -1.2, 0.5), at(SN, 'platformC', -1.2, 0.5), 705, 810), expr: ['sly'] } } },
  { f: 859, id: 'prints', set: 'press', pl: PS, cams: [['press', 'press']], focus: 'printer', cast: { printer: { at: 'press', expr: ['grin', 'think'], R: 'hold' }, waterlow: { at: 'stacks', expr: ['smile'], R: 'point' } } },
  { f: 1023, id: 'real', set: 'press', pl: PS, keep: true, cams: [[[[-1.8, 1.4, 3.6], [-1.0, 0.9, 1.2]], [[0.2, 1.3, 3.2], [-1.0, 1.0, 1.2]]]], shotLen: 36, freeLook: true },
  { f: 1131, id: 'wait', set: 'press', pl: PS, keep: true, cams: [['desk', 'desk']], focus: 'waterlow', cast: { waterlow: { at: 'stacks', expr: ['think', 'nervous'], R: 'chin' } } },
  { f: 1201, id: 'serial', set: 'office', pl: CT, cams: [[[[61.6, 1.6, 2.0], [61.6, 0.84, 0.55]], [[61.6, 1.3, 1.6], [61.6, 0.84, 0.55]]]], shotLen: 40, freeLook: true, cast: { teller: { at: at(CT, 'counsel', -1.4, 1.4), expr: ['think'] } } },
  { f: 1311, id: 'notices', set: 'press', pl: PS, cams: [['desk', 'press']], focus: 'waterlow', cast: { waterlow: { at: 'stacks', expr: ['shock', 'think'], R: 'point' }, reis: { at: at(PS, 'centre', -1.4), expr: ['smugsmile', 'sly'], R: 'point' } } },
  { f: 1358, id: 'angola', set: 'press', pl: PS, keep: true, cams: [['press', 'press']], focus: 'reis', cast: { reis: { at: at(PS, 'centre', -1.4), expr: ['smugsmile', 'wink'], R: 'holdUp', propR: 'deed' }, waterlow: { at: 'stacks', expr: ['think', 'smile'], R: 'thumb' } } },
  { f: 1473, id: 'arrive', set: 'lisbon', pl: ST, cams: [['wide', 'pavement']], focus: 'reis', cast: { reis: { at: 'pavementC', expr: ['beam', 'grin'], R: 'holdUp', propR: 'briefcase' }, hennies: { at: path('pavementL', at(ST, 'pavementC', -0.8), 1473, 1540), expr: ['smile'], R: 'holdUp', propR: 'cash' } } },
  { f: 1542, id: 'gold', set: 'lisbon', pl: ST, keep: true, cams: [['close', 'low']], focus: 'reis', cast: { reis: { at: 'pavementC', expr: ['laugh', 'beam'], R: 'up', L: 'holdUp', propL: 'cash' } } },
  { f: 1632, id: 'teller', set: 'lisbon', pl: ST, cams: [['pavement', 'close']], focus: 'teller', cast: { teller: { at: 'doorway', expr: ['think', 'nervous'], R: 'holdUp', propR: 'magnifier', L: 'holdUp', propL: 'bill' } } },
  { f: 1774, id: 'sort', set: 'office', pl: CT, cams: [['table', 'high']], focus: 'inspector', cast: { inspector: { at: 'counsel', expr: ['think', 'stern'], R: 'holdUp', propR: 'magnifier' }, teller: { at: at(CT, 'counsel', -1.0), expr: ['nervous'] } } },
  { f: 1823, id: 'twins', set: 'office', pl: CT, keep: true, cams: [['wide', 'table']], focus: 'inspector', cast: { inspector: { at: 'counsel', expr: ['shock'], R: 'up', L: 'up' } } },
  { f: 1885, id: 'jail', set: 'jail', pl: PR, cut: true, cams: [['cell', 'wide']], focus: 'reis', cast: { reis: { at: 'cell1', expr: ['bored', 'nervous'], check: false }, warden: { at: 'corridor', expr: ['stern'], R: 'point' } } },
  { f: 1946, id: 'bank', set: 'office', pl: CT, cams: [['wide', 'high']], focus: 'judge', cast: { judge: { at: 'judge', expr: ['stern', 'think'], R: 'point' }, banker: { at: 'counsel', expr: ['angry', 'stern'], R: 'point' }, waterlow: { at: 'defendant', expr: ['nervous', 'shock'] } } },
  { f: 2014, id: 'wins', set: 'office', pl: CT, cams: [['table', 'table']], focus: 'banker', cast: { banker: { at: 'counsel', expr: ['beam', 'laugh'], R: 'up', L: 'holdUp', propL: 'cash' } } },
  { f: 2162, id: 'end', set: 'jail', pl: PR, cams: [['cell', 'cell']], focus: 'reis', cast: { reis: { at: 'cell1', expr: ['sly', 'smirk'], R: 'holdUp', propR: 'deed', check: false } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const CHECK_OK = ['end', 'end_1', 'end_2', 'jail', 'jail_1'];
export const EMPTY_OK = ['serial', 'serial_1', 'serial_2'];   // the twin notes: an insert on purpose   // looking at Reis through the bars on purpose
export const camAt = K.buildCamera(SEG, [{ f: 501 }, { f: 558 }, { f: 1823, a: 0.03 }, { f: 2014, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { press: { ...K.LIGHT[PS.light] }, office: { ...K.LIGHT[CT.light] }, lisbon: { ...K.LIGHT[ST.light] }, station: { ...K.LIGHT[SN.light] }, jail: { ...K.LIGHT[PR.light] } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, sm = (a, b) => K.smooth(K.ramp(f, a, b));
  W.obj.pile = { sy: Math.max(0.02, 0.15 + 1.1 * sm(859, 1131)) };
  W.obj.twinA = { vis: f >= 1201 }; W.obj.twinB = { vis: f >= 1225 };
  W.obj.bigTwin = { s: f >= 1823 && f < 1885 ? Math.max(0.001, Math.min(1.1, sm(1823, 1835) * 1.1)) : 0.001 };
  if (f >= 501 && f < 586) { W.rings = [...K.ripple(f, 505, [60, 1.9, -4.2], 1, 8, 0.4), ...K.ripple(f, 560, [60, 1.9, -4.2], 1, 8, 0.4)].map((r) => ({ ...r, tx: 60, ty: 1.9, tz: 4 })); W.ringColor = '#b5243a'; }
  if (f >= 1542 && f < 1630) { W.puffs = K.burst(f, 1550, [120, 1.4, -2.2], 10, 0.6, 30, 0.07, 0.8); W.puffColor = '#f2c14e'; }
  if (f >= 2014 && f < 2100) { W.puffs = K.burst(f, 2030, [61.6, 1.5, 1.7], 10, 0.6, 30, 0.07, 0.8); W.puffColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));   // effects were written against the beat plan: follow the real sentence starts
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
