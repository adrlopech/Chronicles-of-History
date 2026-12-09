import React, { useContext } from 'react';
import { EmphCtx, emphasisAt } from '../emphasis';
import { AgeCtx } from '../series/Portrait';
import { Colors, mix } from './palette';
import { Cloth, Drawn } from './draw';
import { Action, View } from './vocab';
import { Hat, HatShape } from './hats';
import { Hold, Item, ItemShape } from './items';

export type Pose = Action | 'ride';
type Legs = 'stand' | 'walk' | 'sit' | 'kneel' | 'crouch' | 'wide';
type Eyes = 'open' | 'closed' | 'wide' | 'down' | 'up';
type Mouth = 'smile' | 'flat' | 'sad' | 'open' | 'shout';
interface PersonProps extends Drawn {
  c: Colors; hat?: Hat; robe?: string; body?: string; cloak?: string; hold?: Hold; walk?: boolean; cheer?: boolean; scale?: number; face?: boolean;
  /** Which way it is turned: toward us, in profile (facing right, mirrored by the parent) or away from us. When empty the pose picks the natural one. */
  view?: View;
  /** What it is doing, one of the 37 actions of art/vocab.ts (plus `ride`, set by horses and elephants). */
  pose?: Pose;
  /** Sitting figures get a little stool unless this is false. */
  stool?: boolean;
  /** Costume extras: a breastplate colour, a skin tone (0 light .. 3 dark), a forced beard, long hair, a shield on the far arm, the colour of cloth hats. */
  armor?: string; skin?: number; beard?: boolean; female?: boolean; shield?: boolean; hatColor?: string;
  /** Seconds since the shot began (with `delay`, for a companion who reacts a beat later): the figure eases from standing into its action instead of starting mid-gesture. */
  since?: number; delay?: number;
  /** The cut of the clothes: `tunic` (a skirt to mid-thigh: antiquity, the Middle Ages, warriors), `coat` (long tails and lapels: 17th-20th century officers and gentlemen) or plain trousers. */
  cut?: 'tunic' | 'coat';
  /** Who this is, as a number: face, skin, hair and beard come from it, so a character looks the same in every shot (the motion still follows `seed`). */
  ident?: number;
  /** Hair gathered up in a bun instead of falling to the shoulders (ladies of the 18th-20th centuries). */
  updo?: boolean;
}

/** What the armour looks like, from the helmet: Roman plate bands, Viking mail, a knight's plate under a surcoat, samurai lamellar, a pharaoh's collar, a space suit. */
type ArmorKind = 'segmentata' | 'mail' | 'plate' | 'lamellar' | 'collar' | 'suit';
const ARMOR_KIND: Partial<Record<Hat, ArmorKind>> = { crest: 'segmentata', nasal: 'mail', conical: 'mail', greathelm: 'plate', kabuto: 'lamellar', nemes: 'collar', astro: 'suit', mongol: 'lamellar', morion: 'plate', imperial: 'lamellar' };

type XY = [number, number];
interface Spec {
  legs: Legs; drop: number; bend: number; rot: number; lift: number; amp: number; moving: boolean;
  near: XY; far: XY; item?: Item; itemRot: number; itemDy: number; farItem?: 'paper' | 'bow' | 'book';
  eyes: Eyes; mouth: Mouth; brow: [number, number]; tilt: number; shake: number; extra?: 'arrow' | 'stone';
}
/** The side the pose looks best from when nobody asked for a view. */
const SIDE_POSES: Action[] = ['walk', 'run', 'point', 'kneel', 'bow', 'slash', 'stab', 'fall', 'lie', 'crouch', 'carry', 'push', 'dig', 'hammer', 'write', 'throw', 'shoot', 'drink', 'sneak', 'lean', 'watch'];

/** Poses in which the figure keeps carrying its spear, torch or scroll; in the others both hands are busy or the thing would only get in the way. */
const KEEPS_HOLD: Pose[] = ['stand', 'walk', 'run', 'sit', 'ride', 'point', 'shout', 'watch'];

const NOHAIR: Hat[] = ['hood', 'greathelm', 'nemes', 'wig'];

/** The doodle proportions: the head is drawn this much larger than the body was built for (about a third of the figure's height). */
const HEAD = 1.62;
/** How far the head is lifted above the shoulders, so a stick neck shows and the head no longer hides where the arms start. */
const NECK = 9;
/** The one iconic attribute of a character (its hat or headgear, the thing in its hand) is drawn this much larger: the era and the role read at a glance on a phone. */
const ICON = 1.18;
/** Headgear that frames the face (a wig, a hood, the pharaoh's nemes) keeps its size: enlarged, it would cover the eyes in a close shot. */
const FRAMES_FACE: Hat[] = ['wig', 'hood', 'nemes'];
/** The body is drawn this much narrower than it was built (the head keeps its own width), so the head leads like a stick figure's. */
const BODY = 0.64; // the clothes hug the stick: a slim tunic, a narrow coat, a slender robe

/** The face seen from the front: temples, cheekbones, a jaw and a rounded chin (it was a plain ellipse). */
const HY0 = -92;
const FACE = `M-16.5 ${HY0} a16.5 16.5 0 1 0 33 0 a16.5 16.5 0 1 0 -33 0Z`; // a doodle head: a plain circle
/** The face in profile, looking right: skull, brow, nose, lips and chin. */
const PROFILE = `M-16 ${HY0} a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0Z`; // the same circle seen from the side (the nose is drawn on top)

/** The torso: rounded shoulders over the arms, a slight waist, down to the belt line (y = -42). */
const TORSO_FRONT = 'M-15 -80 Q-20 -78 -19 -71 L-15.5 -56 Q-16.5 -48 -15 -42 L15 -42 Q16.5 -48 15.5 -56 L19 -71 Q20 -78 15 -80 Q0 -85 -15 -80Z';
const TORSO_SIDE = 'M-9 -80 Q-13 -76 -11 -64 Q-10 -52 -9 -42 L9 -42 Q11.5 -56 11 -66 Q11 -78 6 -80 Q-2 -83 -9 -80Z';
/** A pattern string of many small marks in one path (mail rings, lamellar lacing), clipped by eye to the chest. */
const mailPath = (side: boolean) => {
  // three bold rows of scallops: the old fine rings turned to mush in a compressed Short
  let d = '';
  const w = side ? 9 : 14;
  for (let r = 0; r < 3; r++) for (let x = -w + (r % 2 ? 3.5 : 0); x <= w - 4; x += 7) { const y = -74 + r * 8; d += `M${x - 3.5} ${y} Q${x} ${y + 5} ${x + 3.5} ${y} `; }
  return d;
};
const lamellarPath = (side: boolean) => {
  let d = '';
  const w = side ? 9 : 14;
  for (let r = 0; r < 3; r++) { const y = -74 + r * 9; d += `M${-w} ${y} H${w} `; for (let x = -w + 4; x < w; x += 7) d += `M${x} ${y} V${y + 9} `; }
  return d;
};

/** A gradient id for a colour (the same colour always gets the same gradient, so two figures in the same cloth share it). */
const gid = (kind: string, col: string) => `${kind}-${col.replace(/[^0-9a-zA-Z]/g, '')}`;

