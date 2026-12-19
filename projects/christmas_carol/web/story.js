// A Christmas Carol (1843). Timed to Raw/voice_tight.wav (77.5 s).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2326;
const CAST = {
  dickens: { outfit: 'suit', top: '#3a2e4a', tie: '#c8242c', hair: '#5a3a24', moustache: '#5a3a24', goatee: '#5a3a24' },
  catherine: { outfit: 'dress', top: '#2f5f9a', hat: 'bonnet', hatCol: '#e9dcc0', hair: '#3a2418' },
  publisher: { outfit: 'suit', top: '#1c1a20', tie: '#f7f4ee', hat: 'tophat', hatCol: '#1c1a20', hair: '#9a948a', moustache: '#9a948a' },
  scrooge: { outfit: 'robe', top: '#4a4a52', hairStyle: 'bald', hair: '#d8d4cc' }, ghost: { outfit: 'toga', top: '#e8f0f8', hair: '#e8f0f8', hairStyle: 'long' },
  printer: { outfit: 'apron', top: '#6a6a72', hat: 'flatcap', hatCol: '#3a3a40', hair: '#6b4226' },
  pirate: { outfit: 'suit', top: '#5a4a3a', tie: '#1c1a20', hat: 'bowler', hatCol: '#2a2a30', hair: '#2b211c', goatee: '#2b211c' },
  judge: { outfit: 'robe', top: '#1c1a20', hair: '#f3ead6', hairStyle: 'curly' },
  lady: { outfit: 'dress', top: '#c8242c', hat: 'bonnet', hatCol: '#2f6f3a', hair: '#8a5a32' }, gent: { outfit: 'suit', top: '#2f6f3a', tie: '#f2c14e', hat: 'tophat', hair: '#6b4226' },
  kid: { kid: true, outfit: 'tee', top: '#c8242c', hat: 'beanie', hatCol: '#2f6f3a', hair: '#d8b060' },
};
const ST = K.place('street', 0, 0, { seed: 31, night: true }), PS = K.place('press', 60, 0), CT = K.place('court', 120, 0), HM = K.place('street', 180, 0, { seed: 32, night: true });
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz);
const B = [
  { f: 0, id: 'broke', set: 'night', pl: ST, cams: [['wide', 'low']], focus: 'dickens', cast: { dickens: { at: 'pavementC', expr: ['nervous', 'think'], R: 'holdUp', propR: 'coin' } } },
  { f: 131, id: 'writes', set: 'study', pl: PS, cams: [['desk', 'desk']], focus: 'dickens', cast: { dickens: { at: 'desk', expr: ['think', 'grin'], R: 'holdUp', propR: 'book' } } },
  { f: 276, id: 'famous', set: 'night', pl: ST, cams: [['pavement', 'wide']], focus: 'lady', cast: { lady: { at: at(ST, 'pavementC', -1.2), expr: ['beam'], R: 'holdUp', propR: 'book' }, gent: { at: 'pavementC', expr: ['laugh'], R: 'holdUp', propR: 'book' }, kid: { at: at(ST, 'pavementC', 1.2), expr: ['beam'], R: 'holdUp', propR: 'book' } } },
  { f: 402, id: 'badly', set: 'study', pl: PS, cams: [['wide', 'press']], focus: 'publisher', cast: { publisher: { at: 'stacks', expr: ['stern', 'bored'], R: 'point' }, dickens: { at: at(PS, 'centre', -1.2), expr: ['nervous'] } } },
  { f: 501, id: 'wife', set: 'home', pl: HM, cams: [['close', 'pavement']], focus: 'catherine', cast: { catherine: { at: at(HM, 'doorway', 0.6, 0.4), expr: ['smile', 'think'], R: 'hold' }, dickens: { at: at(HM, 'doorway', -0.8, 0.6), expr: ['nervous'] } } },
  { f: 565, id: 'cut', set: 'office', pl: CT, cams: [['table', 'judge']], focus: 'publisher', cast: { publisher: { at: 'counsel', expr: ['angry', 'stern'], R: 'point', L: 'holdUp', propL: 'cash' }, dickens: { at: at(CT, 'counsel', -1.5, 0.6), expr: ['shock'] } } },
  { f: 707, id: 'deal', set: 'office', pl: CT, keep: true, cams: [['wide', 'table']], focus: 'dickens', cast: { dickens: { at: at(CT, 'counsel', -1.5, 0.6), expr: ['sly', 'smugsmile'], R: 'holdUp', propR: 'deed' }, publisher: { at: 'counsel', expr: ['think', 'smile'], R: 'thumb' } } },
  { f: 906, id: 'heat', set: 'study', pl: PS, cams: [['desk', 'wide']], focus: 'dickens', cast: { dickens: { at: 'desk', expr: ['grin', 'think'], R: 'holdUp', propR: 'book' }, scrooge: { at: at(PS, 'centre', -0.6, -0.6), expr: ['angry', 'stern'], R: 'holdUp', propR: 'coin' }, ghost: { at: at(PS, 'centre', 1.0, -1.0), expr: ['stern'], R: 'point' } } },
  { f: 1074, id: 'print', set: 'study', pl: PS, cams: [['press', 'lines']], focus: 'printer', cast: { printer: { at: 'press', expr: ['grin'], R: 'hold' }, dickens: { at: 'stacks', expr: ['beam'], R: 'holdUp', propR: 'book' } } },
  { f: 1290, id: 'gone', set: 'night', pl: ST, cams: [['wide', 'pavement']], focus: 'kid', cast: { kid: { at: at(ST, 'doorway', 0.6, 0.5), expr: ['laugh', 'beam'], R: 'holdUp', propR: 'book', L: 'up' }, lady: { at: at(ST, 'doorway', -0.8, 0.4), expr: ['beam'], R: 'holdUp', propR: 'book' }, gent: { at: at(ST, 'doorway', 2.0, 0.6), expr: ['grin'], R: 'holdUp', propR: 'book' } } },
  { f: 1386, id: 'rich', set: 'office', pl: CT, cams: [['table', 'table']], focus: 'dickens', cast: { dickens: { at: 'counsel', expr: ['beam', 'laugh'], R: 'up', L: 'up' } } },
  { f: 1469, id: 'only', set: 'office', pl: CT, keep: true, cams: [['wide', 'table']], focus: 'dickens', cast: { dickens: { at: 'counsel', expr: ['shock', 'nervous'], R: 'holdUp', propR: 'coin' }, publisher: { at: at(CT, 'counsel', 1.4), expr: ['smugsmile'], R: 'holdUp', propR: 'cash' } } },
  { f: 1620, id: 'pirates', set: 'study', pl: PS, cams: [['press', 'desk']], focus: 'pirate', cast: { pirate: { at: 'stacks', expr: ['sly', 'smugsmile'], R: 'holdUp', propR: 'book', L: 'holdUp', propL: 'coin' }, printer: { at: 'press', expr: ['grin'], R: 'hold' } } },
  { f: 1841, id: 'sues', set: 'office', pl: CT, cams: [['wide', 'judge']], focus: 'judge', cast: { judge: { at: 'judge', expr: ['stern'], R: 'point', L: 'holdUp', propL: 'mallet' }, dickens: { at: 'counsel', expr: ['beam'], R: 'up' }, pirate: { at: 'defendant', expr: ['nervous'] } } },
  { f: 1923, id: 'costs', set: 'office', pl: CT, cams: [['wide', 'table']], focus: 'dickens', cast: { dickens: { at: 'counsel', expr: ['shock', 'nervous'], R: 'holdUp', propR: 'cash' }, pirate: { at: 'defendant', expr: ['smirk'], R: 'wave' } } },
  { f: 2143, id: 'end', set: 'night', pl: ST, cams: [['low', 'wide']], focus: 'dickens', cast: { dickens: { at: 'pavementC', expr: ['smile', 'sleepy'], R: 'holdUp', propR: 'book' }, kid: { at: at(ST, 'pavementC', 1.4), expr: ['beam'], R: 'holdUp', propR: 'book' } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, [{ f: 1469, a: 0.025 }, { f: 1923, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { night: { ...K.LIGHT[ST.light], atmo: 'snow', atmoAmt: 0.7, wind: 0.6 }, home: { ...K.LIGHT[HM.light], atmo: 'snow', atmoAmt: 0.6 }, study: { ...K.LIGHT[PS.light], sunI: 0.8, fireShadow: true }, office: { ...K.LIGHT[CT.light] } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} };
  if (f >= 1290 && f < 1380) { W.puffs = K.burst(f, 1300, [0, 1.8, -2.6], 12, 0.7, 30, 0.07, 0.9); W.puffColor = '#f2c14e'; }
  if (f >= 1841 && f < 1900) { W.rings = K.ripple(f, 1845, [120, 2.0, -4.0], 2, 8, 0.5).map((r) => ({ ...r, tx: 120, ty: 2, tz: 4 })); W.ringColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
