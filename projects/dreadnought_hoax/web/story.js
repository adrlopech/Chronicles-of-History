// The Dreadnought hoax (1910). Timed to Raw/voice_tight.wav (66.4 s). Cuts: 930 (Weymouth, on board), 1733 (1915, at sea).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 1992;
const prince = (top, hatCol, beard) => ({ outfit: 'kaftan', top, hat: 'turban', hatCol, moustache: beard, goatee: beard, hair: beard });
const CAST = {
  cole: { outfit: 'suit', top: '#1c1a20', tie: '#f7f4ee', hat: 'tophat', hatCol: '#1c1a20', moustache: '#2b211c', hair: '#2b211c', shoes: '#141218' },
  adrian: { outfit: 'suit', top: '#3a3a42', tie: '#b5243a', hat: 'bowler', hatCol: '#2a2a30', moustache: '#6b4226', goatee: '#6b4226', hair: '#6b4226' },
  virginia: prince('#f2c14e', '#f3ead6', '#1c1a20'), buxton: prince('#7a4fa0', '#e6c25a', '#2b211c'),
  duncan: prince('#3f8f4f', '#b5243a', '#3a2418'), ridley: prince('#d63a32', '#f3ead6', '#1c1a20'),
  admiral: { outfit: 'uniform', hat: 'bicorne', moustache: '#e8e4dc', goatee: '#e8e4dc', hair: '#e8e4dc' },
  officer: { outfit: 'uniform', hat: 'bicorne', hair: '#8a5a32' }, cousin: { outfit: 'uniform', hat: 'bicorne', hair: '#d8b060', moustache: '#d8b060' },
  sailor1: { outfit: 'uniform', hat: 'flatcap', hatCol: '#26304d', hair: '#3a2418' }, sailor2: { outfit: 'uniform', hat: 'flatcap', hatCol: '#26304d', hair: '#b85a2a' },
  clerk: { outfit: 'dress', top: '#2f5f9a', hairStyle: 'bun', hair: '#8a5a32', glasses: 'round' },
  newsboy: { kid: true, outfit: 'tee', top: '#8a7a5a', hat: 'flatcap', hatCol: '#5a4a3a', hair: '#b85a2a' },
};
const SH = K.place('ship', 0, 0), ST = K.place('street', 60, 0, { seed: 8 }), PS = K.place('press', 120, 0), CT = K.place('court', 180, 0);
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz), path = (a, b, f0, f1) => ({ from: a, to: b, f0, f1 });
const royals = (pl, base, f0 = 0, f1 = 0, to = null, o = {}) => Object.fromEntries(['buxton', 'virginia', 'duncan', 'ridley'].map((w, i) => { const off = [i * 1.3, 0, (i % 2) * 0.9];
  const a = K.add3(base, off); return [w, { at: to ? path(a, K.add3(to, off), f0, f1) : a, expr: ['smugsmile', 'smirk', 'smile'], ...o }]; }));