const specFor = (P: Pose, side: boolean, t: number, seed: number, held: Hold): Spec => {
  const hold: Hold = KEEPS_HOLD.includes(P) ? held : 'none';
  const p0 = t * 7 + seed;
  const f = (a: XY, b: XY): XY => (side ? b : a);
  const o = Math.sin(t * 6 + seed), sw = Math.sin(p0);
  const base: Spec = {
    legs: 'stand', drop: 0, bend: 0, rot: 0, lift: 0, amp: 0, moving: false, item: hold === 'none' ? undefined : hold, itemRot: 0, itemDy: 0,
    near: f([21, -52], [6, -52]), far: f([-21, -52], [-6, -52]), eyes: 'open', mouth: 'smile', brow: [0, 0], tilt: 0, shake: 0,
  };
  const m = (x: Partial<Spec>): Spec => ({ ...base, ...x });
  const gripped = hold !== 'none' && hold !== 'shield' && side ? { near: [15, -60] as XY } : {};
  switch (P) {
    case 'walk': return m({ legs: 'walk', moving: true, amp: 1, near: f([21 + sw * 6, -52 + Math.cos(p0) * 3], [6 - sw * 12, -52 + Math.cos(p0) * 3]), far: f([-21 - sw * 6, -52], [-6 + sw * 12, -52]), ...gripped });
    case 'run': return m({ legs: 'walk', moving: true, amp: 1.5, bend: 10, near: f([20 + sw * 8, -60], [10 - sw * 16, -64]), far: f([-20 - sw * 8, -60], [-2 + sw * 16, -64]), mouth: 'open', ...gripped });
    case 'sit': case 'ride': return m({ legs: 'sit', drop: 26, near: f([17, -50], [16, -50]), far: f([-17, -50], [10, -50]) });
    case 'point': return m({ near: f([30, -84 + o * 2], [32, -84 + o * 2]), brow: [0, 0] });
    case 'wave': { const w = keyed(t * 1.5 + seed, SWING) * 7; return m({ near: f([24 + w, -100 - Math.abs(w) * 0.4], [12 + w, -100]) }); }
    case 'cheer': { const l = Math.abs(Math.sin(t * 8 + seed)); return m({ near: f([21, -92 - l * 18], [12, -92 - l * 18]), far: f([-21, -94 - (1 - l) * 12], [6, -94 - (1 - l) * 12]), mouth: 'shout', brow: [-1.5, -1.5] }); }
    case 'kneel': return m({ legs: 'kneel', drop: 20, bend: 6, tilt: 6, near: f([19, -48], [14, -44]), far: f([-19, -48], [6, -44]), mouth: 'flat' });
    case 'bow': return m({ bend: 20, near: f([18, -52], [14, -50]), far: f([-18, -52], [4, -50]), eyes: 'closed', mouth: 'flat' });
    case 'pray': return m({ legs: 'kneel', drop: 20, bend: 10, tilt: 8, near: f([4, -60], [10, -60]), far: f([-4, -60], [8, -60]), eyes: 'closed', mouth: 'flat' });
    case 'salute': return m({ near: f([10, -101], [8, -101]), mouth: 'flat', brow: [0, 1] });
    case 'slash': { const w = keyed(t * 0.8 + seed * 0.1, STRIKE); return m({ legs: 'wide', bend: 6, near: f([20 + w * 8, -88 + w * 16], [10 + w * 16, -86 + w * 18]), far: f([-20, -60], [-8, -60]), item: 'sword', itemRot: 50 + w * 80, mouth: 'shout', brow: [-1.5, 1.8] }); }
    case 'stab': { const w = Math.max(0, keyed(t * 0.65 + seed * 0.1, STRIKE)); return m({ legs: 'wide', near: f([26 + w * 6, -64], [28 + w * 8, -62]), far: f([-20, -60], [-8, -56]), item: 'sword', itemRot: 88, mouth: 'shout', brow: [-1.5, 1.8] }); }
    case 'fall': return m({ rot: -58, near: f([26, -104], [20, -104]), far: f([-26, -100], [-14, -100]), eyes: 'wide', mouth: 'shout', brow: [1, -2], shake: 1 });
    case 'lie': return m({ rot: 90, lift: -13, eyes: 'closed', mouth: 'flat', near: f([19, -46], [8, -46]), far: f([-19, -46], [-8, -46]) });
    case 'crouch': return m({ legs: 'crouch', drop: 24, bend: 6, near: f([18, -40], [14, -38]), far: f([-18, -40], [8, -38]), mouth: 'flat' });
    case 'carry': return m({ legs: 'walk', moving: true, amp: 1, bend: 8, item: 'sack', itemDy: -12, near: f([12, -90], [4, -92]), far: f([-14, -78], [-4, -80]), mouth: 'flat', brow: [-1, 1] });
    case 'push': return m({ legs: 'walk', moving: true, amp: 0.6, bend: 16, near: f([26, -64], [28, -62]), far: f([22, -60], [24, -62]), mouth: 'flat', brow: [-1, 1.8] });
    case 'dig': { const d = keyed(t * 0.65 + seed * 0.1, SWING); return m({ legs: 'wide', bend: 14, item: 'shovel', near: f([20, -44 + d * 6], [16, -38 + d * 6]), far: f([12, -50], [8, -48 + d * 4]), mouth: 'flat', brow: [-1, 1.5] }); }
    case 'hammer': { const h = keyed(t * 0.8 + seed * 0.1, STRIKE); return m({ legs: 'wide', near: f([18, -96 + Math.max(0, h) * 34], [16, -96 + Math.max(0, h) * 34]), far: f([-16, -58], [-6, -58]), item: 'hammer', itemRot: -35 + Math.max(0, h) * 105, mouth: 'flat', brow: [-1, 1.5] }); }
    case 'write': return m({ legs: 'sit', drop: 26, bend: 14, near: f([18, -44], [20, -44 + o]), far: f([-12, -44], [12, -42]), item: 'quill', farItem: 'paper', eyes: 'down', mouth: 'flat' });
    case 'read': return m({ bend: 6, near: f([10, -62], [12, -62]), far: f([-10, -62], [8, -62]), farItem: 'book', eyes: 'down', mouth: 'flat' });
    case 'think': return m({ tilt: 8, near: f([8, -84], [10, -82]), far: f([-4, -58], [2, -58]), eyes: 'up', mouth: 'flat', brow: [1, -1.5] });
    case 'shout': return m({ tilt: -8, bend: -4, near: f([14, -90], [14, -90]), mouth: 'shout', brow: [-1, 1.5] });
    case 'plead': return m({ legs: 'kneel', drop: 20, near: f([22, -70], [26, -72]), far: f([-22, -70], [18, -70]), mouth: 'sad', brow: [1.5, -2.2], eyes: 'up' });
    case 'threaten': return m({ near: f([22, -102 + o * 3], [20, -100 + o * 3]), far: f([-16, -58], [-6, -58]), mouth: 'shout', brow: [-1.5, 2], shake: 0.6 });
    case 'shrug': return m({ tilt: 7, near: f([27, -62], [18, -60]), far: f([-27, -62], [10, -60]), mouth: 'flat', lift: 0 });
    case 'lift': return m({ near: f([14, -112], [10, -112]), far: f([-14, -110], [2, -110]), item: hold === 'none' ? 'trophy' : hold, mouth: 'shout', brow: [-1.5, -1.5] });
    case 'throw': return m({ legs: 'wide', bend: -6, near: f([-14 + ease01((t * 2.2 + seed * 0.3) % 1) * 44, -96 + ease01((t * 2.2 + seed * 0.3) % 1) * 16], [-14 + ease01((t * 2.2 + seed * 0.3) % 1) * 44, -96 + ease01((t * 2.2 + seed * 0.3) % 1) * 16]), far: f([-20, -66], [-4, -66]), item: (t * 2.2 + seed * 0.3) % 1 < 0.62 ? 'stone' : undefined, extra: 'stone', mouth: 'shout', brow: [-1, 1.5] });
    case 'shoot': return m({ legs: 'wide', near: f([8, -76], [2, -76]), far: f([30, -76], [30, -76]), farItem: 'bow', extra: 'arrow', mouth: 'flat', brow: [-1, 1.5] });
    case 'drink': return m({ tilt: -10, near: f([10, -88], [11, -86]), far: f([-16, -56], [-6, -56]), item: 'cup', eyes: 'closed' });
    case 'dance': return m({ legs: 'walk', amp: 0.8, moving: true, rot: Math.sin(t * 6 + seed) * 4, tilt: Math.sin(t * 6 + seed) * 8, near: f([26, -96 + o * 10], [14, -96 + o * 10]), far: f([-26, -96 - o * 10], [0, -96 - o * 10]), mouth: 'shout', brow: [-1, -1] });
    case 'sneak': return m({ legs: 'walk', amp: 0.5, moving: true, drop: 10, bend: 12, near: f([16, -48], [16, -46]), far: f([-14, -50], [6, -50]), mouth: 'flat', brow: [-1, 1.5] });
    case 'surrender': return m({ near: f([16, -106], [12, -106]), far: f([-16, -106], [4, -106]), eyes: 'wide', mouth: 'open', brow: [1, -2], shake: 0.6 });
    case 'cower': return m({ legs: 'crouch', drop: 24, bend: 8, near: f([10, -100], [16, -92]), far: f([-10, -100], [8, -92]), eyes: 'closed', mouth: 'sad', brow: [1.5, -2.2], shake: 1.2 });
    case 'lean': return m({ bend: 8, near: f([20, -56], [18, -58]), far: f([-14, -52], [-6, -52]), item: 'spear', itemDy: -14, mouth: 'flat' });
    case 'watch': return m({ bend: 6, tilt: -6, near: f([14, -100], [14, -98]), far: f([-14, -54], [-6, -54]), mouth: 'flat', brow: [-1, 0] });
    default: return base;
  }
};
/** Between two poses: positions and angles glide, the discrete parts (legs, held thing, face) switch half-way. */
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerpXY = (a: XY, b: XY, u: number): XY => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
const blendSpec = (A: Spec, B: Spec, u: number): Spec => ({
  ...(u < 0.5 ? A : B),
  drop: lerp(A.drop, B.drop, u), bend: lerp(A.bend, B.bend, u), rot: lerp(A.rot, B.rot, u), lift: lerp(A.lift, B.lift, u), amp: lerp(A.amp, B.amp, u),
  itemRot: lerp(A.itemRot, B.itemRot, u), itemDy: lerp(A.itemDy, B.itemDy, u), tilt: lerp(A.tilt, B.tilt, u), shake: B.shake * u,
  near: lerpXY(A.near, B.near, u), far: lerpXY(A.far, B.far, u), brow: lerpXY(A.brow, B.brow, u),
  item: u < 0.35 ? A.item : B.item, extra: u < 0.9 ? undefined : B.extra,
});
/** A keyed cycle, as an animator times it: `keys` are [phase, value] key poses over one cycle (phase 0..1, the last back at the first value); the in-betweens ease in and out, two equal keys are a hold. */
const keyed = (x: number, keys: [number, number][]) => {
  const u = ((x % 1) + 1) % 1;
  let i = 0;
  while (i < keys.length - 2 && u >= keys[i + 1][0]) i++;
  const [p0, v0] = keys[i], [p1, v1] = keys[i + 1];
  const w = Math.max(0, Math.min(1, (u - p0) / Math.max(1e-6, p1 - p0)));
  return v0 + (v1 - v0) * w * w * (3 - 2 * w);
};
/** A strike: a slow wind-up, a held top, a fast hit, a held impact, a small rebound (-1 raised, 1 impact). */
const STRIKE: [number, number][] = [[0, 1], [0.12, 0.85], [0.5, -1], [0.66, -1.05], [0.74, 1.08], [0.8, 0.96], [0.9, 1], [1, 1]];
/** A wave or a dig: out and back with a soft hold at each end. */
const SWING: [number, number][] = [[0, -1], [0.1, -1], [0.5, 1], [0.6, 1], [1, -1]];
const easeInOut = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const ease01 = (x: number) => (x < 0.6 ? (x / 0.6) * 0.25 : 0.25 + ((x - 0.6) / 0.4) * 0.75);

