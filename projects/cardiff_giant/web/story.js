// The Cardiff Giant (1868-70). Timed to Raw/voice_tight.wav (68.0 s). Cuts: 250 (the fair), 1801 (court).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2039;
const CAST = {
  hull: { outfit: 'suit', top: '#5a4a3a', tie: '#2a2a30', hat: 'bowler', hatCol: '#2a2a30', moustache: '#3a2418', goatee: '#3a2418', hair: '#3a2418', shoes: '#141218' },
  newell: { outfit: 'overalls', top: '#6a7a8a', hat: 'straw', hatCol: '#c9a86a', hair: '#8a5a32', moustache: '#8a5a32' },
  dig1: { outfit: 'overalls', top: '#8a7a5a', hat: 'flatcap', hatCol: '#5a4a3a', hair: '#b85a2a' }, dig2: { outfit: 'apron', top: '#6a5a4a', hat: 'straw', hatCol: '#d9c08a', hair: '#2b211c', moustache: '#2b211c' },
  preacher: { outfit: 'cassock', hair: '#9a948a', hairStyle: 'bald', glasses: 'round' },
  quarry: { outfit: 'apron', top: '#8a8478', hat: 'flatcap', hatCol: '#3a3a40', hair: '#6b4226', moustache: '#6b4226' },
  sculptor: { outfit: 'apron', top: '#b8b4ac', hat: 'beanie', hatCol: '#b5463a', hair: '#2b211c' }, sculptor2: { outfit: 'apron', top: '#9a948a', hair: '#d8b060', moustache: '#d8b060' },
  marsh: { outfit: 'suit', top: '#2b2f3d', tie: '#3a6fd1', glasses: 'round', moustache: '#6b4226', goatee: '#6b4226', hair: '#6b4226' },
  hannum: { outfit: 'suit', top: '#3f4a3a', tie: '#e6c25a', hat: 'tophat', hatCol: '#2a2a30', moustache: '#6a6a72', hair: '#6a6a72' },
  barnum: { outfit: 'suit', top: '#7a2a24', tie: '#f2c14e', hat: 'tophat', hatCol: '#1c1a20', hair: '#3a2418' },
  judge: { outfit: 'robe', top: '#1c1a20', hair: '#e8e4dc', hairStyle: 'bald', moustache: '#e8e4dc' },
  v1: { outfit: 'dress', top: '#7a4fa0', hat: 'bonnet', hatCol: '#e9dcc0', hair: '#8a5a32' }, v2: { outfit: 'suit', top: '#3f6f4a', tie: '#f2c14e', hat: 'bowler', hair: '#6b4226', moustache: '#6b4226' },
  v3: { kid: true, outfit: 'tee', top: '#e0583a', hairStyle: 'pigtails', hair: '#d8b060' }, v4: { outfit: 'dress', top: '#2f5f9a', hairStyle: 'bun', hair: '#3a2418' },
};
const FM = K.place('camp', 0, 0), MK = K.place('market', 60, 0), CT = K.place('court', 120, 0), DS = K.place('desert', 180, 0), WS = K.place('press', 240, 0);
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz), path = (a, b, f0, f1) => ({ from: a, to: b, f0, f1 });
const PIT = [-1.0, 0, -1.0], SHOW = [63.6, 0, 0.6];
const crowd = (o = {}) => ({ v1: { at: [61.5, 0, 2.2], expr: ['shock', 'beam'], R: 'point', ...o }, v2: { at: [63.6, 0, 3.6], expr: ['think', 'grin'], ...o }, v3: { at: [64.5, 0, 2.6], expr: ['beam', 'laugh'], R: 'up', ...o }, v4: { at: [65.5, 0, 3.0], expr: ['smile', 'shock'], ...o } });
const B = [
  { f: 0, id: 'hook', set: 'farm', pl: FM, cams: [[[[-1.5, 1.6, 4.2], [-1.0, 0.3, -1.0]], [[0.6, 1.3, 2.8], [-1.0, 0.2, -1.0]]]], focus: 'dig1', cast: { dig1: { at: [-2.3, 0, 0.2], expr: ['bored', 'think'], R: 'hold', propR: 'pitchfork' }, dig2: { at: [0.9, 0, 0.3], expr: ['bored'], R: 'hold', propR: 'pitchfork' } } },
  { f: 151, id: 'stoneman', set: 'farm', pl: FM, keep: true, cams: [['fire', 'fire']], focus: 'dig2', cast: { dig1: { at: [-2.3, 0, 0.2], expr: ['shock'], R: 'up', L: 'up' }, dig2: { at: [0.9, 0, 0.3], expr: ['shock', 'nervous'], R: 'point' } } },
  { f: 250, id: 'crowds', set: 'fair', pl: MK, cut: true, cams: [[[[62.2, 1.8, 6.8], [63.6, 1.0, 1.4]], [[64.8, 1.6, 6.0], [63.6, 1.1, 1.4]]]], focus: 'v3', cast: { ...crowd(), hannum: { at: [61.4, 0, 0.4], expr: ['smugsmile'], R: 'holdUp', propR: 'cash' } } },
  { f: 330, id: 'argument', set: 'church', pl: CT, cams: [['table', 'judge']], focus: 'hull', cast: { preacher: { at: 'judge', expr: ['stern', 'angry'], R: 'holdUp', propR: 'book' }, hull: { at: 'counsel', expr: ['angry', 'smirk'], R: 'point' } } },
  { f: 459, id: 'decide', set: 'church', pl: CT, cams: [['table', 'table']], focus: 'hull', cast: { hull: { at: 'counsel', expr: ['sly', 'smugsmile'], R: 'chin' } } },
  { f: 504, id: 'quarry', set: 'iowa', pl: DS, cams: [['wide', 'dig']], focus: 'hull', cast: { hull: { at: at(DS, 'centre', -0.8), expr: ['wink', 'smugsmile'], R: 'point' }, quarry: { at: at(DS, 'centre', 1.0), expr: ['think', 'smile'], R: 'holdUp', propR: 'cash' } } },
  { f: 689, id: 'carve', set: 'chicago', pl: WS, cams: [['wide', 'press']], focus: 'sculptor', cast: { sculptor: { at: at(WS, 'centre', -1.6, -0.6), expr: ['think', 'grin'], R: 'up', propR: 'mallet' }, sculptor2: { at: at(WS, 'centre', 1.6, -0.6), expr: ['grin'], R: 'up', propR: 'mallet' }, hull: { at: at(WS, 'centre', 2.6, 0.6), expr: ['smugsmile'], R: 'point' } } },
  { f: 783, id: 'ages', set: 'chicago', pl: WS, cams: [['wide', 'press'], ['press', 'wide']], focus: 'hull', shotLen: 34, cast: { hull: { at: at(WS, 'centre', 1.4, 0.4), expr: ['sly', 'think', 'smirk'], R: 'holdUp', propR: 'flask' } } },
  { f: 983, id: 'bury', set: 'farm', pl: FM, cams: [['tents', 'fire']], focus: 'newell', cast: { hull: { at: [-2.6, 0, 0.0], expr: ['sly'], R: 'hold', propR: 'pitchfork' }, newell: { at: [0.6, 0, 0.0], expr: ['smirk', 'grin'], R: 'hold', propR: 'pitchfork' } } },
  { f: 1030, id: 'wait', set: 'farm', pl: FM, keep: true, cams: [['fire', 'fire']], focus: 'newell', cast: { hull: { at: path([-2.6, 0, 0], [6, 0, 3], 1030, 1100), expr: ['smirk'], R: 'wave' }, newell: { at: [0.6, 0, 0.0], expr: ['sleepy', 'bored'], R: 'chin' } } },
  { f: 1104, id: 'hire', set: 'farm', pl: FM, cams: [['wide', 'fire']], focus: 'newell', cast: { newell: { at: [1.6, 0, 1.2], expr: ['sly', 'smirk'], R: 'point' }, dig1: { at: path(at(FM, 'centre', -3), [-2.3, 0, 0.2], 1104, 1160), expr: ['smile'], R: 'hold', propR: 'pitchfork' }, dig2: { at: path(at(FM, 'centre', 3), [0.9, 0, 0.3], 1104, 1160), expr: ['smile'], R: 'hold', propR: 'pitchfork' } } },
  { f: 1214, id: 'rat', set: 'fair', pl: MK, cams: [[[[62.2, 1.8, 6.8], [63.6, 1.0, 1.4]], [[64.8, 1.6, 6.0], [63.6, 1.1, 1.4]]]], focus: 'v2', cast: { ...crowd({ expr: ['think', 'smirk'] }) } },
  { f: 1274, id: 'humbug', set: 'fair', pl: MK, keep: true, cams: [[[[62.2, 1.8, 6.8], [63.6, 1.0, 1.4]], [[64.8, 1.6, 6.0], [63.6, 1.1, 1.4]]]], focus: 'marsh', cast: { marsh: { at: [61.8, 0, 1.1], expr: ['angry', 'stern'], R: 'point' } } },
  { f: 1366, id: 'dontcare', set: 'fair', pl: MK, keep: true, cams: [[[[62.2, 1.8, 6.8], [63.6, 1.0, 1.4]], [[64.8, 1.6, 6.0], [63.6, 1.1, 1.4]]]], focus: 'v3', cast: { ...crowd({ expr: ['beam', 'laugh'] }), marsh: { at: [61.8, 0, 1.1], expr: ['shock', 'nervous'], R: 'chin' } } },
  { f: 1405, id: 'share', set: 'fair', pl: MK, cams: [[[[59.0, 1.7, 6.6], [59.6, 1.2, 2.6]], [[60.6, 1.6, 6.0], [59.8, 1.3, 2.6]]]], focus: 'hull', cast: { hull: { at: [59.4, 0, 2.6], expr: ['beam', 'smugsmile'], R: 'holdUp', propR: 'cash' }, hannum: { at: [60.6, 0, 2.7], expr: ['grin'], R: 'holdUp', propR: 'deed' } } },
  { f: 1488, id: 'barnum', set: 'fair', pl: MK, keep: true, cams: [[[[59.0, 1.7, 6.6], [59.6, 1.2, 2.6]], [[60.6, 1.6, 6.0], [59.8, 1.3, 2.6]]]], focus: 'barnum', cast: { barnum: { at: [58.0, 0, 3.2], expr: ['smugsmile', 'grin'], R: 'holdUp', propR: 'cash' }, hannum: { at: [60.6, 0, 2.7], expr: ['smugsmile'], R: 'cross', L: 'cross' } } },
  { f: 1577, id: 'copy', set: 'fair', pl: MK, keep: true, cams: [[[[57.6, 2.0, 5.2], [56.0, 0.5, 1.6]], [[56.4, 1.6, 4.4], [56.0, 0.5, 1.6]]]], focus: 'barnum', cast: { barnum: { at: [57.6, 0, 3.0], expr: ['laugh', 'smugsmile'], R: 'point' } } },
  { f: 1627, id: 'sucker', set: 'fair', pl: MK, keep: true, cams: [[[[59.0, 1.7, 6.6], [59.6, 1.2, 2.6]], [[60.6, 1.6, 6.0], [59.8, 1.3, 2.6]]]], focus: 'hannum', cast: { hannum: { at: [60.6, 0, 2.7], expr: ['smugsmile', 'wink'], R: 'point', L: 'hip' } } },
  { f: 1801, id: 'court', set: 'court', pl: CT, cut: true, cams: [['wide', 'judge']], focus: 'judge', cast: { judge: { at: 'judge', expr: ['stern', 'angry'], R: 'point' }, hannum: { at: 'defendant', expr: ['nervous'] }, barnum: { at: 'counsel', expr: ['shock'] } } },
  { f: 1906, id: 'today', set: 'today', pl: MK, cams: [[[[66.4, 2.4, 5.6], [63.6, 0.6, 0.6]], [[65.0, 1.8, 3.8], [63.4, 0.5, 0.6]]]], freeLook: true, cast: { v3: { at: [62.4, 0, 2.6], expr: ['beam'], R: 'point' }, v1: { at: [61.5, 0, 3.0], expr: ['think'] } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const EMPTY_OK = ['today', 'today_1', 'today_2'];   // the last image: the giant alone, waiting for the next crowd
export const camAt = K.buildCamera(SEG, [{ f: 151, a: 0.02 }, { f: 172, a: 0.03 }, { f: 196, a: 0.02 }, { f: 1586, a: 0.02 }, { f: 1801, a: 0.03 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { farm: { ...K.LIGHT[FM.light], hfog: 0.04, atmo: 'leaves', atmoAmt: 0.3 }, fair: { ...K.LIGHT[MK.light] }, church: { ...K.LIGHT[CT.light] }, iowa: { ...K.LIGHT[DS.light], atmo: 'dust' },
  chicago: { ...K.LIGHT[WS.light] }, court: { ...K.LIGHT[CT.light] }, today: { ...K.LIGHT[MK.light], sunI: 1.4, clouds: 0.3 } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, sm = (a, b) => K.smooth(K.ramp(f, a, b));
  W.obj.giant = { y: f < 983 ? -0.45 + 0.3 * sm(100, 190) : f < 1104 ? -0.45 : -0.45 + 0.3 * sm(1166, 1210) };
  W.obj.copy = { vis: f >= 1586, s: f < 1586 ? 0.001 : Math.min(1, (f - 1586) / 10) };
  if (f >= 100 && f < 250) { W.puffs = [...K.burst(f, 110, [-1.0, 0.2, -1.0], 12, 0.9, 40, 0.12, 0.6), ...K.burst(f, 160, [-1.6, 0.2, -1.0], 10, 0.8, 40, 0.1, 0.7), ...K.burst(f, 195, [-0.4, 0.2, -1.0], 10, 0.8, 40, 0.1, 0.7)]; W.puffColor = '#8a6a4a'; }
  if (f >= 845 && f < 983) { W.puffs = [...K.burst(f, 846, [240.5, 1.0, 1.5], 8, 0.4, 24, 0.05, 0.4), ...K.burst(f, 943, [240.2, 0.9, 1.5], 8, 0.3, 30, 0.05, 0.6)]; W.puffColor = f < 940 ? '#d8c09a' : '#b8e07a'; }
  if (f >= 983 && f < 1030) { W.puffs = K.burst(f, 990, [-1.0, 0.1, -1.0], 12, 0.8, 34, 0.12, 0.5); W.puffColor = '#8a6a4a'; }
  if (f >= 1405 && f < 1480) { W.puffs = K.burst(f, 1410, [60.0, 1.6, 2.6], 8, 0.5, 30, 0.06, 0.7); W.puffColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));   // effects were written against the beat plan: follow the real sentence starts
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