const B = [
  { f: 0, id: 'hook', set: 'deck', pl: SH, cams: [['wide', 'rail']], focus: 'admiral', cast: { admiral: { at: 'mainmast', expr: ['beam', 'smile'], R: 'up' }, sailor1: { at: at(SH, 'railC', 1.6, -0.4), expr: ['stern'], R: 'up', still: true }, ...royals(SH, at(SH, 'bow', 0.4, 0.8), 0, 150, at(SH, 'railC', -4.0, -1.3)) } },
  { f: 156, id: 'fake', set: 'deck', pl: SH, keep: true, cams: [['rail', 'rail']], focus: 'buxton', cast: {} },
  { f: 189, id: 'woolf', set: 'deck', pl: SH, keep: true, cams: [['rail', 'rail']], focus: 'virginia', cast: { virginia: { at: at(SH, 'railC', -3.15, -0.7), expr: ['smirk', 'wink'], R: 'chin' } } },
  { f: 284, id: 'prank', set: 'street', pl: ST, cams: [['wide', 'pavement']], focus: 'cole', cast: { cole: { at: 'pavementC', expr: ['laugh', 'grin'], R: 'point' }, adrian: { at: at(ST, 'pavementC', 1.2), expr: ['laugh'] } } },
  { f: 375, id: 'dare', set: 'street', pl: ST, keep: true, cams: [['close', 'low']], focus: 'officer', cast: { officer: { at: at(ST, 'pavementC', -1.3), expr: ['sly', 'smirk'], R: 'point' }, cole: { at: 'pavementC', expr: ['sly', 'grin'], R: 'thumb' } } },
  { f: 504, id: 'telegram', set: 'office', pl: PS, cams: [['wide', 'press']], focus: 'cole', cast: { clerk: { at: 'desk', expr: ['bored', 'think'], R: 'hold' }, cole: { at: at(PS, 'desk', -1.2, 0.4), expr: ['smugsmile', 'wink'], R: 'holdUp', propR: 'telegram' } } },
  { f: 682, id: 'makeup', set: 'office', pl: PS, cams: [['wide', 'lines']], shotLen: 30, focus: 'virginia', cast: { ...royals(PS, at(PS, 'centre', -1.6, -0.6)) } },
  { f: 766, id: 'official', set: 'office', pl: PS, keep: true, cams: [['wide', 'wide']], focus: 'cole', cast: { cole: { at: at(PS, 'centre', 2.0, 0.4), expr: ['smugsmile'], R: 'hip', L: 'hip' } } },
  { f: 822, id: 'interpreter', set: 'office', pl: PS, keep: true, cams: [['wide', 'desk']], focus: 'adrian', cast: { adrian: { at: at(PS, 'centre', -2.6, 0.6), expr: ['grin', 'smirk'], R: 'point' } } },
  { f: 872, id: 'royals', set: 'office', pl: PS, keep: true, cams: [['wide', 'wide']], cast: {} },
  { f: 930, id: 'weymouth', set: 'deck', pl: SH, cut: true, cams: [['wide', 'low']], focus: 'admiral', cast: { admiral: { at: 'mainmast', expr: ['beam'], R: 'up' }, officer: { at: at(SH, 'railC', 1.0), expr: ['stern'], R: 'up', still: true }, sailor1: { at: at(SH, 'railC', -1.6), expr: ['stern'], R: 'up', still: true }, ...royals(SH, at(SH, 'bow', 0.4, 0.8), 930, 1000, at(SH, 'railC', -4.2, -1.3)), cole: { at: path(at(SH, 'bow', -0.2, 0.3), at(SH, 'railC', -5.0, 0.2), 930, 1000), expr: ['smugsmile'] } } },
  { f: 1009, id: 'anthem', set: 'deck', pl: SH, keep: true, cams: [['rail', 'rail']], focus: 'sailor1', cast: { sailor1: { at: at(SH, 'railC', -1.6), expr: ['nervous', 'shock'], R: 'chin' } } },
  { f: 1070, id: 'zanzibar', set: 'deck', pl: SH, cams: [['rail', 'rail']], focus: 'sailor1', cast: { sailor1: { at: at(SH, 'railC', -1.6), expr: ['grin', 'beam'], R: 'up', L: 'up' }, officer: { at: at(SH, 'railC', 0.4, -1.2), expr: ['beam'], R: 'up', L: 'wave' } } },
  { f: 1139, id: 'tour', set: 'deck', pl: SH, cams: [['wide', 'low'], ['low', 'wide']], focus: 'virginia', cast: { buxton: { at: [-3.6, 0, 2.0], expr: ['smugsmile', 'smirk'], R: 'point' }, virginia: { at: [-2.0, 0, 0.2], expr: ['smirk', 'smile'] }, duncan: { at: [-0.7, 0, 1.8], expr: ['smile', 'smugsmile'], R: 'wave' }, admiral: { at: 'mainmast', expr: ['beam', 'smile'], R: 'up' }, officer: { at: at(SH, 'railR', -1.0, -0.4), expr: ['stern'], R: 'up', still: true } } },
  { f: 1236, id: 'cousin', set: 'deck', pl: SH, cams: [['rail', 'rail']], focus: 'cousin', cast: { cousin: { at: at(SH, 'railC', 1.4, -0.4), expr: ['think', 'smile'], R: 'chin' }, adrian: { at: at(SH, 'railC', -0.4, -0.6), expr: ['nervous', 'smirk'] }, virginia: { at: at(SH, 'railC', -1.8, 0.2), expr: ['nervous'] } } },
  { f: 1396, id: 'nothing', set: 'deck', pl: SH, keep: true, cams: [['wide', 'rail']], focus: 'cousin', cast: { cousin: { at: at(SH, 'railC', 1.4, -0.4), expr: ['beam', 'laugh'], R: 'up' } } },
  { f: 1447, id: 'mats', set: 'deck', pl: SH, cams: [['mast', 'low']], focus: 'buxton', cast: { ...royals(SH, at(SH, 'railC', -2.4, -1.6), 0, 0, null, { pose: 'sit', y: -0.05 }), admiral: { at: 'mainmast', expr: ['think', 'shock'], R: 'chin' } } },
  { f: 1491, id: 'medals', set: 'deck', pl: SH, keep: true, cams: [['rail', 'rail']], focus: 'buxton', cast: { buxton: { at: at(SH, 'mainmast', -1.0, 0.4), expr: ['smugsmile'], R: 'holdUp', propR: 'coin' }, admiral: { at: 'mainmast', expr: ['beam', 'laugh'], R: 'up' } } },
  { f: 1537, id: 'photo', set: 'office', pl: PS, cams: [['wide', 'press']], focus: 'cole', cast: { cole: { at: 'centre', expr: ['laugh', 'smugsmile'], R: 'holdUp', propR: 'envelope' }, newsboy: { at: at(PS, 'stacks', 0.6, 1.0), expr: ['beam', 'laugh'], R: 'up', L: 'holdUp', propL: 'telegram' } } },
  { f: 1612, id: 'arrest', set: 'admiralty', pl: CT, cams: [['wide', 'judge']], focus: 'admiral', cast: { admiral: { at: 'judge', expr: ['angry', 'stern'], R: 'point' }, officer: { at: at(CT, 'defendant', -1.4, 0.6), expr: ['angry'], R: 'point' }, cole: { at: 'defendant', expr: ['smirk'] } } },
  { f: 1660, id: 'nolaw', set: 'admiralty', pl: CT, keep: true, cams: [['table', 'table']], focus: 'cole', cast: { cole: { at: 'defendant', expr: ['smugsmile', 'wink'], R: 'hip', L: 'hip' } } },
  { f: 1733, id: 'ram', set: 'sea', pl: SH, cut: true, cams: [[[[-14, 3.0, 14], [-24, 0.4, 8]], [[-10, 2.6, 12], [-14, 0.2, 6]]], ['low', 'low']], cast: { sailor1: { at: 'bow', expr: ['shock', 'beam'], R: 'point' }, sailor2: { at: at(SH, 'railL', 0.8), expr: ['laugh'], R: 'up' } } },
  { f: 1854, id: 'bunga', set: 'sea', pl: SH, keep: true, cams: [['rail', 'rail']], focus: 'sailor2', cast: { sailor2: { at: at(SH, 'railL', 0.8), expr: ['laugh', 'beam'], R: 'holdUp', propR: 'telegram' } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const camAt = K.buildCamera(SEG, [{ f: 1070 }, { f: 1810, a: 0.04 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { deck: { ...K.LIGHT[SH.light], reflect: -0.85 }, sea: { ...K.LIGHT[SH.light], clouds: 0.7, waves: 1.4, sunI: 1.4 }, street: { ...K.LIGHT[ST.light] }, office: { ...K.LIGHT[PS.light] }, admiralty: { ...K.LIGHT[CT.light] } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, sm = (a, b) => K.smooth(K.ramp(f, a, b));
  W.obj.sub = { vis: f >= 1733, x: -30 + 21 * sm(1733, 1805), y: -0.6 - 2.4 * sm(1812, 1900), rz: 0.35 * sm(1812, 1900) };
  if (f >= 1009 && f < 1139) { W.rings = K.ripple(f, 1012, [1.5, 2.2, 0.8], 3, 12, 1.0).map((r) => ({ ...r, tx: 1.5, ty: 2.2, tz: 8 })); W.ringColor = '#f2c14e'; }
  if (f >= 1805 && f < 1900) { W.puffs = K.burst(f, 1806, [-9.4, 0, 8.6], 12, 1.4, 40, 0.3, 2.0); W.puffColor = '#f4fbff'; }
  if (f >= 1491 && f < 1537) { W.rings = K.ripple(f, 1495, [-1.0, 1.6, 0.4], 2, 8, 0.4); W.ringColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));   // effects were written against the beat plan: follow the real sentence starts
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