/** One figure in the flat storybook style, 112 px tall with its feet at the origin. It can face us, turn to the side or show its back, and it can do any of the 37 actions of art/vocab.ts: stand, walk, run, sit, kneel, bow, pray, fight, fall, lie, dig, hammer, write, read, think, shout, dance, shoot and more. It breathes, blinks and talks; cloaks and flames move. */
export const Person: React.FC<PersonProps> = ({ c, t, seed, hat = 'none', robe, body, cloak, hold = 'none', walk = false, cheer = false, scale = 1, face = true, view, pose, stool = true, armor, skin: skinIdx, beard: beardProp, female = false, shield = false, hatColor, since, delay = 0, cut, ident, updo = false }) => {
  const P: Pose = pose ?? (cheer ? 'cheer' : walk ? 'walk' : 'stand');
  const V: View = view ?? (P === 'ride' || (SIDE_POSES as string[]).includes(P) ? 'side' : 'front');
  const side = V === 'side', back = V === 'back';
  const target = specFor(P, side, t, seed, hold);
  const a0 = since === undefined || P === 'stand' ? 9 : since - delay; // seconds since the action began
  // anticipation and overshoot: the figure first dips (0.15 s), then swings into the pose past it and settles back, as a hand animator times it
  const xo = Math.max(0, Math.min(1, (a0 - 0.12) / 0.45)), c1 = 1.5;
  const into = a0 >= 0.57 ? 1 : a0 < 0.12 ? 0 : 1 + (c1 + 1) * Math.pow(xo - 1, 3) + c1 * Math.pow(xo - 1, 2);
  const armorKind: ArmorKind = ARMOR_KIND[hat] ?? 'plate';
  const S0 = into === 1 ? target : blendSpec(specFor('stand', side, t, seed, hold), target, into);
  // the narration's beats: on a key word the figure reacts (a beat late, each on its own delay, on twos): raised brows, wide eyes and an open mouth on a gold word,
  // a worried frown and a sad mouth on a red one; the head tilts and dips and the body gives a small jolt
  const emph = useContext(EmphCtx);
  const react = emphasisAt(emph.beats, Math.floor(emph.frame / 2) * 2 - 2 - (Math.floor(seed * 7) % 3) * 2);
  const ee = react.e * (P === 'lie' || P === 'fall' ? 0.3 : 1);
  const strong = ee > 0.45;
  const S: Spec = !ee ? S0 : {
    ...S0,
    brow: react.tone === 'red' ? [S0.brow[0] + (1.5 - S0.brow[0]) * ee, S0.brow[1] + (-1.6 - S0.brow[1]) * ee] : [S0.brow[0] - 1.2 * ee, S0.brow[1] - 1.2 * ee],
    eyes: strong && S0.eyes === 'open' && react.tone === 'gold' ? 'wide' : S0.eyes,
    mouth: strong && (S0.mouth === 'smile' || S0.mouth === 'flat') ? (react.tone === 'red' ? 'sad' : 'open') : S0.mouth,
    tilt: S0.tilt + ee * 7 * (Math.floor(seed * 3) % 2 ? 1 : -1),
  };
  const p = t * (P === 'run' ? 11 : P === 'push' || P === 'sneak' ? 5 : P === 'dance' ? 6 : 7) + seed;
  const sw = S.moving ? Math.sin(p) * S.amp : 0;
  const cheering = P === 'cheer' || P === 'lift' || P === 'dance';
  const bob = S.moving ? -Math.abs(Math.sin(p)) * (P === 'run' ? 6 : 4) * Math.min(1, S.amp + 0.3) : -Math.sin(t * 2 + seed) * 1.2 - (cheering ? Math.abs(Math.sin(t * 6 + seed)) * 10 : 0);
  const antic = a0 < 0.12 ? -Math.sin((a0 / 0.12) * Math.PI * 0.5) * 0.07 : a0 < 0.5 ? Math.sin(((a0 - 0.12) / 0.38) * Math.PI) * 0.05 - (a0 < 0.2 ? (1 - (a0 - 0.12) / 0.08) * 0.07 : 0) : 0;
  const sq = 1 + antic + ee * 0.035 * Math.sin(Math.min(1, ee) * Math.PI)
    + (S.moving ? -0.035 * Math.min(1, S.amp) * Math.cos(2 * p) : 0.012 * Math.sin(t * 2 + seed)) // contact squash in the walk; breathing at rest
    + (cheering ? 0.06 * Math.abs(Math.sin(t * 6 + seed)) - 0.02 : 0); // stretched at the top of a jump
  const sqx = 1 + (1 - sq) * 0.7; // the volume is kept: what is squashed widens
  const lag = S.moving ? Math.sin(p - 0.9) * 2.4 * Math.min(1, S.amp) : (a0 < 0.6 ? -antic * 40 : 0); // the head follows the body a beat late
  const jit = S.shake ? (Math.sin(t * 22 + seed) * 0.7 + Math.sin(t * 13 + seed * 2) * 0.3) * S.shake : 0; // a tremble, not a buzz
  const cloth = body ?? c.mid;
  const dark = mix(cloth, c.shadow, 0.35);
  const ol = mix(c.shadow, cloth, 0.3);
  const id = ident ?? seed; // the look of the face; `seed` only drives the motion
  const k = Math.floor(id * 13) % 4;
  const tones = [mix(c.skin, c.light, 0.2), c.skin, mix(c.skin, c.shadow, 0.28), mix(c.skin, c.shadow, 0.5)];
  const skin0 = skinIdx !== undefined ? tones[Math.max(0, Math.min(3, skinIdx))] : mix(c.skin, k % 2 ? c.shadow : c.light, [0, 0.14, 0.08, 0.2][k] * 0.8);
  // skin in the family of The Chronicler's (#E3B282), each person still a shade of their own and the era's light on it
  const skin = mix(skin0, ['#EEC79A', '#E3B282', '#D49C6A', '#BF8758'][skinIdx !== undefined ? Math.max(0, Math.min(3, skinIdx)) : k], 0.8);
  const skinD = mix(skin, '#8A5A2A', 0.36);
  const hair0 = [mix(c.shadow, '#4a2c1a', 0.45), mix(c.shadow, c.gold, 0.35), mix(c.shadow, c.light, 0.5), mix(c.shadow, c.accent, 0.3)][(k + 1) % 4]; // the darkest is a deep warm brown, never a black blot
  const age = useContext(AgeCtx); // a life in dates: the hero greys with age
  const hair = age === 'old' ? mix(hair0, '#E8E2D6', 0.78) : hair0;
  const beard = female || hat === 'greathelm' || age === 'young' ? false : beardProp ?? ((k === 0 || k === 3) && hat !== 'crown' ? true : hat === 'crown');
  const blinking = ((t + id * 1.7) % 2.7 + 2.7) % 2.7 < 0.12; // a blink every 2.7 s, each character on its own beat
  const eyes: Eyes = S.eyes === 'open' && blinking ? 'closed' : S.eyes;
  const talk = Math.max(0, Math.sin(t * 7.5 + seed * 3) * 0.7 + Math.sin(t * 11 + seed) * 0.3) * (S.moving ? 0 : 1);
  const mouth: Mouth = S.mouth === 'smile' && talk > 0.25 ? 'open' : S.mouth === 'flat' && talk > 0.5 ? 'open' : S.mouth;
  const jaw = 0.55 + talk * 0.75; // the open mouth follows the syllables instead of snapping open and shut
  const gaze = 0.9 * Math.tanh(3 * Math.sin(t * 0.55 + seed * 2)); // the eyes glance around, smoothly
  const HY = -92;
  const drop = S.drop;
  const hip = -44 + drop;
  const sh = side ? 3 : 13;
  // the hands reach out past the slim body, so the stick arms read clearly
  const REACH = 1.75;
  const [nearX, nearY] = [S.near[0] * REACH, S.near[1]], [farX, farY] = [S.far[0] * REACH, S.far[1]];
  // an arm with an elbow: a soft bend toward the outside and down, straight only at full reach
  const sleeve = (x1: number, y1: number, x2: number, y2: number, col: string) => {
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
    const bendBy = Math.min(9, Math.sqrt(Math.max(0, 23 * 23 - (d / 2) ** 2)));
    let nx = -dy / d, ny = dx / d;
    const out = side ? -0.4 : Math.sign(x1) || 1;
    if (nx * out + ny * 0.6 < 0) { nx = -nx; ny = -ny; }
    const ex = x1 + dx / 2 + nx * bendBy * 2, ey = y1 + dy / 2 + ny * bendBy * 2;
    const ux = x2 - ex, uy = y2 - ey, ul = Math.hypot(ux, uy) || 1;
    
    return (
      <g>
        <path d={`M${x1} ${y1} Q${ex} ${ey} ${x2} ${y2}`} stroke="#24160d" strokeWidth={3.6} strokeLinecap="round" fill="none" />
        <path d={`M${x1} ${y1} L${0.25 * x1 + 0.5 * ex + 0.25 * x2} ${0.25 * y1 + 0.5 * ey + 0.25 * y2}`} stroke={col} strokeWidth={side ? 6 : 6.6} strokeLinecap="round" fill="none" />
      </g>
    );
  };
  // a hand with a thumb, not a ball
  const hand = (x: number, y: number, upright = false) => (
    <g transform={`translate(${x} ${y}) scale(${upright ? 1 : 1 / BODY} 1)`}>
      <ellipse cx={0} cy={0} rx={3.4} ry={3.7} fill={skin} stroke="#24160d" strokeWidth={1.3} />
      <ellipse cx={2.7} cy={-2} rx={1.45} ry={2.1} transform="rotate(32 2.7 -2)" fill={skin} stroke="#24160d" strokeWidth={1.1} />
      <path d="M-1.8 1.4 Q0 2.6 1.8 1.4" stroke={skinD} strokeWidth={0.6} fill="none" />
    </g>
  );
  const boot = mix(c.shadow, '#000000', 0.3);
  const rb = drop > 0 ? -drop : 0; // robe hem rises with the body so it still ends at the ground
  // a leather boot: a shaft up the shin, a shaped foot, a darker sole (it used to be a black ellipse)
  const leather = mix(mix('#5a3a24', cloth, 0.15), c.shadow, 0.2);
  const sole = mix(leather, boot, 0.6);
  const foot = (x: number, y = -1.5, rx = 8) => <g><ellipse cx={side ? x - rx * 0.2 : x} cy={y} rx={rx * 0.62} ry={2.7} fill={sole} stroke="#24160d" strokeWidth={1.1} /><ellipse cx={(side ? x - rx * 0.2 : x) - rx * 0.15} cy={y - 1} rx={rx * 0.22} ry={0.7} fill="#FFF4D8" opacity={0.35} /></g>;
  const L = (d: string, col: string) => <g><path d={d} stroke="#24160d" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" /><path d={d} stroke={col} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={cut === 'tunic' ? '0 400' : undefined} opacity={cut === 'tunic' ? 0 : 1} /></g>;
  const legs = (() => {
    if (robe) return null;
    switch (S.legs) {
      case 'sit': return side ? (<>{L('M-2 -20 L20 -22 L21 -4', dark)}{foot(26, -1.5, 9)}{L('M2 -20 L23 -18 L25 -4', cloth)}</>) : (<>{L('M-6 -20 L-11 -6', dark)}{L('M6 -20 L11 -6', cloth)}{foot(-11, -2, 8)}{foot(11, -2, 8)}</>);
      case 'kneel': return side ? (<>{L(`M2 ${hip} L16 -22 L16 -4`, dark)}{foot(21, -1.5, 8)}{L(`M-2 ${hip} L2 -4 L-18 -4`, cloth)}{foot(-24, -2, 7)}</>) : (<>{L(`M-5 ${hip} L-9 -5`, dark)}{L(`M5 ${hip} L9 -5`, cloth)}{foot(-11, -2, 8)}{foot(11, -2, 8)}</>);
      case 'crouch': return side ? (<>{L(`M-3 ${hip} L12 -26 L4 -4`, dark)}{foot(9, -1.5, 8)}{L(`M1 ${hip} L16 -26 L10 -4`, cloth)}{foot(15, -1.5, 8)}</>) : (<>{L(`M-5 ${hip} L-16 -22 L-9 -4`, dark)}{L(`M5 ${hip} L16 -22 L9 -4`, cloth)}{foot(-10, -2, 8)}{foot(10, -2, 8)}</>);
      case 'wide': return side ? (<>{L(`M-1 ${hip} L-8 -24 L-18 -4`, dark)}{foot(-14, -1.5, 8)}{L(`M1 ${hip} L14 -26 L18 -4`, cloth)}{foot(23, -1.5, 8)}</>) : (<>{L(`M-5 ${hip} L-15 -4`, dark)}{L(`M5 ${hip} L15 -4`, cloth)}{foot(-17, -1.5, 8)}{foot(17, -1.5, 8)}</>);
      case 'walk': return side ? (<>{L(`M-1 ${hip} L${-sw * 12 - 1} ${hip / 2 - 2} L${-sw * 15 - 2} -4`, dark)}{foot(-sw * 15 + 3, -1.5, 9)}{L(`M1 ${hip} L${sw * 12 + 1} ${hip / 2 - 2} L${sw * 15 + 2} -4`, cloth)}{foot(sw * 15 + 7, -1.5, 9)}</>) : (<>{L(`M-5 ${hip} L${-sw * 8 - 6} -4`, dark)}{L(`M5 ${hip} L${sw * 8 + 6} -4`, cloth)}{foot(-sw * 8 - 7)}{foot(sw * 8 + 7)}</>);
      default: return side ? (<>{L(`M-1 ${hip} L-1 -4`, dark)}{foot(3, -1.5, 9)}{L(`M1 ${hip} L1 -4`, cloth)}{foot(5, -1.5, 9)}</>) : (<>{L(`M-5 ${hip} L-6 -4`, dark)}{L(`M5 ${hip} L6 -4`, cloth)}{foot(-7)}{foot(7)}</>);
    }
  })();
  const seat = S.legs === 'sit' && P !== 'ride' && stool && <g><rect x={-18} y={-22} width={36} height={7} rx={2} fill={mix(c.near, c.shadow, 0.2)} stroke={ol} strokeWidth={1} /><path d="M-13 -15 L-15 0 M13 -15 L15 0" stroke={ol} strokeWidth={3.5} strokeLinecap="round" /></g>;
  // ---- face parts
  const INK = '#24160d';
  // brows: one thick stroke each, tilted twice as far as before, so anger, fear and surprise read from across the room
  const lift = S.brow[1] > 0.8 ? 0 : -talk * 1.4; // the brows rise on the stressed syllables (not when frowning)
  const browCol = mix(hair, INK, 0.5);
  const browF = (sx: 1 | -1) => <path d={`M${sx * 10.5} ${HY - 7.5 + S.brow[0] * 2 + lift} Q${sx * 6.5} ${HY - 10.6 + (S.brow[0] + S.brow[1]) + lift} ${sx * 2.4} ${HY - 8 + S.brow[1] * 2 + lift}`} stroke={browCol} strokeWidth={age === 'old' ? 3.4 : 2.8} strokeLinecap="round" fill="none" />;
  const ol2 = mix(skinD, c.shadow, 0.45); // the outline of face and ears
  const hairStyle = updo ? 2 : Math.floor(id * 7 + 2) % 4; // crop, curls, swept, long
  const beardStyle = Math.floor(id * 5 + 1) % 3; // full, short, long
  const aged = age === 'old'; // deep wrinkles only on the old: the faces stay as clean as The Chronicler's
  const lined = aged || (k === 3 && !female); // a few fine lines of a hard life
  // doodle eyes: a tall ink dot with a catch-light; wide = a ring with a small pupil; closed = a curve; they look down, up and around
  const iris = ['#6B4423', '#8A5A2A', '#4A3020', '#7A6030'][Math.floor(id * 17) % 4]; // warm browns and hazels
  const tired = ['dig', 'carry', 'push', 'hammer', 'cower'].includes(P) || age === 'old'; // bags under the eyes
  const eyeF = (cx: number, _small = false) => {
    const dy = eyes === 'down' ? 1.4 : eyes === 'up' ? -1.6 : 0;
    if (eyes === 'closed') return <path d={`M${cx - 3.2} ${HY + 0.5} Q${cx} ${HY + 3} ${cx + 3.2} ${HY + 0.5}`} stroke={INK} strokeWidth={1.9} fill="none" strokeLinecap="round" />;
    // a full eye, as The Chronicler's: the white, a warm iris, the pupil, a catch-light and a heavier upper lid
    const wide = eyes === 'wide';
    const rx = wide ? 4.1 : 3.5, ry = wide ? 4.6 : 3.9, ir = wide ? 1.75 : 2.25, gx = gaze * (wide ? 0.9 : 1.05);
    return (
      <>
        <ellipse cx={cx} cy={HY} rx={rx} ry={ry} fill="#FFFAF0" stroke={INK} strokeWidth={1.1} />
        <circle cx={cx + gx} cy={HY + 0.4 + dy} r={ir} fill={iris} />
        <circle cx={cx + gx} cy={HY + 0.4 + dy} r={ir * 0.5} fill={INK} />
        <circle cx={cx + gx + 0.8} cy={HY - 0.6 + dy} r={0.75} fill="#fff" />
        <path d={`M${cx - rx} ${HY - 0.2} Q${cx} ${HY - ry - 1.4} ${cx + rx} ${HY - 0.2}`} stroke={INK} strokeWidth={1.9} fill="none" strokeLinecap="round" />
        {tired && <path d={`M${cx - rx * 0.8} ${HY + ry + 0.8} Q${cx} ${HY + ry + 2} ${cx + rx * 0.8} ${HY + ry + 0.8}`} stroke={skinD} strokeWidth={0.8} fill="none" />}
      </>
    );
  };
  // big cartoon mouths: a wide grin, a D-shaped open mouth with a tongue, a shout, a frown, a flat line
  const mouthAt = (x: number, w: number) => {
    const lip = '#6a2418';
    switch (mouth) {
      case 'open': return <path d={`M${x - w} ${HY + 8.5} Q${x} ${HY + 9.5} ${x + w} ${HY + 8.5} Q${x + w * 0.8} ${HY + 8.5 + 6 * jaw} ${x} ${HY + 9 + 6.5 * jaw} Q${x - w * 0.8} ${HY + 8.5 + 6 * jaw} ${x - w} ${HY + 8.5}Z`} fill={lip} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />;
      case 'shout': return <><ellipse cx={x} cy={HY + 11.5} rx={w * 0.85} ry={5.6} fill={lip} stroke={INK} strokeWidth={1.4} /><ellipse cx={x} cy={HY + 14.2} rx={w * 0.5} ry={2} fill="#c0554a" /><path d={`M${x - w * 0.55} ${HY + 7.6} Q${x} ${HY + 6.9} ${x + w * 0.55} ${HY + 7.6}`} stroke="#fffaf0" strokeWidth={2.2} strokeLinecap="round" fill="none" /></>;
      case 'flat': return <path d={`M${x - w * 0.7} ${HY + 10} L${x + w * 0.7} ${HY + 10}`} stroke={INK} strokeWidth={1.9} strokeLinecap="round" />;
      case 'sad': return <path d={`M${x - w * 0.8} ${HY + 13} Q${x} ${HY + 7.5} ${x + w * 0.8} ${HY + 13}`} stroke={INK} strokeWidth={1.9} fill="none" strokeLinecap="round" />;
      default: return <path d={`M${x - w} ${HY + 8} Q${x} ${HY + 16} ${x + w} ${HY + 8}`} stroke={INK} strokeWidth={1.9} fill="none" strokeLinecap="round" />;
    }
  };
  const mouthF = () => mouthAt(0, 6.5);
  const feature = Math.floor(id * 11 + 3) % 6; // 0 none, 1 glasses, 2 freckles, 3 moustache, 4 button nose, 5 eyelashes (women) or bushy brows
  const featureF = (side: boolean) => {
    const ex = side ? [8] : [-6.2, 6.2];
    switch (feature) {
      case 1: return <g>{ex.map((x) => <circle key={x} cx={x} cy={HY} r={4.8} fill="none" stroke={INK} strokeWidth={1.3} />)}{side ? <path d={`M3.2 ${HY - 0.5} L-10 ${HY - 2}`} stroke={INK} strokeWidth={1.1} /> : <path d={`M-1.4 ${HY - 0.4} Q0 ${HY - 1.6} 1.4 ${HY - 0.4}`} stroke={INK} strokeWidth={1.2} fill="none" />}</g>;
      case 2: return <g fill="#9a5a34">{(side ? [[4, 5], [6, 7.5], [2.5, 7.2]] : [[-11, 4.5], [-9, 6.5], [-12.5, 7], [11, 4.5], [9, 6.5], [12.5, 7]]).map(([x, y], n) => <circle key={n} cx={x} cy={HY + y} r={0.65} />)}</g>;
      case 3: return female || beard ? null : <path d={side ? `M4 ${HY + 6.5} Q9 ${HY + 4} 14 ${HY + 6.5} Q9 ${HY + 8.3} 4 ${HY + 6.5}Z` : `M-7 ${HY + 7} Q-3.5 ${HY + 3.6} 0 ${HY + 5.8} Q3.5 ${HY + 3.6} 7 ${HY + 7} Q3.5 ${HY + 8.6} 0 ${HY + 7.2} Q-3.5 ${HY + 8.6} -7 ${HY + 7}Z`} fill={hair} stroke={INK} strokeWidth={0.8} />;
      case 4: return female ? <circle cx={side ? 9 : 5.5} cy={HY + 7.5} r={0.7} fill={INK} /> : <path d={side ? `M6 ${HY + 1} L10 ${HY + 7} M6.5 ${HY + 3.5} L8.5 ${HY + 2.8} M7.5 ${HY + 5.2} L9.5 ${HY + 4.5}` : `M-12 ${HY + 1} L-8.5 ${HY + 7.5} M-11.5 ${HY + 3.6} L-9.5 ${HY + 2.9} M-10.6 ${HY + 5.4} L-8.6 ${HY + 4.7}`} stroke={mix(skinD, '#8E2A1C', 0.4)} strokeWidth={0.8} strokeLinecap="round" />;
      case 5: return female ? <g stroke={INK} strokeWidth={1.1} strokeLinecap="round">{ex.map((x) => <path key={x} d={`M${x + 1.8} ${HY - 2.6} L${x + 3.6} ${HY - 4.2} M${x - 0.4} ${HY - 3.2} L${x + 0.6} ${HY - 5.2}`} />)}</g> : <g stroke={INK} strokeWidth={3.2} strokeLinecap="round">{(side ? [1] : [-1, 1]).map((sx) => <path key={sx} d={side ? `M4 ${HY - 8.5 + lift} L12.5 ${HY - 8 + lift}` : `M${sx * 10} ${HY - 8 + lift} L${sx * 2.6} ${HY - 8.8 + lift}`} />)}</g>;
      default: return null;
    }
  };
  // hand-drawn comic marks for the feeling of the moment: sweat, tears, surprise, anger, joy, thought, sleep
  const fx = () => {
    const marks: React.ReactNode[] = [];
    const drop = (x: number, y: number, r: number, key: string) => <path key={key} d={`M${x} ${y - r * 1.8} Q${x + r} ${y - r * 0.2} ${x} ${y + r} Q${x - r} ${y - r * 0.2} ${x} ${y - r * 1.8}Z`} fill="#FFF6E2" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />;
    const cyc = (speed: number, off = 0) => ((t * speed + seed * 0.37 + off) % 1 + 1) % 1;
    if (['cower', 'surrender', 'push', 'dig', 'carry', 'run', 'hammer', 'sneak'].includes(P)) {
      const u = cyc(0.9);
      marks.push(<g key="sweat" opacity={u < 0.85 ? 1 : (1 - u) / 0.15}>{drop(side ? -14 : 18, HY - 9 + u * 7, 2.6, 'a')}{!side && drop(-19, HY - 2 + cyc(0.9, 0.5) * 7, 2, 'b')}</g>);
    }
    if (S.mouth === 'sad' && eyes !== 'closed') {
      const u = cyc(0.7);
      marks.push(<g key="tears" opacity={u < 0.8 ? 1 : (1 - u) / 0.2}>{side ? drop(8, HY + 5 + u * 8, 1.7, 'c') : <>{drop(-6.2, HY + 5 + u * 8, 1.7, 'c')}{drop(6.2, HY + 5 + cyc(0.7, 0.45) * 8, 1.7, 'd')}</>}</g>);
    }
    if (P === 'fall' || (eyes === 'wide' && P !== 'cheer')) {
      const k = 0.7 + 0.3 * Math.abs(Math.sin(t * 9 + seed));
      marks.push(<path key="surprise" d={[-125, -90, -55].map((a) => { const r = (a * Math.PI) / 180; return `M${Math.cos(r) * 21} ${HY + Math.sin(r) * 21} L${Math.cos(r) * (21 + 7 * k)} ${HY + Math.sin(r) * (21 + 7 * k)}`; }).join(' ')} stroke={INK} strokeWidth={2} strokeLinecap="round" />);
    }
    if (S.mouth === 'shout' && S.brow[1] >= 1.5 && !cheering) {
      const k = 0.85 + 0.15 * Math.sin(t * 10 + seed);
      marks.push(<g key="anger" transform={`translate(${side ? -11 : 12} ${HY - 13}) scale(${k})`}><path d="M-4 -1.5 Q-1.5 -1.5 -1.5 -4 M1.5 -4 Q1.5 -1.5 4 -1.5 M4 1.5 Q1.5 1.5 1.5 4 M-1.5 4 Q-1.5 1.5 -4 1.5" stroke="#b03a2e" strokeWidth={1.6} strokeLinecap="round" fill="none" /></g>);
    }
    if (cheering) {
      [[-23, -12, 0], [23, -16, 0.5], [17, -28, 0.25]].forEach(([x, y, o], n) => {
        const k = Math.abs(Math.sin(t * 5 + seed + o * 6));
        marks.push(<path key={`spark${n}`} transform={`translate(${x} ${HY + y}) scale(${0.4 + 0.7 * k})`} d="M0 -5 Q0.8 -0.8 5 0 Q0.8 0.8 0 5 Q-0.8 0.8 -5 0 Q-0.8 -0.8 0 -5Z" fill={c.gold} stroke={INK} strokeWidth={0.9} />);
      });
    }
    if (P === 'think') {
      const u = cyc(0.6);
      marks.push(<g key="think">{[[15, -23, 1.6], [20, -29, 2.2], [26, -36, 2.9]].map(([x, y, r], n) => <circle key={n} cx={x} cy={HY + y} r={r} fill="#FFF6E2" stroke={INK} strokeWidth={1} opacity={u * 3 > n ? 1 : 0.15} />)}</g>);
    }
    if (P === 'lie' && eyes === 'closed') {
      const u = cyc(0.5);
      marks.push(<path key="zz" transform={`translate(${16 + u * 6} ${HY - 18 - u * 10}) scale(${0.6 + u * 0.5})`} d="M-3 -3 H3 L-3 3 H3" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" fill="none" opacity={1 - u * 0.7} />);
    }
    return marks;
  };
  const mouthS = () => mouthAt(9, 4.6);
  const item = S.item;
  const throwU = (t * 2.2 + seed * 0.3) % 1;
  const mid: XY = [(nearX + farX) / 2, (nearY + farY) / 2];
  return (
    <g transform={`scale(${scale * (age === 'young' ? 0.9 : 1)})`}>
      <defs>
        <filter id="figure-ink" x="-25%" y="-15%" width="150%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={2} seed={Math.floor(t * 8) % 97} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={2.6} xChannelSelector="R" yChannelSelector="G" result="wobbly" />
          <feMorphology in="wobbly" operator="dilate" radius="2.1" result="grown" />
          <feFlood floodColor="#24160d" floodOpacity="0.95" />
          <feComposite in2="grown" operator="in" result="contour" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={11} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.07  0 0 0 0 0.03  0.38 0 0 0 -0.22" result="specks" />
          <feComposite in="specks" in2="wobbly" operator="in" result="crayon" />
          <feMerge><feMergeNode in="contour" /><feMergeNode in="wobbly" /><feMergeNode in="crayon" /></feMerge>
        </filter>
        {/* shaded fills, as on The Chronicler: cloth lit from the upper left down to a dark hem, metal with a bright streak, skin warm in the light and darker at the jaw */}
        {[cloth, robe, cloak].filter((x): x is string => !!x).map((col) => (
          <linearGradient key={col} id={gid('cl', col)} x1="0.15" y1="0" x2="0.75" y2="1">
            <stop offset="0" stopColor={mix(col, '#FFF4D8', 0.22)} /><stop offset="0.45" stopColor={col} /><stop offset="1" stopColor={mix(col, c.shadow, 0.42)} />
          </linearGradient>
        ))}
        {armor && (
          <linearGradient id={gid('mt', armor)} x1="0" y1="0" x2="1" y2="0.35">
            <stop offset="0" stopColor={mix(armor, c.shadow, 0.25)} /><stop offset="0.3" stopColor={mix(armor, '#FFF8EA', 0.55)} /><stop offset="0.42" stopColor={armor} /><stop offset="1" stopColor={mix(armor, c.shadow, 0.45)} />
          </linearGradient>
        )}
        <radialGradient id={gid('sk', skin)} cx="0.38" cy="0.3" r="0.78">
          <stop offset="0" stopColor={mix(skin, '#FFF4D8', 0.42)} /><stop offset="0.72" stopColor={skin} /><stop offset="1" stopColor={skinD} />
        </radialGradient>
        <linearGradient id="fig-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF1BF" /><stop offset="0.5" stopColor="#F0C25E" /><stop offset="1" stopColor="#B9822A" /></linearGradient>
        {/* the shadow side of the clothes is cross-hatched in thin ink, like an engraving, instead of a flat wash */}
        <pattern id="figure-hatch" width={2.6} height={2.6} patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <path d="M0 0 V2.6" stroke={INK} strokeWidth={0.55} />
        </pattern>
        <pattern id="figure-xhatch" width={3} height={3} patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
          <path d="M0 0 V3 M0 0 H3" stroke={INK} strokeWidth={0.45} />
        </pattern>
      </defs>
      <ellipse cx={side ? 2 : 0} cy={1} rx={robe || S.rot ? 23 : 18} ry={3.6} fill={c.shadow} opacity={0.3} />
      <g transform={`translate(${jit} ${S.lift}) rotate(${S.rot}) scale(${sqx} ${sq})`} filter="url(#figure-ink)">
        {legs}
        {seat}
        <g transform={`translate(0 ${bob + drop}) rotate(${Math.min(S.bend + (age === 'old' ? 7 : 0), robe ? 14 : 20)} 0 -44) scale(${BODY} 1)`}>{/* a robe or a dress bends as one piece: a deep bow would tip the whole figure over */}
          {cloak && !back && <path d={`M${side ? -10 : -14} -78 Q-22 -40 ${-28 + sw * 3} -6 L${side ? 6 : 28} -6 Q${side ? 2 : 22} -40 ${side ? 6 : 14} -78Z`} fill={`url(#${gid('cl', cloak!)})`} stroke={ol} strokeWidth={0.9} />}
          {female && !updo && !back && <path d={side ? `M-4 ${HY - 16} Q-26 ${HY - 6} -18 ${HY + 34} L-1 ${HY + 30}Z` : `M-17 ${HY - 6} Q-22 ${HY + 26} -13 ${HY + 36} L13 ${HY + 36} Q22 ${HY + 26} 17 ${HY - 6}Z`} fill={hair} />}
          {sleeve(-sh, -74, farX, farY, dark)}
          {hand(farX, farY)}
          {robe ? (
            <>
              <path d={female ? (side ? `M-9 -79 Q-11 -68 -8 -56 Q-20 -30 ${-22 + sw * 2} ${rb} L${25 + sw * 2} ${rb} Q20 -30 9 -56 Q11 -68 9 -79 Q0 -83 -9 -79Z` : `M-13 -79 Q-15 -68 -10.5 -56 Q-25 -30 ${-28 + sw * 2} ${rb} L${28 + sw * 2} ${rb} Q25 -30 10.5 -56 Q15 -68 13 -79 Q0 -84 -13 -79Z`) : side ? `M-10 -78 Q-14 -38 ${-17 + sw * 2} ${rb} L${19 + sw * 2} ${rb} Q12 -38 10 -78 Q0 -83 -10 -78Z` : `M-14 -78 Q-18 -38 ${-23 + sw * 2} ${rb} L${23 + sw * 2} ${rb} Q18 -38 14 -78 Q0 -84 -14 -78Z`} fill={`url(#${gid('cl', robe)})`} stroke={ol} strokeWidth={1} />
              {female && !back && <path d={side ? `M-4 -50 Q-10 -24 ${-12 + sw * 2} ${rb - 2} M6 -50 Q10 -24 ${14 + sw * 2} ${rb - 2}` : `M-6 -50 Q-14 -24 ${-17 + sw * 2} ${rb - 2} M0 -50 L${sw * 2} ${rb - 2} M6 -50 Q14 -24 ${17 + sw * 2} ${rb - 2}`} stroke={mix(robe, c.shadow, 0.32)} strokeWidth={1.2} fill="none" opacity={0.8} />}
              {female && !back && <path d={side ? `M${-22 + sw * 2} ${rb - 5} Q0 ${rb - 1} ${25 + sw * 2} ${rb - 5}` : `M${-27 + sw * 2} ${rb - 5} Q0 ${rb - 1} ${27 + sw * 2} ${rb - 5}`} stroke={mix(c.gold, robe, 0.35)} strokeWidth={2} fill="none" />}
              {!back && <path d={`M${side ? 4 : 0} -74 L${sw * 2 + (side ? 4 : 0)} ${rb + 2}`} stroke={mix(robe, c.shadow, 0.3)} strokeWidth={1.6} />}
              <path d={side ? `M-10 -78 Q-14 -38 ${-17 + sw * 2} ${rb} L${-6 + sw * 2} ${rb} Q-6 -40 -4 -79Z` : `M-14 -78 Q-18 -38 ${-23 + sw * 2} ${rb} L${-11 + sw * 2} ${rb} Q-9 -40 -6 -80Z`} fill="url(#figure-hatch)" opacity={0.7} />
              {!back && <path d={`M${side ? 3 : -8} -70 Q${side ? 0 : -10} -30 ${side ? -2 : -12 + sw} ${rb - 4}`} stroke={mix(robe, c.shadow, 0.35)} strokeWidth={1.2} fill="none" opacity={0.8} />}
              {female ? <path d={side ? 'M-8.5 -58.5 Q0 -55 9.5 -58.5 L9.5 -54 Q0 -50.5 -8.5 -54Z' : 'M-11 -58.5 Q0 -55 11 -58.5 L11 -54 Q0 -50.5 -11 -54Z'} fill={mix(c.accent, robe, 0.35)} stroke={ol} strokeWidth={0.8} />
                : <path d={side ? 'M-11 -56 Q0 -50 11 -56 L11 -50 Q0 -44 -11 -50Z' : 'M-15 -56 Q0 -50 15 -56 L15 -50 Q0 -44 -15 -50Z'} fill={c.gold} stroke={ol} strokeWidth={0.8} />}
              {!back && !side && !female && <path d="M-5 -78 L0 -68 L5 -78Z" fill={mix(skin, robe, 0.3)} />}
              {!back && female && <path d={side ? 'M-5 -80 Q2 -74 8 -80 Q2 -76.5 -5 -80Z' : 'M-8 -80.5 Q-4 -73 0 -75 Q4 -73 8 -80.5 Q0 -77 -8 -80.5Z'} fill={mix(c.light, '#ffffff', 0.45)} stroke={mix(c.light, c.shadow, 0.35)} strokeWidth={0.8} />}
              {drop > 0 && <>{foot(side ? 8 : -9, -2 - drop, 9)}{foot(side ? 20 : 9, -2 - drop, 9)}</>}
            </>
          ) : (
            <>
              {cut === 'coat' && <path d={side ? `M-9 -46 L${-13 + sw * 2} -12 L${4 + sw * 2} -14 L8 -46Z` : `M-15 -46 L${-18 + sw * 2} -12 L-3 -15 L0 -36 L3 -15 L${18 + sw * 2} -12 L15 -46Z`} fill={mix(cloth, c.shadow, 0.12)} stroke={ol} strokeWidth={0.9} />}
              {cut === 'tunic' && (
                <g>
                  <path d={side ? `M-10 -46 L${-13 + sw * 2} -23 Q0 ${-20 + Math.abs(sw)} ${13 + sw * 2} -24 L10 -46Z` : `M-15.5 -46 L${-19 + sw * 2} -24 Q0 -19 ${19 + sw * 2} -24 L15.5 -46Z`} fill={`url(#${gid('cl', cloth)})`} stroke={ol} strokeWidth={0.9} />
                  <path d={side ? `M${-13 + sw * 2} -24.5 Q0 ${-21.5 + Math.abs(sw)} ${13 + sw * 2} -25.5` : `M${-19 + sw * 2} -25 Q0 -20 ${19 + sw * 2} -25`} stroke={mix(c.gold, cloth, 0.3)} strokeWidth={2.2} fill="none" />
                  {!side && [-9, 0, 9].map((x) => <path key={x} d={`M${x} -44 L${x * 1.25 + sw} -23`} stroke={mix(cloth, c.shadow, 0.3)} strokeWidth={1} opacity={0.7} />)}
                </g>
              )}
              <path d={side ? TORSO_SIDE : TORSO_FRONT} fill={`url(#${gid('cl', cloth)})`} stroke={ol} strokeWidth={1} />
              {!back && !side && cut !== 'coat' && <path d="M-6.5 -81 Q0 -70 6.5 -81" fill={skin} stroke={mix(cloth, c.shadow, 0.4)} strokeWidth={1.2} />}
              {!back && !side && cut === 'tunic' && <path d="M-6.5 -81 Q0 -70 6.5 -81" fill="none" stroke={mix(c.gold, cloth, 0.3)} strokeWidth={2} />}
              {!back && !side && cut === 'coat' && (
                <g>
                  <path d="M-6 -81 L0 -66 L6 -81Z" fill={mix(c.light, '#ffffff', 0.3)} />
                  <path d="M-7 -81 L-1 -64 L-9 -58 L-12 -78Z M7 -81 L1 -64 L9 -58 L12 -78Z" fill={mix(cloth, c.shadow, 0.25)} stroke={ol} strokeWidth={0.9} />
                  {[-60, -54, -48].map((y) => <g key={y}><circle cx={-4} cy={y} r={1.4} fill={c.gold} /><circle cx={4} cy={y} r={1.4} fill={c.gold} /></g>)}
                </g>
              )}
              <path d={side ? 'M-9 -80 Q-13 -76 -11 -64 Q-10 -52 -9 -42 L-3 -42 Q-4 -60 -3 -81Z' : 'M-15 -80 Q-20 -78 -19 -71 L-15.5 -56 Q-16.5 -48 -15 -42 L-6 -42 Q-8 -60 -6 -82Z'} fill="url(#figure-hatch)" opacity={0.7} />
              <path d={side ? 'M8 -78 Q10.5 -66 9 -50' : 'M14 -78 Q17.5 -70 15 -58'} stroke={mix(cloth, '#ffffff', 0.35)} strokeWidth={1.4} fill="none" opacity={0.5} strokeLinecap="round" />
              {!back && <path d={side ? 'M-6 -70 Q-3 -64 -5 -58 M5 -72 Q8 -66 6 -60' : 'M-11 -68 Q-7 -63 -9.5 -57 M10.5 -70 Q7 -64 9 -58 M-4 -60 Q0 -57 4 -60'} stroke={mix(cloth, INK, 0.45)} strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.75} />}
              {!back && !side && cut !== 'coat' && <path d="M0 -79 L0 -53" stroke={mix(cloth, INK, 0.35)} strokeWidth={0.6} strokeDasharray="1.4 1.6" />}
              <path d={side ? 'M-10 -46 Q0 -44.5 10 -46 L10 -43 Q0 -41.5 -10 -43Z' : 'M-16 -46 Q0 -44 16 -46 L16 -43 Q0 -41 -16 -43Z'} fill={INK} opacity={0.2} />
              <path d={side ? 'M-10 -52 Q0 -50.5 10 -52 L10 -46 Q0 -44.5 -10 -46Z' : 'M-16 -52 Q0 -50 16 -52 L16 -46 Q0 -44 -16 -46Z'} fill={leather} stroke={sole} strokeWidth={0.8} />
              <path d={side ? 'M-9 -49.2 Q0 -47.8 9 -49.2' : 'M-15 -49.2 Q0 -47.4 15 -49.2'} stroke={mix(leather, '#FFF4D8', 0.35)} strokeWidth={0.5} strokeDasharray="1.2 1.4" fill="none" />
              {!back && <g><rect x={side ? 2 : -4.5} y={-53.5} width={9} height={9} rx={1.5} fill="url(#fig-gold)" stroke={ol} strokeWidth={0.9} /><rect x={side ? 4 : -2.5} y={-51.5} width={5} height={5} rx={1} fill="none" stroke={mix(c.gold, c.shadow, 0.4)} strokeWidth={0.9} /></g>}
            </>
          )}
          {armor && (
            <g>
              {armorKind === 'segmentata' && cut === 'tunic' && !side && [-12, -8, -4, 0, 4, 8, 12].map((x) => <rect key={x} x={x - 1.8} y={-46} width={3.6} height={14} rx={1} fill={leather} stroke={sole} strokeWidth={0.6} />)}
              {armorKind === 'collar' ? (
                !back && <g>{[0, 1, 2].map((i) => <path key={i} d={side ? `M-8 ${-80 + i * 3.4} Q2 ${-72 + i * 3.4} 9 ${-80 + i * 3.4}` : `M-15 ${-80 + i * 3.6} Q0 ${-66 + i * 3.6} 15 ${-80 + i * 3.6}`} stroke={[c.gold, mix(c.accent, c.gold, 0.3), mix(c.accent2, c.gold, 0.4)][i]} strokeWidth={3.4} fill="none" />)}</g>
              ) : (
                <g>
                  <path d={side ? TORSO_SIDE : TORSO_FRONT} transform="translate(0 -1) scale(1 0.92)" fill={`url(#${gid('mt', armor)})`} stroke={ol} strokeWidth={1} />
                  {!back && armorKind === 'segmentata' && <path d={(side ? [-73, -66, -59, -52] : [-72, -65, -58, -51]).map((y) => (side ? `M-10 ${y} Q0 ${y + 2} 10.5 ${y}` : `M-16 ${y} Q0 ${y + 3.5} 16 ${y}`)).join(' ')} stroke={mix(armor, c.shadow, 0.45)} strokeWidth={1.3} fill="none" />}
                  {!back && armorKind === 'mail' && <path d={mailPath(side)} stroke={mix(armor, c.shadow, 0.5)} strokeWidth={1.4} fill="none" />}
                  {!back && armorKind === 'lamellar' && <path d={lamellarPath(side)} stroke={mix(c.accent, armor, 0.35)} strokeWidth={1.5} fill="none" />}
                  {!back && armorKind === 'plate' && <path d={side ? 'M6 -76 Q9 -64 6 -50' : 'M0 -79 L0 -48 M-9 -74 Q-12 -62 -8 -50'} stroke={mix(armor, '#ffffff', 0.5)} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.85} />}
                  {!back && armorKind === 'suit' && <g><rect x={side ? -2 : -7} y={-70} width={side ? 8 : 14} height={9} rx={1.5} fill={mix(armor, c.shadow, 0.25)} stroke={ol} strokeWidth={0.8} />{!side && [-4, 0, 4].map((x, i) => <circle key={x} cx={x} cy={-65.5} r={1.3} fill={[c.accent, c.gold, c.accent2][i]} />)}<path d={side ? 'M-6 -60 Q-12 -54 -8 -46' : 'M-10 -60 Q-16 -54 -12 -46'} stroke={mix(armor, c.shadow, 0.4)} strokeWidth={2} fill="none" /></g>}
                  {!back && hat === 'greathelm' && <g><path d={side ? 'M-6 -78 L-8 -44 L8 -44 L6 -78Z' : 'M-9 -80 L-11 -40 L11 -40 L9 -80Z'} fill={cloak ?? c.accent} stroke={ol} strokeWidth={1.1} />{!side && <path d="M0 -74 V-50 M-6 -64 H6" stroke={c.gold} strokeWidth={2.6} />}</g>}
                  <path d={side ? `M-4 -80 Q-12 -80 -11 -70 Q-6 -73 -2 -72Z` : `M${-sh - 7} -72 Q${-sh - 8} -82 ${-sh + 2} -82 Q${-sh + 4} -76 ${-sh + 3} -72 Q${-sh - 2} -74 ${-sh - 7} -72Z`} fill={armor} stroke={ol} strokeWidth={1.1} />
                  {!side && <path d={`M${sh + 7} -72 Q${sh + 8} -82 ${sh - 2} -82 Q${sh - 4} -76 ${sh - 3} -72 Q${sh + 2} -74 ${sh + 7} -72Z`} fill={armor} stroke={ol} strokeWidth={1.1} />}
                  <path d={side ? 'M-9 -79 Q-12 -70 -10 -50 L-4 -50 Q-5 -66 -4 -80Z' : 'M-15 -79 Q-19 -72 -15 -50 L-7 -50 Q-9 -66 -7 -81Z'} fill="url(#figure-xhatch)" opacity={0.6} />
                </g>
              )}
            </g>
          )}
          {cloak && back && <path d={`M-14 -80 Q-22 -40 ${-28 + sw * 3} -6 L${28 + sw * 3} -6 Q22 -40 14 -80Z`} fill={cloak} stroke={ol} strokeWidth={0.9} />}
          {(hold === 'shield' || shield) && !back && (
            <g transform={`translate(${side ? 8 : -22} -50) scale(${1 / BODY} 1)`}>{/* the shield keeps its round shape on the slim body */}
              {hat === 'crest' ? (
                <g>
                  <rect x={-12} y={-21} width={24} height={42} rx={5} fill={mix(c.accent, c.mid, 0.15)} stroke={c.shadow} strokeWidth={2.2} />
                  <rect x={-9} y={-18} width={18} height={36} rx={3.5} fill="none" stroke={c.gold} strokeWidth={1.4} />
                  <path d="M-8 -9 Q0 -4 8 -9 M-8 9 Q0 4 8 9" stroke={c.gold} strokeWidth={1.4} fill="none" />
                  <circle r={4.6} fill={mix(c.light, c.shadow, 0.2)} stroke={c.shadow} strokeWidth={1} /><circle cx={-1.2} cy={-1.2} r={1.4} fill="#fff" opacity={0.6} />
                </g>
              ) : (
                <g>
                  <circle r={15} fill={mix(c.accent2, c.mid, 0.3)} stroke={c.shadow} strokeWidth={2.4} />
                  <path d={`M0 0 L0 -14 A14 14 0 0 1 14 0Z M0 0 L0 14 A14 14 0 0 1 -14 0Z`} fill={mix(c.accent, c.mid, 0.2)} opacity={0.9} />
                  <circle r={14} fill="none" stroke={mix(c.gold, c.shadow, 0.3)} strokeWidth={1.4} />
                  <circle r={4.6} fill={mix(c.light, c.shadow, 0.2)} stroke={c.shadow} strokeWidth={1} /><circle cx={-1.2} cy={-1.2} r={1.4} fill="#fff" opacity={0.6} />
                </g>
              )}
            </g>
          )}
          {cloak && !back && <circle cx={side ? 2 : sh - 3} cy={-79} r={2.8} fill={c.gold} stroke={c.shadow} strokeWidth={0.8} />}
          {/* the far hand's own thing: a bow, a sheet, a book */}
          {S.farItem === 'bow' && <g transform={`translate(${farX} ${farY})`}><path d="M0 -26 Q-14 0 0 26" stroke={mix(c.near, c.shadow, 0.3)} strokeWidth={3.5} fill="none" strokeLinecap="round" /><path d="M0 -26 L0 26" stroke={c.light} strokeWidth={0.8} opacity={0.7} /></g>}
          {S.farItem === 'paper' && <rect x={farX - 9} y={farY - 8} width={18} height={14} rx={1.5} fill={c.light} stroke={c.shadow} strokeWidth={1} transform={`rotate(-12 ${farX} ${farY})`} />}
          {S.farItem === 'book' && <g transform={`translate(${mid[0]} ${mid[1] - 2}) rotate(${side ? -8 : 0})`}><rect x={-12} y={-8} width={24} height={17} rx={1.5} fill={mix(c.accent2, c.shadow, 0.2)} stroke={c.shadow} strokeWidth={1.2} /><path d="M0 -8 L0 9" stroke={c.gold} strokeWidth={1.4} /><rect x={-9} y={-5} width={7} height={11} fill={c.light} opacity={0.85} /><rect x={2} y={-5} width={7} height={11} fill={c.light} opacity={0.85} /></g>}
          {S.extra === 'arrow' && <path d={`M${nearX} ${nearY} L${farX + 4} ${farY}`} stroke={c.light} strokeWidth={1.6} />}
          {sleeve(sh, -74, nearX, nearY, cloth)}
          <g transform={`translate(${nearX} ${nearY}) scale(${1 / BODY} 1)`}>{/* the held thing keeps its shape too */}
            <g transform={`translate(0 ${S.itemDy}) rotate(${S.itemRot})`}>
              {item && <g transform={`scale(${ICON})`}><ItemShape item={item} c={c} t={t} seed={seed} /></g>}
            </g>
            {hand(0, 0, true)}
          </g>
          {P === 'throw' && throwU >= 0.62 && <circle cx={nearX + 10 + (throwU - 0.62) * 260} cy={nearY - 8 - (throwU - 0.62) * 70 + Math.pow((throwU - 0.62) * 10, 2) * 4.5} r={5} fill={mix(c.light, c.shadow, 0.5)} stroke={c.shadow} strokeWidth={1} />}
          {/* the head's shadow on the chest, then the neck and the head */}
          {!back && <ellipse cx={side ? 2 : 0} cy={-78} rx={side ? 7 : 11} ry={2.6} fill={INK} opacity={0.2} />}
          {/* neck and head */}
          <path d={`M0 ${-84 - NECK} L0 -74`} stroke="#24160d" strokeWidth={3} strokeLinecap="round" />
          <g transform={`scale(${1 / BODY} 1) translate(0 ${-NECK - talk * 1.6 + ee * 2.4}) rotate(${S.tilt + lag + (S.moving ? 0 : talk * 2.2)} 0 -80) translate(0 -80) scale(${HEAD}) translate(0 80)`}>
            {back ? (
              <>
                <ellipse cx={0} cy={HY} rx={15} ry={16} fill={hair} stroke={mix(hair, '#000000', 0.3)} strokeWidth={1} />
                {female && !updo && <path d={`M-16 ${HY - 12} Q-22 ${HY + 28} -11 ${HY + 38} L11 ${HY + 38} Q22 ${HY + 28} 16 ${HY - 12}Z`} fill={hair} stroke={mix(hair, '#000000', 0.3)} strokeWidth={1} />}

                <path d={`M-9 ${HY - 8} Q0 ${HY - 14} 9 ${HY - 8}`} stroke={mix(hair, '#ffffff', 0.15)} strokeWidth={1.5} fill="none" strokeLinecap="round" />
              </>
            ) : side ? (
              <>
                {!NOHAIR.includes(hat) && <ellipse cx={-6} cy={HY - 2} rx={11.5} ry={14.5} fill={hair} />}
                {!NOHAIR.includes(hat) && hairStyle === 3 && <path d={`M-14 ${HY - 2} Q-24 ${HY + 10} -16 ${HY + 22} L-8 ${HY + 6}Z`} fill={hair} />}
                <path d={PROFILE} fill={`url(#${gid('sk', skin)})`} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
                {/* the profile's nose, the ear, the jaw's shadow */}
                <path d={`M15.4 ${HY - 1.5} Q20.4 ${HY + 3.2} 15.8 ${HY + 5.4}`} fill={skin} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
                <ellipse cx={-2.5} cy={HY + 1.5} rx={3} ry={4.3} fill={skin} stroke={INK} strokeWidth={1.3} /><path d={`M-2.2 ${HY - 0.8} Q-4 ${HY + 1.5} -2.2 ${HY + 3.6}`} stroke={skinD} strokeWidth={0.9} fill="none" />
                {!NOHAIR.includes(hat) && <path d={`M-10 ${HY - 14} Q8 ${HY - 23} 14 ${HY - 7} Q8 ${HY - 12} 2 ${HY - 10} Q-4 ${HY - 6} -10 ${HY + 4}Z`} fill={hair} />}
                {beard && <path d={`M-4 ${HY + 8} Q-3 ${HY + (beardStyle === 2 ? 30 : 20)} ${beardStyle === 2 ? 4 : 8} ${HY + (beardStyle === 2 ? 30 : 18.5)} Q15 ${HY + 14} 13 ${HY + 9} Q8 ${HY + 11.5} 4 ${HY + 7} Q0 ${HY + 3} -4 ${HY + 8}Z`} fill={hair} opacity={beardStyle === 1 ? 0.55 : 1} />}
                {eyeF(8)}
                <path d={`M3.5 ${HY - 7 + S.brow[1] * 2 + lift} Q8 ${HY - 10 + (S.brow[0] + S.brow[1]) + lift} 12.5 ${HY - 7.4 + S.brow[0] * 2 + lift}`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
                {mouthS()}
                {face && featureF(true)}
                {beard && beardStyle !== 1 && <path d={`M9 ${HY + 8.6} Q12 ${HY + 7.4} 14.5 ${HY + 8.4} Q12 ${HY + 9.8} 9 ${HY + 9.4}Z`} fill={hair} />}
                {aged && <path d={`M10 ${HY + 6} Q9 ${HY + 9} 10.5 ${HY + 11} M3 ${HY - 11} Q8 ${HY - 12.5} 12 ${HY - 10}`} stroke={skinD} strokeWidth={0.8} fill="none" opacity={0.7} />}
                <ellipse cx={5} cy={HY + 6} rx={3} ry={2.1} fill="#e8846c" opacity={0.35} />
              </>
            ) : (
              <>
                {!NOHAIR.includes(hat) && hairStyle === 3 && <path d={`M-14 ${HY - 6} Q-24 ${HY + 6} -16 ${HY + 22} L-11 ${HY + 8}Z M14 ${HY - 6} Q24 ${HY + 6} 16 ${HY + 22} L11 ${HY + 8}Z`} fill={hair} />}
                {!NOHAIR.includes(hat) && <path d={`M-15 ${HY - 2} Q-17 ${HY - 20} 0 ${HY - 19} Q17 ${HY - 20} 15 ${HY - 2} L12 ${HY - 5} Q0 ${HY - 13} -12 ${HY - 5}Z`} fill={hair} />}
                {/* the ears, behind the face */}
                {[-1, 1].map((sx) => <g key={sx}><ellipse cx={sx * 16} cy={HY + 2} rx={3.3} ry={4.6} fill={skin} stroke={INK} strokeWidth={1.4} /><path d={`M${sx * 16.4} ${HY - 0.5} Q${sx * 14.8} ${HY + 2} ${sx * 16.4} ${HY + 4.4}`} stroke={skinD} strokeWidth={0.9} fill="none" /></g>)}
                <path d={FACE} fill={`url(#${gid('sk', skin)})`} stroke={INK} strokeWidth={2} />
                {/* the nose: a bridge and the shadow under it */}
                <path d={`M-0.4 ${HY + 0.2} Q2.2 ${HY + 3.9} 0 ${HY + 5.2}`} stroke={mix(skinD, INK, 0.35)} strokeWidth={1.2} fill="none" strokeLinecap="round" />
                <ellipse cx={-0.6} cy={HY + 5.6} rx={2.2} ry={0.9} fill={skinD} opacity={0.55} />
                {!NOHAIR.includes(hat) && hairStyle === 0 && <path d={`M-15 ${HY - 3} Q-14 ${HY - 17} 0 ${HY - 17} Q14 ${HY - 17} 15 ${HY - 3} Q9 ${HY - 12} 0 ${HY - 11} Q-9 ${HY - 12} -15 ${HY - 3}Z`} fill={hair} />}
                {!NOHAIR.includes(hat) && hairStyle === 1 && [200, 222, 244, 266, 288, 310, 332].map((d) => <circle key={d} cx={Math.cos((d * Math.PI) / 180) * 13.5} cy={HY - 3 + Math.sin((d * Math.PI) / 180) * 14} r={4.3} fill={hair} />)}
                {!NOHAIR.includes(hat) && (hairStyle === 2 || hairStyle === 3) && <path d={`M-15 ${HY - 2} Q-17 ${HY - 19} 2 ${HY - 19} Q17 ${HY - 18} 15.5 ${HY - 2} Q12 ${HY - 12} 4 ${HY - 11} Q-2 ${HY - 15} -9 ${HY - 9} Q-13 ${HY - 7} -15 ${HY - 2}Z`} fill={hair} />}
                {!NOHAIR.includes(hat) && hairStyle !== 1 && <path d={`M-6 ${HY - 15} Q0 ${HY - 17} 7 ${HY - 14}`} stroke={mix(hair, '#ffffff', 0.22)} strokeWidth={1.2} fill="none" opacity={0.7} />}
                {!NOHAIR.includes(hat) && hairStyle !== 1 && <path d={`M-11 ${HY - 8} Q-9 ${HY - 14} -4 ${HY - 16} M-2 ${HY - 12} Q2 ${HY - 17} 8 ${HY - 15} M6 ${HY - 11} Q10 ${HY - 13} 12.5 ${HY - 7}`} stroke={mix(hair, INK, 0.45)} strokeWidth={0.9} fill="none" strokeLinecap="round" />}
                {beard && face && beardStyle === 0 && <path d={`M-14 ${HY + 3} Q-13 ${HY + 21} 0 ${HY + 21} Q13 ${HY + 21} 14 ${HY + 3} Q8 ${HY + 8} 0 ${HY + 8} Q-8 ${HY + 8} -14 ${HY + 3}Z`} fill={hair} />}
                {beard && face && beardStyle === 1 && <path d={`M-14 ${HY + 3} Q-13 ${HY + 17} 0 ${HY + 17.5} Q13 ${HY + 17} 14 ${HY + 3} Q8 ${HY + 8} 0 ${HY + 8} Q-8 ${HY + 8} -14 ${HY + 3}Z`} fill={hair} opacity={0.55} />}
                {beard && face && beardStyle === 2 && <path d={`M-14 ${HY + 3} Q-13 ${HY + 18} -5 ${HY + 26} L0 ${HY + 33} L5 ${HY + 26} Q13 ${HY + 18} 14 ${HY + 3} Q8 ${HY + 8} 0 ${HY + 8} Q-8 ${HY + 8} -14 ${HY + 3}Z`} fill={hair} />}
                {beard && face && beardStyle !== 1 && <path d={`M-4 ${HY + 14} Q0 ${HY + 18} 4 ${HY + 14} M-8 ${HY + 11} Q-6 ${HY + 18} -2 ${HY + 20} M8 ${HY + 11} Q6 ${HY + 18} 2 ${HY + 20}`} stroke={mix(hair, '#ffffff', 0.18)} strokeWidth={0.9} fill="none" opacity={0.7} />}
                {beard && face && beardStyle !== 1 && <path d={`M-11 ${HY + 8} Q-10 ${HY + 15} -6 ${HY + 18} M-5 ${HY + 11} Q-4 ${HY + 17} -1 ${HY + 20} M11 ${HY + 8} Q10 ${HY + 15} 6 ${HY + 18} M5 ${HY + 11} Q4 ${HY + 17} 1 ${HY + 20}`} stroke={mix(hair, INK, 0.45)} strokeWidth={0.8} fill="none" strokeLinecap="round" />}
                {eyeF(-6.2)}{eyeF(6.2)}
                {browF(-1)}{browF(1)}
                {aged && <path d={`M-6 ${HY + 6} Q-8.5 ${HY + 9} -6.5 ${HY + 12} M6 ${HY + 6} Q8.5 ${HY + 9} 6.5 ${HY + 12} M-7 ${HY - 11.5} Q0 ${HY - 13} 7 ${HY - 11.5} M-5 ${HY - 13.8} Q0 ${HY - 15} 5 ${HY - 13.8} M-10.5 ${HY - 1} l-2 -1.2 M-10.5 ${HY + 0.6} l-2.2 0.4 M10.5 ${HY - 1} l2 -1.2 M10.5 ${HY + 0.6} l2.2 0.4`} stroke={mix(skinD, INK, 0.3)} strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.85} />}
                {lined && !aged && <path d={`M-6 ${HY - 11} Q0 ${HY - 12.3} 6 ${HY - 11}`} stroke={skinD} strokeWidth={0.7} fill="none" opacity={0.6} />}
                {mouthF()}
                {face && featureF(false)}
                {beard && face && beardStyle !== 1 && <path d={`M-6.5 ${HY + 9.2} Q-3 ${HY + 6.6} 0 ${HY + 8} Q3 ${HY + 6.6} 6.5 ${HY + 9.2} Q3 ${HY + 10.4} 0 ${HY + 9.4} Q-3 ${HY + 10.4} -6.5 ${HY + 9.2}Z`} fill={hair} />}
                <ellipse cx={-10.5} cy={HY + 6} rx={3.2} ry={2.2} fill="#e8846c" opacity={0.35} />
                <ellipse cx={10.5} cy={HY + 6} rx={3.2} ry={2.2} fill="#e8846c" opacity={0.35} />
              </>
            )}
            {updo && (hat === 'none' || hat === undefined) && (back ? <circle cx={0} cy={HY - 12} r={7.5} fill={hair} stroke={mix(hair, '#000000', 0.3)} strokeWidth={1} /> : side ? <circle cx={-10} cy={HY - 13} r={7} fill={hair} stroke={mix(hair, '#000000', 0.3)} strokeWidth={1} /> : <g><circle cx={0} cy={HY - 21} r={7} fill={hair} stroke={mix(hair, '#000000', 0.3)} strokeWidth={1} /><path d={`M-4 ${HY - 24} Q0 ${HY - 27} 4 ${HY - 24}`} stroke={mix(hair, '#ffffff', 0.25)} strokeWidth={1.1} fill="none" /></g>)}
            {!back && hat !== 'none' && !FRAMES_FACE.includes(hat) && hat !== 'astro' && <ellipse cx={side ? 2 : 0} cy={HY - 10.5} rx={side ? 13 : 14.5} ry={3.4} fill={INK} opacity={0.22} />}
            <g transform={`translate(${side ? 1 : 0} ${HY - 12}) scale(${FRAMES_FACE.includes(hat) ? 1 : ICON}) translate(0 ${-(HY - 12)})`}><HatShape hat={hat} c={c} t={t} seed={seed} HY={HY} side={side} back={back} color={hatColor} cloth={robe ?? cloth} /></g>
            {face && !back && fx()}
          </g>
        </g>
      </g>
    </g>
  );
};

