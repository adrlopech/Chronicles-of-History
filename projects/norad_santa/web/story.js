// NORAD tracks Santa (1955). Timed to Raw/voice_tight.wav (72.5 s).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2176;
const CAST = {
  girl: { kid: true, outfit: 'dress', top: '#c8242c', hairStyle: 'pigtails', hair: '#d8b060' },
  shoup: { outfit: 'uniform', hat: 'gendarme', hair: '#6b4226', moustache: '#6b4226', glasses: 'round' },
  airman: { outfit: 'uniform', hat: 'flatcap', hatCol: '#26304d', hair: '#3a2418' }, airman2: { outfit: 'uniform', hair: '#d8b060' },
  oldfield: { outfit: 'uniform', hat: 'gendarme', hair: '#9a948a', moustache: '#9a948a' },
  reporter: { outfit: 'trench', top: '#8a7a5a', hat: 'fedora', hair: '#2b211c' }, reporter2: { outfit: 'suit', top: '#4a4a52', tie: '#b5243a', hat: 'bowler', hair: '#6b4226' },
  newsboy: { kid: true, outfit: 'tee', top: '#8a7a5a', hat: 'flatcap', hatCol: '#5a4a3a', hair: '#b85a2a' },
  mom: { outfit: 'dress', top: '#2f5f9a', hairStyle: 'bun', hair: '#8a5a32' },
  vol1: { outfit: 'suit', top: '#c8242c', tie: '#2f6f3a', hair: '#3a2418', hat: 'beanie', hatCol: '#c8242c' }, vol2: { outfit: 'dress', top: '#2f6f3a', hairStyle: 'bun', hair: '#d8b060' },
  vol3: { outfit: 'uniform', hair: '#2b211c', glasses: 'round' },
};
const ST = K.place('street', 0, 0, { seed: 21, night: true }), CC = K.place('court', 60, 0), PS = K.place('press', 120, 0);
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz);
const BOARD = [[[62.2, 2.6, 1.6], [60, 4.4, -5.7]], [[60.8, 3.0, 0.4], [60, 4.5, -5.7]]];
const B = [
  { f: 0, id: 'hook', set: 'night', pl: ST, cams: [['wide', 'low']], focus: 'girl', cast: { girl: { at: at(ST, 'doorway', 0.4, 0.4), expr: ['beam', 'smile'], R: 'holdUp', propR: 'phone' }, mom: { at: at(ST, 'doorway', 1.6, 0.3), expr: ['smile'] } } },
  { f: 160, id: 'colonel', set: 'conad', pl: CC, cams: [['wide', 'judge']], focus: 'shoup', cast: { shoup: { at: 'counsel', expr: ['stern', 'bored'], R: 'holdUp', propR: 'phone' }, airman: { at: 'defendant', expr: ['bored'] } } },
  { f: 304, id: 'sears', set: 'paper', pl: PS, cams: [['press', 'lines']], focus: 'newsboy', cast: { newsboy: { at: 'centre', expr: ['beam', 'grin'], R: 'up', L: 'holdUp', propL: 'deed' }, mom: { at: at(PS, 'centre', 1.2), expr: ['think'], R: 'holdUp', propR: 'deed' } } },
  { f: 460, id: 'digit', set: 'conad', pl: CC, cams: [['table', 'table']], focus: 'shoup', cast: { airman: { at: 'defendant', expr: ['think'] }, airman2: { at: at(CC, 'counsel', 1.0), expr: ['bored'] }, shoup: { at: 'counsel', expr: ['stern'] } } },
  { f: 704, id: 'pickup', set: 'conad', pl: CC, cams: [['table', 'table']], focus: 'shoup', cast: { shoup: { at: 'counsel', expr: ['angry', 'stern'], R: 'holdUp', propR: 'phone' } } },
  { f: 823, id: 'tiny', set: 'night', pl: ST, cams: [['pavement', 'close']], focus: 'girl', cast: { girl: { at: at(ST, 'doorway', 0.4, 0.4), expr: ['beam', 'grin'], R: 'holdUp', propR: 'phone', L: 'wave' } } },
  { f: 906, id: 'wait', set: 'conad', pl: CC, cams: [['table', 'table']], focus: 'shoup', cast: { shoup: { at: 'counsel', expr: ['think', 'nervous'], R: 'holdUp', propR: 'phone', L: 'chin' } } },
  { f: 965, id: 'along', set: 'conad', pl: CC, keep: true, cams: [['wide', 'table']], focus: 'shoup', cast: { shoup: { at: 'counsel', expr: ['laugh', 'beam'], R: 'holdUp', propR: 'phone', L: 'wave' }, airman: { at: 'defendant', expr: ['shock', 'grin'] } } },
  { f: 1038, id: 'board', set: 'conad', pl: CC, cams: [BOARD], freeLook: true, cast: { airman2: { at: [59, 0, -3.0], expr: ['sly', 'grin'], R: 'point' } } },
  { f: 1287, id: 'idea', set: 'conad', pl: CC, cams: [['table', 'judge']], focus: 'shoup', cast: { shoup: { at: 'counsel', expr: ['smugsmile', 'beam'], R: 'point' }, oldfield: { at: at(CC, 'counsel', -1.4, 0.3), expr: ['grin'], R: 'holdUp', propR: 'telegram' } } },
  { f: 1354, id: 'press', set: 'paper', pl: PS, cams: [['wide', 'desk']], focus: 'reporter', cast: { reporter: { at: 'desk', expr: ['shock', 'beam'], R: 'holdUp', propR: 'phone' }, reporter2: { at: 'stacks', expr: ['grin'], R: 'holdUp', propR: 'telegram' } } },
  { f: 1450, id: 'love', set: 'night', pl: ST, cams: [['wide', 'pavement']], focus: 'newsboy', cast: { newsboy: { at: 'pavementC', expr: ['laugh', 'beam'], R: 'up', L: 'holdUp', propL: 'deed' }, mom: { at: at(ST, 'pavementC', 1.3), expr: ['beam'], R: 'holdUp', propR: 'deed' }, girl: { at: at(ST, 'pavementC', -1.2), expr: ['beam'], R: 'point' } } },
  { f: 1509, id: 'nextyear', set: 'conad', pl: CC, cams: [['wide', 'table']], focus: 'shoup', cast: { shoup: { at: 'counsel', expr: ['nervous', 'smile'], R: 'holdUp', propR: 'phone' }, oldfield: { at: at(CC, 'counsel', -1.0, 0.9), expr: ['smugsmile'], R: 'point' }, reporter: { at: 'aisle', expr: ['grin'], R: 'holdUp', propR: 'telegram' } } },
  { f: 1657, id: 'again', set: 'conad', pl: CC, cams: [BOARD], freeLook: true, cast: { airman: { at: [59, 0, -3.0], expr: ['laugh'], R: 'up' }, airman2: { at: [61.2, 0, -3.0], expr: ['beam'], R: 'point' } } },
  { f: 1720, id: 'norad', set: 'conad', pl: CC, cams: [['table', 'table']], focus: 'vol3', cast: { vol3: { at: 'counsel', expr: ['smile'], R: 'holdUp', propR: 'phone' } } },
  { f: 1884, id: 'today', set: 'conad', pl: CC, cams: [['wide', 'table']], focus: 'vol1', cast: { vol1: { at: 'counsel', expr: ['laugh', 'beam'], R: 'holdUp', propR: 'phone' }, vol2: { at: 'defendant', expr: ['beam'], R: 'holdUp', propR: 'phone' }, vol3: { at: at(CC, 'aisle', 1.2), expr: ['grin'], R: 'holdUp', propR: 'phone' } } },
  { f: 2021, id: 'end', set: 'night', pl: ST, cams: [['low', 'wide']], focus: 'girl', cast: { girl: { at: at(ST, 'doorway', 0.4, 0.4), expr: ['beam'], R: 'holdUp', propR: 'phone', L: 'up' }, mom: { at: at(ST, 'doorway', 1.6, 0.3), expr: ['laugh'] } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const EMPTY_OK = SHOTS.map((s) => s.id).filter((id) => /^(board|again)/.test(id));
export const camAt = K.buildCamera(SEG, [{ f: 704 }, { f: 1038, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { night: { ...K.LIGHT[ST.light], atmo: 'snow', atmoAmt: 0.7, wind: 0.6 }, conad: { ...K.LIGHT[CC.light], sat: 0.95 }, paper: { ...K.LIGHT[PS.light] } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, sm = (a, b) => K.smooth(K.ramp(f, a, b));
  const t = f < 1038 ? 0 : f < 1657 ? sm(1060, 1280) * 0.4 : 0.4 + 0.6 * sm(1660, 1880);
  W.obj.sleighMark = { vis: f >= 1060, x: 60 - 1.6 + 3.2 * t, y: 4.5 + 0.5 - 1.0 * t + 0.1 * Math.sin(f * 0.1) };
  if (f >= 1060 && f < 1120) { W.rings = K.ripple(f, 1062, [58.2, 4.0, -5.5], 2, 10, 0.6).map((r) => ({ ...r, tx: 58.2, ty: 4, tz: 5 })); W.ringColor = '#ff4040'; }
  if (f >= 1450 && f < 1520) { W.puffs = K.burst(f, 1455, [0, 1.8, -2.6], 10, 0.6, 30, 0.07, 0.8); W.puffColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
