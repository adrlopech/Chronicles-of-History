// The first Christmas card (1843). Timed to Raw/voice_tight.wav (67.8 s).
import * as K from './storykit.js';
import { WORDS } from './words.js';
export const FPS = 30, TOTAL = 2035;
const CAST = {
  cole: { outfit: 'suit', top: '#2b2f3d', tie: '#c8242c', hair: '#3a2418', moustache: '#3a2418', goatee: '#3a2418' },
  horsley: { outfit: 'kaftan', top: '#6a4a2a', hat: 'beanie', hatCol: '#7a2a24', hair: '#8a5a32', moustache: '#8a5a32' },
  lady: { outfit: 'dress', top: '#2f6f3a', hat: 'bonnet', hatCol: '#e9dcc0', hair: '#8a5a32' }, gent: { outfit: 'suit', top: '#5a3a24', tie: '#f2c14e', hat: 'tophat', hair: '#6b4226' },
  kid: { kid: true, outfit: 'tee', top: '#c8242c', hat: 'beanie', hatCol: '#2f6f3a', hair: '#d8b060' }, postman: { outfit: 'uniform', hat: 'gendarme', hair: '#6b4226', moustache: '#6b4226' },
  matron: { outfit: 'dress', top: '#1c1a20', hat: 'bonnet', hatCol: '#1c1a20', hair: '#9a948a', glasses: 'round' }, printer: { outfit: 'apron', top: '#6a6a72', hat: 'flatcap', hatCol: '#3a3a40', hair: '#6b4226' },
  auctioneer: { outfit: 'suit', top: '#1c1a20', tie: '#f7f4ee', hairStyle: 'bald', hair: '#9a948a', glasses: 'round' }, bidder: { outfit: 'suit', top: '#3f4a3a', tie: '#2f4a7a', hair: '#d8b060' }, bidder2: { outfit: 'dress', top: '#7a2a24', hairStyle: 'bun', hair: '#2b211c' },
};
const OF = K.place('court', 0, 0), ST = K.place('street', 60, 0, { seed: 41 }), PS = K.place('press', 120, 0), MK = K.place('market', 180, 0, { seed: 42 });
const at = (pl, s, dx = 0, dz = 0) => pl.at(s, dx, dz);
const CARD = [[[1.6, 1.7, 2.4], [1.6, 1.6, 0.55]], [[1.6, 1.65, 1.8], [1.6, 1.6, 0.55]]];
const B = [
  { f: 0, id: 'letters', set: 'office', pl: OF, cams: [['table', 'table']], focus: 'cole', cast: { cole: { at: 'counsel', expr: ['nervous', 'shock'], R: 'holdUp', propR: 'envelope', L: 'holdUp', propL: 'envelope' } } },
  { f: 157, id: 'shortcut', set: 'office', pl: OF, keep: true, cams: [['wide', 'table']], focus: 'cole', cast: { cole: { at: 'counsel', expr: ['beam', 'grin'], R: 'up' } } },
  { f: 301, id: 'post', set: 'street', pl: ST, cams: [['wide', 'pavement']], focus: 'postman', cast: { postman: { at: 'pavementC', expr: ['smile'], R: 'holdUp', propR: 'envelope' }, lady: { at: at(ST, 'pavementC', -1.3), expr: ['beam'], R: 'holdUp', propR: 'envelope' }, gent: { at: at(ST, 'pavementC', 1.3), expr: ['grin'], R: 'holdUp', propR: 'envelope' } } },
  { f: 447, id: 'pile', set: 'office', pl: OF, cams: [['table', 'table']], focus: 'cole', cast: { cole: { at: 'counsel', expr: ['shock', 'nervous'], R: 'up', L: 'up' } } },
  { f: 652, id: 'horsley', set: 'office', pl: OF, cams: [['wide', 'table']], focus: 'horsley', cast: { horsley: { at: at(OF, 'counsel', 1.2, 0.8), expr: ['smile', 'think'], R: 'holdUp', propR: 'book' }, cole: { at: at(OF, 'counsel', -0.6, 0.8), expr: ['beam'], R: 'point' } } },
  { f: 901, id: 'card', set: 'office', pl: OF, cams: [CARD], freeLook: true, cast: {} },
  { f: 1251, id: 'print', set: 'print', pl: PS, cams: [['press', 'wide']], focus: 'printer', cast: { printer: { at: 'press', expr: ['grin'], R: 'hold' }, gent: { at: at(PS, 'centre', 1.0), expr: ['beam'], R: 'holdUp', propR: 'coin' }, cole: { at: at(PS, 'centre', -1.0), expr: ['smugsmile'], R: 'holdUp', propR: 'envelope' } } },
  { f: 1387, id: 'happy', set: 'market', pl: MK, cams: [['wide', 'wide']], focus: 'matron', cast: { matron: { at: 'left', expr: ['think', 'stern'], R: 'holdUp', propR: 'envelope' }, kid: { at: at(MK, 'left', 1.2), expr: ['beam'] } } },
  { f: 1449, id: 'wine', set: 'market', pl: MK, keep: true, cams: [['wide', 'fountain']], focus: 'matron', cast: { matron: { at: 'left', expr: ['shock', 'angry'], R: 'point', L: 'holdUp', propL: 'envelope' }, gent: { at: at(MK, 'right', 0, 0.2), expr: ['laugh'], R: 'holdUp', propR: 'flask' } } },
  { f: 1620, id: 'sticks', set: 'street', pl: ST, cams: [['low', 'wide']], focus: 'kid', cast: { kid: { at: 'pavementC', expr: ['laugh', 'beam'], R: 'holdUp', propR: 'envelope', L: 'up' }, lady: { at: at(ST, 'pavementC', -1.3), expr: ['beam'], R: 'holdUp', propR: 'envelope' }, postman: { at: at(ST, 'pavementC', 1.4), expr: ['grin'], R: 'holdUp', propR: 'envelope' } } },
  { f: 1840, id: 'auction', set: 'auction', pl: OF, cams: [['wide', 'judge']], focus: 'auctioneer', cast: { auctioneer: { at: 'judge', expr: ['beam', 'grin'], R: 'holdUp', propR: 'mallet' }, bidder: { at: 'public0', expr: ['shock', 'beam'], R: 'up' }, bidder2: { at: 'public2', expr: ['beam'], R: 'up' } } },
];
const D = K.direct(B, TOTAL, { words: WORDS });
const SEG = D.SEG;
export const SHOTS = K.shotsOf(SEG);
export const shotAt = K.shotFinder(SHOTS);
export const EMPTY_OK = SHOTS.map((s) => s.id).filter((id) => /^card/.test(id));
export const camAt = K.buildCamera(SEG, [{ f: 447, a: 0.02 }, { f: 1449, a: 0.025 }, { f: 1903, a: 0.02 }].map((k) => ({ ...k, f: D.unwarp(k.f) })));
export const dofAt = K.buildDof(SEG, camAt);
export const LIGHTS = { office: { ...K.LIGHT[OF.light] }, auction: { ...K.LIGHT[OF.light], sat: 1.1 }, street: { ...K.LIGHT[ST.light], atmo: 'snow', atmoAmt: 0.4 }, print: { ...K.LIGHT[PS.light] }, market: { ...K.LIGHT[MK.light], atmo: 'snow', atmoAmt: 0.3 } };
export const lightFor = K.buildLightFor(SEG, LIGHTS);
const world0 = (f) => { const W = { obj: {} }, sm = (a, b) => K.smooth(K.ramp(f, a, b));
  W.obj.letters = { sy: f < 447 ? 1 : 1 + 4 * sm(447, 620), vis: f < 901 };
  W.obj.card = { vis: f >= 901 && f < 1251 }; W.obj.easel = { vis: f >= 1840 };
  if (f >= 447 && f < 620) { W.puffs = K.burst(f, 450, [1.6, 2.4, 0.6], 16, 1.0, 50, 0.08, -0.3); W.puffColor = '#f3ead6'; }
  if (f >= 1903 && f < 1990) { W.rings = K.ripple(f, 1905, [-0.6, 1.6, -2.2], 3, 10, 0.8).map((r) => ({ ...r, tx: -0.6, ty: 1.6, tz: 4 })); W.ringColor = '#f2c14e'; }
  return W; };
export const worldAt = (f) => world0(D.warp(f));
export const actorsAt = (f, T) => { const out = [], P = K.cardMaker(T, CAST, out, 1.15, f); for (const a of D.castAt(f)) P(a.who, a.opts, a.pos, a.extra); return out; };
export const fxAt = () => [];