/** A row of marching soldiers with a banner-bearer: the army of a thousand stories. */
export const Soldiers: React.FC<Drawn & { c: Colors; n?: number }> = ({ c, t, seed, dir, act, view, n = 6 }) => {
  const slots = Array.from({ length: n }, (_, i) => ({ x: -((i % 3) * 52) - Math.floor(i / 3) * 24, y: -Math.floor(i / 3) * 16 - (i % 2) * 5 }));
  return (
    <g transform={`scale(${dir} 1)`}>
      {slots.map((s, i) => (
        <g key={i} transform={`translate(${s.x} ${s.y})`}>
          <Person c={c} t={t} seed={seed + i * 0.35} hat="helmet" hold={i % 3 === 1 ? 'sword' : 'spear'} body={i % 2 ? c.near : c.mid} cloak={i === 0 ? c.accent : undefined} pose={act ?? 'walk'} view={view} />
          {i === 0 && <g transform="translate(18 -98)"><path d="M0 0 L0 -84" stroke={c.shadow} strokeWidth={3.5} /><g transform="translate(0 -82)"><Cloth len={38} h={25} t={t} seed={seed} fill={c.accent} stroke={c.shadow} /></g></g>}
        </g>
      ))}
    </g>
  );
};

export const Horse: React.FC<Drawn & { c: Colors; rider?: boolean; gallop?: boolean; coat?: string }> = ({ c, t, seed, rider = true, gallop = true, coat }) => {
  const g = gallop ? t * 9 + seed : 0;
  const body = coat ?? c.near;
  const bob = gallop ? -Math.abs(Math.sin(g)) * 6 : 0;
  const leg = (x: number, ph: number) => {
    const a = gallop ? Math.sin(g + ph) * 0.7 : 0.05 * ph;
    return <path d={`M${x} -48 L${x + Math.sin(a) * 30} -26 L${x + Math.sin(a) * 40} 0`} stroke={body} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
  };
  return (
    <g>
      {leg(-34, 0)}{leg(-26, 2.4)}{leg(30, 1.2)}{leg(38, 3.6)}
      <g transform={`translate(0 ${bob})`}>
        <ellipse cx={0} cy={-58} rx={48} ry={21} fill={body} />
        <path d="M30 -64 L52 -102 L66 -98 L62 -84 L74 -78 L72 -68 L52 -62Z" fill={body} />
        <path d={`M-46 -66 Q${-66 + Math.sin(t * 6 + seed) * 6} -56 -62 -30`} stroke={body} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M44 -98 Q50 -112 38 -108`} stroke={c.shadow} strokeWidth={4} fill="none" />
        {rider && (
          <g transform="translate(-4 -70) scale(0.9)">
            <Person c={c} t={t} seed={seed} hat="helmet" hold="spear" cloak={c.accent} body={c.mid} pose="ride" stool={false} />
          </g>
        )}
      </g>
    </g>
  );
};

export const Cavalry: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir }) => (
  <g transform={`scale(${dir} 1)`}>
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${-i * 110} ${-i * 14 + (i % 2) * 8}) scale(${1 - i * 0.06})`}>
        <Horse c={c} t={t} seed={seed + i * 1.7} coat={i % 2 ? c.mid : c.near} />
      </g>
    ))}
  </g>
);

