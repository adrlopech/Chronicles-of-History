// The Great Diamond Hoax (1871-72). Timed to Raw/voice_tight.wav (69.6 s). Cuts: 126 (inside the bank), 1945 (New Mexico, years later).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2088;
const CAST = {
  arnold: { outfit: 'suit', top: '#6a5a3a', tie: '#3a2418', hat: 'straw', hatCol: '#c9a86a', moustache: '#6b4226', goatee: '#6b4226', hair: '#6b4226', shoes: '#3a2418' },
  slack: { outfit: 'overalls', top: '#5a6a7a', hat: 'bowler', hatCol: '#3a2e22', moustache: '#9a948a', goatee: '#9a948a', hair: '#9a948a' },
  banker: { outfit: 'suit', top: '#1c1a20', tie: '#e6c25a', hat: 'tophat', moustache: '#3a2418', hair: '#3a2418' },
  banker2: { outfit: 'suit', top: '#3a3a42', tie: '#b5243a', glasses: 'round', hairStyle: 'bald', hair: '#9a948a' },
  tiffany: { outfit: 'suit', top: '#2b2f3d', tie: '#3a9ad8', glasses: 'round', moustache: '#e8e4dc', goatee: '#e8e4dc', hair: '#e8e4dc' },
  janin: { outfit: 'trench', top: '#8a7a5a', hat: 'fedora', hair: '#2b211c', moustache: '#2b211c' },
  general: { outfit: 'uniform', hat: 'gendarme', moustache: '#b85a2a', hair: '#b85a2a' },
  rothschild: { outfit: 'suit', top: '#2a2a30', tie: '#f7f4ee', hat: 'tophat', hair: '#6a6a72', moustache: '#6a6a72' },
  king: { outfit: 'trench', top: '#5a4a3a', hat: 'bowler', hatCol: '#2a2a30', moustache: '#8a5a32', goatee: '#8a5a32', hair: '#8a5a32' },
  lady: { outfit: 'dress', top: '#7a2a24', hat: 'bonnet', hatCol: '#e9dcc0', hair: '#3a2418' },
};
const SF = K.place('street', 0, 0, { seed: 11 }), BK = K.place('court', 60, 0), MT = K.place('mountain', 120, 0), SN = K.place('station', 180, 0), NM = K.place('street', 240, 0, { seed: 12, night: true });
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz), path = (a, b, f0, f1) => ({ from: a, to: b, f0, f1 });
const FIELD = [120, 0, -1.2];
const B = [
  { f: 0, id: 'hook', set: 'sf', pl: SF, cams: [['wide', 'pavement']], focus: 'arnold', cast: { arnold: { at: path('pavementL', at(SF, 'doorway', -1.0, 0.6), 0, 110), expr: ['sly', 'smile'], R: 'holdUp', propR: 'gems' }, slack: { at: path(at(SF, 'pavementL', -1.2, 0.4), at(SF, 'doorway', -2.0, 0.8), 0, 115), expr: ['stern', 'bored'] }, lady: { at: 'pavementR', expr: ['think'] } } },
  { f: 126, id: 'pour', set: 'bank', pl: BK, cut: true, cams: [[[[61.2, 1.8, 3.4], [61.4, 1.1, 0.8]], [[60.6, 1.6, 3.0], [61.4, 1.1, 0.8]]], ['table', 'table']], cast: { arnold: { at: at(BK, 'counsel', -0.8, 1.0), expr: ['sly'], R: 'holdUp', propR: 'gems' }, banker: { at: at(BK, 'counsel', 0.9, -0.6), expr: ['shock', 'beam'], R: 'up' } } },
  { f: 216, id: 'desert', set: 'bank', pl: BK, keep: true, cams: [['table', 'table']], focus: 'arnold', cast: { arnold: { at: at(BK, 'counsel', -0.8, 1.0), expr: ['sly', 'smirk'], R: 'point' } } },
  { f: 282, id: 'investors', set: 'bank', pl: BK, cams: [['wide', 'wide']], focus: 'arnold', cast: { slack: { at: at(BK, 'counsel', -2.0, -0.2), expr: ['stern'], R: 'cross', L: 'cross' }, arnold: { at: at(BK, 'counsel', -0.7, -0.2), expr: ['smugsmile', 'bored'], R: 'cross', L: 'cross' }, banker: { at: at(BK, 'counsel', 1.1, -0.9), expr: ['nervous'] } } },
  { f: 436, id: 'refuse', set: 'bank', pl: BK, cams: [['wide', 'judge']], focus: 'slack', cast: { slack: { at: at(BK, 'counsel', -2.0, -0.2), expr: ['stern', 'smirk'], R: 'cross', L: 'cross' }, arnold: { at: at(BK, 'counsel', -0.7, -0.2), expr: ['smirk'], R: 'cross', L: 'cross' } } },
  { f: 510, id: 'beg', set: 'bank', pl: BK, keep: true, cams: [['table', 'wide']], focus: 'banker', cast: { banker: { at: at(BK, 'counsel', 0.9, -0.6), expr: ['nervous', 'beam'], R: 'up', L: 'up' }, banker2: { at: at(BK, 'counsel', 0.2, -1.2), expr: ['nervous'], R: 'up', L: 'up' } } },
  { f: 551, id: 'tiffany', set: 'nyc', pl: BK, cams: [['wide', 'wide']], focus: 'tiffany', cast: { tiffany: { at: 'judge', expr: ['think', 'smile'], R: 'holdUp', propR: 'magnifier' }, banker: { at: 'counsel', expr: ['nervous'] } } },
  { f: 736, id: 'famous', set: 'nyc', pl: BK, keep: true, cams: [['judge', 'judge']], focus: 'tiffany', cast: { tiffany: { at: 'judge', expr: ['beam', 'think'], R: 'holdUp', propR: 'magnifier', L: 'thumb' } } },
  { f: 795, id: 'colorado', set: 'hills', pl: MT, cams: [['wide', 'camp']], focus: 'janin', cast: { janin: { at: path(at(MT, 'centre', -2.6, 2.0), at(MT, 'rope', -0.4, 0.4), 795, 900), expr: ['think', 'smile'] }, arnold: { at: path(at(MT, 'centre', -0.8, 2.4), at(MT, 'rope', 0.8, 0.6), 795, 905), expr: ['sly'] }, slack: { at: path(at(MT, 'centre', 1.4, 2.6), at(MT, 'rope', 1.8, 0.9), 795, 910), expr: ['bored'] } } },
  { f: 922, id: 'digs', set: 'hills', pl: MT, keep: true, cams: [[[[121.4, 1.3, 1.2], [120, 0.3, -1.2]], [[120.6, 1.1, 0.6], [120, 0.2, -1.2]]]], focus: 'janin', cast: { janin: { at: [119.5, 0, -0.3], expr: ['shock', 'beam'], R: 'hold', propR: 'pitchfork' } } },
  { f: 1056, id: 'report', set: 'hills', pl: MT, keep: true, cams: [['camp', 'camp']], focus: 'janin', cast: { janin: { at: [119.5, 0, -0.3], expr: ['beam', 'laugh'], R: 'holdUp', propR: 'deed' } } },
  { f: 1123, id: 'company', set: 'sf', pl: SF, cams: [['wide', 'low']], focus: 'general', cast: { general: { at: at(SF, 'doorway', 0.4, 0.8), expr: ['smugsmile', 'beam'], R: 'holdUp', propR: 'cash' }, rothschild: { at: at(SF, 'doorway', 1.5, 0.8), expr: ['smile', 'smugsmile'], R: 'holdUp', propR: 'cash' }, banker: { at: at(SF, 'doorway', 2.6, 0.8), expr: ['beam'], R: 'up' } } },
  { f: 1290, id: 'sell', set: 'sf', pl: SF, cams: [['pavement', 'close']], focus: 'arnold', cast: { arnold: { at: 'pavementC', expr: ['laugh', 'beam'], R: 'holdUp', propR: 'cash', L: 'holdUp', propL: 'cash' }, slack: { at: at(SF, 'pavementC', 1.1), expr: ['laugh', 'smugsmile'], R: 'holdUp', propR: 'cash' } } },
  { f: 1458, id: 'leave', set: 'sf', pl: SF, cams: [['low', 'wide']], cast: { arnold: { at: path('pavementC', at(SF, 'pavementR', 4), 1458, 1512), expr: ['smugsmile'], R: 'wave' }, slack: { at: path(at(SF, 'pavementC', 1.1), at(SF, 'pavementR', 5), 1458, 1512), expr: ['grin'] } } },
  { f: 1513, id: 'train', set: 'train', pl: SN, cams: [['platform', 'loco']], focus: 'king', cast: { king: { at: 'platformC', expr: ['think', 'stern'], R: 'chin' }, janin: { at: at(SN, 'platformC', 1.2), expr: ['beam'], R: 'point' } } },
  { f: 1651, id: 'goes', set: 'hills', pl: MT, cams: [['low', 'wide']], focus: 'king', cast: { king: { at: path(at(MT, 'centre', -2.0, 2.0), at(MT, 'rope', -0.2, 0.6), 1651, 1730), expr: ['stern', 'think'] } } },
  { f: 1694, id: 'salted', set: 'hills', pl: MT, keep: true, cams: [[[[121.4, 1.4, 1.4], [120, 0.3, -1.2]], [[120.4, 1.2, 0.8], [120, 0.2, -1.2]]]], freeLook: true, cast: { king: { at: [118.9, 0, -0.2], expr: ['think', 'shock'], R: 'holdUp', propR: 'magnifier' } } },
  { f: 1798, id: 'bought', set: 'hills', pl: MT, cams: [['camp', 'camp']], focus: 'arnold', cast: { arnold: { at: [119.0, 0, -0.4], expr: ['sly', 'smugsmile'], R: 'holdUp', propR: 'gems', L: 'hold' } } },
  { f: 1945, id: 'coffins', set: 'nm', pl: NM, cut: true, cams: [['wide', 'close']], focus: 'slack', cast: { slack: { at: at(NM, 'doorway', 0.4, 0.6), expr: ['bored', 'sleepy'], R: 'hold', propR: 'mallet' } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const EMPTY_OK = ['pour_1', 'salted', 'salted_1'];   // the gems on the counter: an insert on purpose
export const camAt = K.buildCamera(SEG, [{ f: 126, a: 0.02 }, { f: 958, a: 0.02 }, { f: 1290, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
const HILLS = { ...K.LIGHT[MT.light], atmo: 'dust', atmoAmt: 0.3, clouds: 0.4, sun: '#fff0d4', ground: '#b8a888', wind: 0.8 };
export const LIGHTS = { sf: { ...K.LIGHT[SF.light] }, bank: { ...K.LIGHT[BK.light] }, nyc: { ...K.LIGHT[BK.light], az: 120 }, hills: HILLS, train: { ...K.LIGHT[SN.light] }, nm: { ...K.LIGHT[NM.light] } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} };
  W.obj.gems = { vis: f >= 140 && f < 795, s: f < 140 ? 0.001 : Math.min(1, (f - 140) / 12) };
  W.obj.field = { vis: f >= 958 };
  if (f >= 958 && f < 1056) { W.rings = K.ripple(f, 960, [120, 0.2, -1.2], 3, 10, 0.6); W.ringColor = '#eaf6ff'; }
  if (f >= 1694 && f < 1798) { W.puffs = K.burst(f, 1700, [120, 1.8, -1.2], 14, 0.9, 50, 0.04, -0.4); W.puffColor = '#f7f7f4'; }
  if (f >= 1897 && f < 1945) { W.puffs = K.burst(f, 1900, [119.3, 0.1, -0.8], 10, 0.4, 30, 0.08, 0.5); W.puffColor = '#a8886a'; }
  if (f >= 1290 && f < 1400) { W.puffs = K.burst(f, 1300, [0, 1.6, -2.6], 10, 0.6, 30, 0.07, 0.8); W.puffColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));   // effects were written against the beat plan: follow the real sentence starts
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
