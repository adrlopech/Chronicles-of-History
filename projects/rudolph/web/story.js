// Rudolph the Red-Nosed Reindeer (1939). Timed to Raw/voice_tight.wav (73.3 s).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2200;
const CAST = {
  may: { outfit: 'suit', top: '#4a4a52', tie: '#2f6f3a', hair: '#2b211c', glasses: 'round' },
  boss: { outfit: 'suit', top: '#1c1a20', tie: '#c8242c', hairStyle: 'bald', hair: '#9a948a', moustache: '#9a948a' },
  evelyn: { outfit: 'dress', top: '#7a4fa0', hairStyle: 'bun', hair: '#3a2418' },
  kidmay: { kid: true, outfit: 'tee', top: '#4a4a52', hair: '#2b211c', glasses: 'round' }, bully1: { kid: true, outfit: 'tee', top: '#c8242c', hat: 'flatcap', hair: '#b85a2a' }, bully2: { kid: true, outfit: 'tee', top: '#2f6f3a', hairStyle: 'pigtails', hair: '#d8b060' },
  shopper: { outfit: 'dress', top: '#c8242c', hat: 'ladyhat', hatCol: '#2f6f3a', hair: '#8a5a32' }, kid1: { kid: true, outfit: 'tee', top: '#3a6fd1', hat: 'beanie', hatCol: '#c8242c', hair: '#6b4226' },
  marks: { outfit: 'suit', top: '#2f4a7a', tie: '#f2c14e', hair: '#3a2418', moustache: '#3a2418' },
  autry: { outfit: 'suit', top: '#c8242c', tie: '#f2c14e', hat: 'straw', hatCol: '#e9dcc0', hair: '#6b4226' },
  printer: { outfit: 'apron', top: '#6a6a72', hat: 'flatcap', hatCol: '#3a3a40', hair: '#6b4226' },
};
const ST = K.place('street', 0, 0, { seed: 22 }), OF = K.place('court', 60, 0), PS = K.place('press', 120, 0), MT = K.place('mountain', 180, 0), HM = K.place('street', 240, 0, { seed: 23, night: true });
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz);
const DEER = [[[183.5, 1.4, 4.5], [179.5, 1.3, 1.5]], [[182.2, 1.0, 3.2], [179.6, 1.5, 1.5]]];
const B = [
  { f: 0, id: 'hook', set: 'office', pl: OF, cams: [['wide', 'table']], focus: 'boss', cast: { boss: { at: 'counsel', expr: ['smugsmile', 'stern'], R: 'point' }, may: { at: at(OF, 'counsel', -1.6, 0.6), expr: ['think', 'smile'], R: 'holdUp', propR: 'book' } } },
  { f: 162, id: 'invent', set: 'snow', pl: MT, cams: [DEER], freeLook: true, cast: { kid1: { at: [182, 0, 3.2], expr: ['beam', 'laugh'], R: 'point' } } },
  { f: 258, id: 'apart', set: 'home', pl: HM, cams: [['pavement', 'close']], focus: 'may', cast: { may: { at: 'pavementC', expr: ['nervous', 'bored'], R: 'chin' } } },
  { f: 339, id: 'ward', set: 'store', pl: ST, cams: [['wide', 'low']], focus: 'kid1', cast: { shopper: { at: at(ST, 'doorway', 1.9, 0.3), expr: ['beam'], R: 'holdUp', propR: 'book' }, kid1: { at: at(ST, 'doorway', 0.8, 0.5), expr: ['laugh', 'beam'], R: 'holdUp', propR: 'book', L: 'up' } } },
  { f: 455, id: 'save', set: 'office', pl: OF, cams: [['table', 'table']], focus: 'boss', cast: { boss: { at: 'counsel', expr: ['sly', 'smugsmile'], R: 'holdUp', propR: 'cash' } } },
  { f: 578, id: 'job', set: 'office', pl: OF, cams: [['wide', 'table']], focus: 'may', cast: { may: { at: at(OF, 'counsel', -0.6, 0.4), expr: ['smile', 'think'], R: 'holdUp', propR: 'book' }, boss: { at: at(OF, 'counsel', 1.2), expr: ['smugsmile'], R: 'point' } } },
  { f: 700, id: 'debt', set: 'home', pl: HM, cams: [['close', 'pavement']], focus: 'may', cast: { may: { at: 'pavementC', expr: ['nervous'], R: 'holdUp', propR: 'coin', L: 'chin' } } },
  { f: 750, id: 'evelyn', set: 'home', pl: HM, keep: true, cams: [['close', 'close']], focus: 'evelyn', cast: { evelyn: { at: at(HM, 'pavementC', 1.4, -0.9), expr: ['sleepy', 'smile'], still: true }, may: { at: 'pavementC', expr: ['nervous'], R: 'hold' } } },
  { f: 804, id: 'teased', set: 'store', pl: ST, cams: [['pavement', 'close']], focus: 'kidmay', cast: { kidmay: { at: 'pavementC', expr: ['nervous', 'bored'], R: 'hang' }, bully1: { at: at(ST, 'pavementC', 1.2), expr: ['laugh'], R: 'point' }, bully2: { at: at(ST, 'pavementC', -1.2), expr: ['laugh', 'grin'], R: 'point' } } },
  { f: 911, id: 'deer', set: 'snow', pl: MT, cams: [DEER], freeLook: true, cast: {} },
  { f: 1078, id: 'dies', set: 'home', pl: HM, cams: [['wide', 'close']], focus: 'may', cast: { may: { at: at(HM, 'pavementC', 0, 0.4), expr: ['sleepy', 'nervous'], R: 'hang', L: 'hang', still: true } } },
  { f: 1141, id: 'finish', set: 'office', pl: OF, cams: [['table', 'table']], focus: 'may', cast: { may: { at: 'counsel', expr: ['think', 'smile'], R: 'holdUp', propR: 'book' } } },
  { f: 1208, id: 'print', set: 'print', pl: PS, cams: [['press', 'wide']], focus: 'printer', cast: { printer: { at: 'press', expr: ['grin'], R: 'hold' }, kid1: { at: at(PS, 'centre', 1.0), expr: ['laugh'], R: 'holdUp', propR: 'book' } } },
  { f: 1331, id: 'owns', set: 'office', pl: OF, cams: [['table', 'judge']], focus: 'boss', cast: { boss: { at: 'counsel', expr: ['sly', 'smugsmile'], R: 'holdUp', propR: 'book' }, may: { at: at(OF, 'counsel', -1.6, 0.6), expr: ['nervous'] } } },
  { f: 1463, id: 'rights', set: 'office', pl: OF, keep: true, cams: [['wide', 'table']], focus: 'may', cast: { boss: { at: 'counsel', expr: ['smile', 'beam'], R: 'holdUp', propR: 'deed' }, may: { at: at(OF, 'counsel', -1.6, 0.6), expr: ['shock', 'beam'], R: 'up', L: 'up' } } },
  { f: 1698, id: 'marks', set: 'store', pl: ST, cams: [['close', 'pavement']], focus: 'marks', cast: { marks: { at: 'pavementC', expr: ['beam', 'smile'], R: 'holdUp', propR: 'book', L: 'wave' }, may: { at: at(ST, 'pavementC', 1.3), expr: ['grin'] } } },
  { f: 1814, id: 'autry', set: 'store', pl: ST, cams: [['wide', 'low']], focus: 'autry', cast: { autry: { at: 'centre', expr: ['laugh', 'beam'], R: 'up', L: 'wave' }, shopper: { at: at(ST, 'centre', -1.6), expr: ['beam'], R: 'point' }, kid1: { at: at(ST, 'centre', 1.5), expr: ['laugh'], R: 'up' } } },
  { f: 2074, id: 'end', set: 'snow', pl: MT, cams: [[[[184, 1.0, 1.6], [176, 1.6, 1.5]], [[183, 1.2, 3.2], [177, 1.4, 1.5]]]], freeLook: true, cast: {} },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const EMPTY_OK = SHOTS.map((s) => s.id).filter((id) => /^(deer|end)/.test(id));
export const CHECK_OK = SHOTS.map((s) => s.id).filter((id) => /^end/.test(id));   // the closing shot looks at Rudolph himself
export const camAt = K.buildCamera(SEG, [{ f: 162, a: 0.02 }, { f: 1463, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { office: { ...K.LIGHT[OF.light] }, snow: { ...K.LIGHT[MT.light], atmo: 'snow', atmoAmt: 0.6 }, home: { ...K.LIGHT[HM.light], atmo: 'snow', atmoAmt: 0.6 }, store: { ...K.LIGHT[ST.light], atmo: 'snow', atmoAmt: 0.4 }, print: { ...K.LIGHT[PS.light] } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} };
  W.obj.rudolph = { y: f >= 2074 ? Math.abs(Math.sin(f * 0.18)) * 0.25 : 0, rz: f >= 2074 ? 0.08 * Math.sin(f * 0.18) : 0 };
  if (f >= 1208 && f < 1330) { W.puffs = K.burst(f, 1215, [120, 2.0, 0.8], 12, 0.8, 40, 0.07, 0.8); W.puffColor = '#c8242c'; }
  if (f >= 1814 && f < 1950) { W.puffs = K.burst(f, 1840, [0, 2.0, -1.0], 14, 0.9, 40, 0.07, 1.0); W.puffColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