export const King: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir, act, view, since }) => (
  <g transform={`scale(${dir} 1)`}>
    <g transform="translate(-70 0)"><Person c={c} t={t} seed={seed + 1} hat="helmet" hold="spear" body={c.mid} scale={0.9} view="side" /></g>
    <g transform="translate(70 0) scale(-1 1)"><Person c={c} t={t} seed={seed + 2} hat="helmet" hold="spear" body={c.mid} scale={0.9} view="side" /></g>
    <Person c={c} t={t} seed={seed} hat="crown" cloak={c.accent} robe={c.accent2} scale={1.18} pose={act} view={view} since={since} />
  </g>
);

export const Crowd: React.FC<Drawn & { c: Colors; n?: number }> = ({ c, t, seed, act, view, n = 11 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const row = i % 3;
      const x = (i - n / 2) * 30 + (row - 1) * 9;
      return (
        <g key={i} transform={`translate(${x} ${-row * 12}) scale(${0.78 + row * 0.1})`}>
          <Person c={c} t={t} seed={seed + i * 0.9} body={[c.mid, c.near, c.accent2, c.far][i % 4]} hat={i % 4 === 0 ? 'cap' : i % 5 === 0 ? 'hood' : 'none'} pose={act ? (i % 4 === 3 ? 'stand' : act) : i % 2 === 0 ? 'cheer' : i % 3 === 1 ? 'wave' : 'stand'} view={view ?? (i % 3 === 0 ? 'back' : i % 3 === 1 ? 'front' : 'side')} />
        </g>
      );
    })}
  </g>
);

