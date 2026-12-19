// Gemini 6A and "Jingle Bells" (December 1965). Timed to Raw/voice_tight.wav (74.5 s).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2236;
const CAST = {
  director: { outfit: 'suit', top: '#f7f4ee', tie: '#2b211c', hair: '#2b211c', glasses: 'round' }, capcom: { outfit: 'suit', top: '#f7f4ee', tie: '#2f4a7a', hair: '#8a5a32' },
  engineer: { outfit: 'overalls', top: '#f7f4ee', hat: 'hardhat', hatCol: '#f7f4ee', hair: '#6b4226' }, tech: { outfit: 'suit', top: '#c8d8e8', tie: '#1c1a20', hairStyle: 'bald', hair: '#9a948a', glasses: 'round' },
  kid: { kid: true, outfit: 'tee', top: '#c8242c', hat: 'beanie', hatCol: '#2f6f3a', hair: '#d8b060' }, mom: { outfit: 'dress', top: '#2f5f9a', hairStyle: 'bun', hair: '#8a5a32' },
};
const MC = K.place('court', 0, 0), PAD = K.place('desert', 60, 0), SP = { at: (v) => v, bounds: null, floor: null };
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz);
const C1 = (p0, l0, p1, l1) => [[p0, l0], [p1, l1]];
const B = [
  { f: 0, id: 'call', set: 'mc', pl: MC, cams: [['wide', 'table']], focus: 'capcom', cast: { capcom: { at: [-1, 0, 1.3], expr: ['think', 'shock'], R: 'holdUp', propR: 'phone' }, director: { at: [1.2, 0, 1.4], expr: ['stern'], R: 'chin' } } },
  { f: 207, id: 'up', set: 'space', pl: SP, cams: [C1([116, 1001.4, 4], [120, 1000, -2], [117.5, 1000.8, 2.5], [120, 1000, -2])], freeLook: true, cast: {} },
  { f: 306, id: 'pad', set: 'pad', pl: PAD, cams: [C1([62, 1.6, 8], [58, 8, -6], [60, 1.4, 6], [58, 9, -6])], freeLook: true, cast: { engineer: { at: [59.6, 0, 1.0], expr: ['think'], R: 'point' } } },
  { f: 403, id: 'boom', set: 'mc', pl: MC, cams: [['table', 'table']], focus: 'director', cast: { director: { at: [1.2, 0, 1.4], expr: ['shock'], R: 'up', L: 'up' }, tech: { at: [-0.8, 0, 1.4], expr: ['nervous'] } } },
  { f: 505, id: 'shutdown', set: 'pad', pl: PAD, cams: [C1([63, 2, 6], [58, 3, -6], [61, 1.5, 4], [58, 2, -6])], freeLook: true, cast: { engineer: { at: [59.6, 0, 1.0], expr: ['shock', 'nervous'], R: 'up' } } },
  { f: 665, id: 'plug', set: 'pad', pl: PAD, cams: [['tent', 'dig']], focus: 'engineer', cast: { engineer: { at: [59.6, 0, 1.0], expr: ['think', 'sly'], R: 'holdUp', propR: 'wrench' } } },
  { f: 730, id: 'launch', set: 'pad', pl: PAD, cams: [C1([70, 1.2, 12], [58, 8, -6], [64, 1.0, 10], [58, 20, -6])], freeLook: true, cast: { engineer: { at: [61.6, 0, 3.2], expr: ['beam', 'laugh'], R: 'up', L: 'up' } } },
  { f: 792, id: 'race', set: 'space', pl: SP, cams: [C1([118, 1002.5, 5], [122, 1000, -2.2], [119.5, 1001.5, 3.5], [122, 1000, -2.2])], freeLook: true, cast: {} },
  { f: 999, id: 'foot', set: 'space', pl: SP, cams: [C1([122.4, 1000.9, 1.2], [122.4, 1000, -2.2], [122.2, 1000.7, 0.4], [122.4, 1000.1, -2.2])], freeLook: true, cast: {} },
  { f: 1063, id: 'houston', set: 'mc', pl: MC, cams: [['wide', 'table']], focus: 'capcom', cast: { capcom: { at: [-1, 0, 1.3], expr: ['smile'], R: 'holdUp', propR: 'phone' }, director: { at: [1.2, 0, 1.4], expr: ['think'] } } },
  { f: 1191, id: 'object', set: 'space', pl: SP, cams: [C1([119, 1000.6, 2], [113, 1005, -28], [118.6, 1000.8, 1.2], [112.5, 1005.5, -29])], freeLook: true, cast: {} },
  { f: 1384, id: 'december', set: 'mc', pl: MC, cams: [['table', 'table']], focus: 'director', cast: { director: { at: [1.2, 0, 1.4], expr: ['think', 'smirk'], R: 'chin' }, capcom: { at: [-1, 0, 1.3], expr: ['shock'], R: 'holdUp', propR: 'phone' } } },
  { f: 1488, id: 'pole', set: 'space', pl: SP, cams: [C1([122.4, 1000.7, 2.2], [112, 1006, -30], [121.8, 1000.9, 1.4], [112, 1005.5, -30])], freeLook: true, cast: {} },
  { f: 1595, id: 'reenter', set: 'mc', pl: MC, cams: [['wide', 'wide']], focus: 'capcom', cast: { capcom: { at: [-1, 0, 1.3], expr: ['nervous', 'grin'], R: 'holdUp', propR: 'phone' }, tech: { at: [2.6, 0, 3.4], expr: ['think'] }, director: { at: [1.2, 0, 1.4], expr: ['smirk'] } } },
  { f: 1689, id: 'jingle', set: 'space', pl: SP, cams: [C1([117.5, 1001, 2.5], [120, 1000.2, -2], [118.5, 1000.6, 1.2], [120, 1000.3, -2])], freeLook: true, cast: {} },
  { f: 1797, id: 'laugh', set: 'mc', pl: MC, cams: [['table', 'wide']], focus: 'director', cast: { director: { at: [1.2, 0, 1.4], expr: ['laugh'], R: 'up', L: 'up' }, capcom: { at: [-1, 0, 1.3], expr: ['laugh', 'beam'], R: 'holdUp', propR: 'phone' }, tech: { at: [2.6, 0, 3.4], expr: ['laugh'], R: 'up' } } },
  { f: 1990, id: 'museum', set: 'museum', pl: MC, cams: [C1([0.9, 1.6, 2.6], [0, 1.0, 0.6], [0.5, 1.4, 2.0], [0, 0.9, 0.6])], cast: { kid: { at: [-0.8, 0, 2.3], expr: ['beam', 'laugh'], R: 'point' }, mom: { at: [1.3, 0, 2.0], expr: ['smile', 'beam'] } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const EMPTY_OK = SHOTS.map((s) => s.id).filter((id) => /^(up|race|foot|object|pole|jingle|pad|shutdown|launch)/.test(id));
export const CHECK_OK = SHOTS.map((s) => s.id).filter((id) => /^(up|race|foot|object|pole|jingle)/.test(id));   // space: no floor, no people
export const camAt = K.buildCamera(SEG, [{ f: 505, a: 0.03 }, { f: 730, a: 0.04 }, { f: 1500, a: 0.02 }, { f: 1560, a: 0.02 }, { f: 1689, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
const SPACE = { ...K.LIGHT.desert, skyTop: '#000000', skyHor: '#000000', fog: '#000000', fogNear: 900, fogFar: 3000, clouds: 0, atmo: null, hfog: 0, hemi: 0.5, sunI: 2.2, el: 20, az: 200, sunDisc: '#fff8e0', sunSize: 0.02, cloudShadow: 0, bloom: 0.8 };
export const LIGHTS = { mc: { ...K.LIGHT[MC.light], sat: 0.95 }, museum: { ...K.LIGHT[MC.light] }, pad: { ...K.LIGHT[PAD.light], atmo: 'dust', atmoAmt: 0.3 }, space: SPACE };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, sm = (a, b) => K.smooth(K.ramp(f, a, b));
  const up = f >= 760 ? 40 * sm(760, 790) ** 2 : 0; W.obj.rocket = { y: 0.4 + up }; W.obj.flame = { y: 0.4 + up, vis: up > 3.6 && f < 792, s: 1 };
  W.obj.g7 = { x: 124 - 0.7 * sm(792, 1000), z: -2.4 };
  W.obj.ufo = { x: 112 + 6 * sm(1191, 1690), y: 1006 - 4 * sm(1191, 1690), vis: f >= 1191 && f < 1689, s: 1 + 0.5 * Math.abs(Math.sin(f * 0.15)) };
  W.obj.museum = { vis: f >= 1990 };
  const sw = (k, s) => s * Math.sin(f * k);
  if (f >= 1191 && f < 1689) { const f0 = f - (f % 20), ux = 112 + 6 * sm(1191, 1690), uy = 1006 - 4 * sm(1191, 1690); W.rings = K.ripple(f, f0, [ux, uy, -30], 2, 14, 1.6).map((r) => ({ ...r, tx: 118, ty: 1001, tz: 2 })); W.ringColor = '#ff5040'; }
  W.obj.g6 = { y: 1000 + sw(0.05, 0.08), rz: sw(0.06, 0.05), rx: sw(0.045, 0.04) };
  W.obj.g7.y = 1000.2 + sw(0.055, 0.08); W.obj.g7.rz = sw(0.07, 0.05);
  const inSpace = (f >= 207 && f < 306) || (f >= 792 && f < 1063) || (f >= 1191 && f < 1384) || (f >= 1488 && f < 1595);
  if (inSpace && !(f >= 1689)) { const f0 = f - (f % 18); W.puffs = K.burst(f, f0, [121.5, 1000.3, -2.1], 6, 0.5, 18, 0.04, 0.2); W.puffColor = '#cfe8ff'; }
  if (f >= 403 && f < 480) { W.puffs = K.burst(f, 405, [55, 24, -40], 16, 4, 50, 1.2, 1.5); W.puffColor = '#ff8a2a'; }
  if (f >= 545 && f < 640) { W.puffs = K.burst(f, 548, [58, 0.6, -6], 14, 1.6, 60, 0.5, 0.6); W.puffColor = '#e8e4dc'; }
  if (f >= 750 && f < 900) { W.puffs = K.burst(f, 752, [58, 0.6, -6], 18, 3.0, 90, 0.8, 0.5); W.puffColor = '#e8e4dc'; }
  if (f >= 1689 && f < 1990) { const f0 = f - (f % 24); W.puffs = K.burst(f, f0, [120.3, 1000.4, -2], 10, 0.8, 24, 0.05, 0.4); W.puffColor = '#f2c14e'; W.rings = K.ripple(f, f0, [120, 1000.2, -2], 2, 10, 0.8).map((r) => ({ ...r, tx: 118, ty: 1000.6, tz: 2 })); W.ringColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