const Camel: React.FC<Drawn & { c: Colors; load?: boolean }> = ({ c, t, seed, load = true }) => {
  const g = t * 5 + seed;
  const leg = (x: number, ph: number) => <path d={`M${x} -50 L${x + Math.sin(g + ph) * 14} -24 L${x + Math.sin(g + ph) * 20} 0`} stroke={c.near} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
  return (
    <g transform={`translate(0 ${-Math.abs(Math.sin(g)) * 2})`}>
      {leg(-30, 0)}{leg(-20, 3)}{leg(24, 1.6)}{leg(34, 4.6)}
      <ellipse cx={0} cy={-60} rx={42} ry={19} fill={c.near} />
      <path d="M-14 -72 Q-6 -100 4 -74Z" fill={c.near} />
      <path d="M22 -66 Q36 -86 34 -118" stroke={c.near} strokeWidth={11} fill="none" strokeLinecap="round" />
      <ellipse cx={42} cy={-120} rx={14} ry={8} fill={c.near} />
      {load && <path d="M-26 -74 L-26 -92 L12 -92 L12 -74Z" fill={c.accent2} stroke={c.shadow} strokeWidth={2} />}
    </g>
  );
};

export const Caravan: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir }) => (
  <g transform={`scale(${dir} 1)`}>
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${-i * 120} ${-i * 6})`}><Camel c={c} t={t} seed={seed + i * 1.3} load={i !== 1} /></g>)}
    <g transform="translate(112 0)"><Person c={c} t={t} seed={seed + 4} hat="turban" robe={c.accent} walk hold="tool" /></g>
  </g>
);

export const Scholar: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir, act, view, since }) => (
  <g transform={`scale(${dir} 1)`}><Person c={c} t={t} seed={seed} hat="cap" robe={c.accent2} hold="scroll" scale={1.1} pose={act} view={view} since={since} /></g>
);
export const Monk: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir, act, view, since }) => (
  <g transform={`scale(${dir} 1)`}>
    <Person c={c} t={t} seed={seed} hat="hood" robe={mix(c.near, c.accent2, 0.35)} scale={1.1} pose={act} view={view} since={since} />
    <g transform="translate(-60 0)"><Person c={c} t={t} seed={seed + 3} hat="hood" robe={mix(c.mid, c.accent2, 0.3)} scale={0.95} pose="sit" view="side" /></g>
  </g>
);
export const Farmer: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir, act, view }) => (
  <g transform={`scale(${dir} 1)`}>
    <Person c={c} t={t} seed={seed} hat="cap" hold="tool" body={c.accent2} pose={act ?? 'walk'} view={view} scale={1.05} />
    <g transform="translate(-60 0)"><Person c={c} t={t} seed={seed + 2} hat="cap" hold="sack" body={c.mid} walk view="back" scale={0.9} /></g>
  </g>
);
export const Merchant: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir, act, view }) => (
  <g transform={`scale(${dir} 1)`}>
    <Person c={c} t={t} seed={seed} hat="turban" robe={c.accent} hold="sack" scale={1.1} pose={act ?? 'sit'} view={view} />
    <g transform="translate(-64 0)"><path d="M-30 0 L-30 -30 Q0 -44 30 -30 L30 0Z" fill={c.accent2} stroke={c.shadow} strokeWidth={2} /><path d="M-22 -30 L-22 -4 M0 -36 L0 -4 M22 -30 L22 -4" stroke={c.shadow} strokeWidth={2} /></g>
  </g>
);

export const Elephant: React.FC<Drawn & { c: Colors; rider?: boolean }> = ({ c, t, seed, rider = true }) => {
  const g = t * 3 + seed;
  const leg = (x: number, ph: number) => <path d={`M${x} -70 L${x + Math.sin(g + ph) * 8} -30 L${x + Math.sin(g + ph) * 10} 0`} stroke={c.near} strokeWidth={22} strokeLinecap="round" fill="none" />;
  const sway = Math.sin(t * 2.2 + seed) * 10;
  return (
    <g transform={`translate(0 ${-Math.abs(Math.sin(g)) * 2.5})`}>
      {leg(-46, 0)}{leg(-24, 3)}{leg(32, 1.5)}{leg(54, 4.5)}
      <ellipse cx={0} cy={-98} rx={78} ry={52} fill={c.near} />
      <ellipse cx={74} cy={-118} rx={36} ry={34} fill={c.near} />
      <ellipse cx={60} cy={-112} rx={20} ry={30} fill={mix(c.near, c.mid, 0.4)} />
      <path d={`M98 -108 Q${120 + sway} -70 ${104 + sway * 1.4} -34`} stroke={c.near} strokeWidth={17} fill="none" strokeLinecap="round" />
      <path d="M92 -96 Q116 -88 122 -108" stroke={c.light} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d={`M-76 -108 Q-96 ${-90 + sway} -84 -58`} stroke={c.near} strokeWidth={7} fill="none" strokeLinecap="round" />
      {rider && <path d="M-34 -146 L-34 -166 L34 -166 L34 -146Z" fill={c.accent} stroke={c.shadow} strokeWidth={2} />}
      {rider && <g transform="translate(0 -166) scale(0.6)"><Person c={c} t={t} seed={seed} hat="helmet" hold="spear" body={c.mid} pose="ride" stool={false} /></g>}
    </g>
  );
};

export const Elephants: React.FC<Drawn & { c: Colors }> = ({ c, t, seed, dir }) => (
  <g transform={`scale(${dir} 1)`}>
    {[0, 1].map((i) => <g key={i} transform={`translate(${-i * 190} ${-i * 12}) scale(${1 - i * 0.12})`}><Elephant c={c} t={t} seed={seed + i * 2} /></g>)}
  </g>
);
