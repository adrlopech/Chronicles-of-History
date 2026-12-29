// Shared story helpers (our own, built from tesla_boat). Import in web/story.js:  import * as K from './storykit.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const ramp = (f, a, b) => clamp((f - a) / (b - a));
export const add3 = (a, b) => a.map((v, i) => v + b[i]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
export const q2 = (x) => Math.round(x * 50) / 50;
export const hash = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

// ---------- characters ----------
export const blinkAt = (f, seed) => { const per = 46 + (seed * 17) % 37; return (f + seed * 13) % per < 3; };
export const look = (f, seed, amp = 0.5) => q2(amp * Math.sin(f * 0.045 + seed) * (Math.sin(f * 0.013 + seed * 2) > -0.2 ? 1 : -1));
export const cyc = (f, seed, list, per = 16) => list[Math.floor((f + seed * 7) / per) % list.length];
export const arm = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : { a, b, t: q2(t) });
export const walkPh = (f, speed = 0.09, off = 0) => q2((f * speed + off) % 1);
export const bob = (f, seed = 0, h = 0.05) => q(Math.abs(Math.sin((f + seed * 5) * 0.32)) * h, 3);
/** card factory: P(who, opts, [x,y,z], extra) -> actor. Faces are never tinted (engine rule).
 *  Pass the frame (cardMaker(T, CAST, out, 1.15, f)) to switch on the idle layer: every actor blinks, lets its eyes drift and breathes
 *  on its own rhythm (seeded by name) unless the call sets blink / look / breath itself. breath: false turns breathing off for one actor. */
const NO_BLINK = ['laugh', 'beam', 'smugsmile', 'sleepy', 'bored', 'wink'];
const seedOf = (name) => { let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h % 97; };
export const cardMaker = (T, CAST, out, scale = 1.15, f = null) => (who, o, pos, extra = {}) => {
  const idle = f != null, sd = seedOf(who + (extra.seed ?? ''));
  const opts = { blink: false, ...(idle ? { blink: blinkAt(f, sd) && !NO_BLINK.includes(o.expr) && o.walk == null, look: look(f, sd, 0.3) } : {}), ...o };
  if (typeof opts.talk === 'number') opts.talk = Math.round(opts.talk * 4) / 4;     // 5 mouth steps keep the card cache small
  const breath = idle && o.breath !== false && o.walk == null && !o.squash ? 0.011 * Math.sin(f * 2 * Math.PI / (78 + sd % 23) + sd) : 0;
  delete opts.breath;
  out.push({ key: who + JSON.stringify(opts), draw: (p) => { const g = p.g; g.save(); g.translate(300, 975); g.scale(scale, scale); T.rick(g, CAST[who], opts); g.restore(); },
    x: pos[0], y: pos[1], z: pos[2], breath, ...extra });
};
/** voice-driven mouth: MOUTH is web/mouth.js (built from Raw/voice_tight.wav); returns 0..1 for frame f, 0 outside [from, to] */
export const talkAt = (MOUTH, f, from = 0, to = Infinity) => (f < from || f > to ? 0 : MOUTH[Math.max(0, Math.min(MOUTH.length - 1, Math.round(f)))] || 0);
/** a small talking/reacting crowd: list of [who, x, z, seed]; mood(i) -> {expr, L, R} */
export const crowd = (P, f, list, mood, extra = {}) => list.forEach(([who, x, z, seed = 0], i) => {
  const m = mood(i, seed); P(who, { look: look(f, seed + i, 0.45), blink: blinkAt(f, seed + i + 3) && !['laugh', 'beam'].includes(m.expr), ...m }, [x, m.y || 0, z], extra);
});

// ---------- camera: one continuous move per segment, blended joins, handheld, impact kicks ----------
/** move(p0, p1, l0, l1, fov, roll): straight eased move. fov/roll: number or [from, to] */
export const move = (p0, p1, l0, l1, fov = 42, roll = 0) => (f, u) => ({ pos: lerp3(p0, p1, u), look: lerp3(l0, l1, u),
  fov: Array.isArray(fov) ? lerp(fov[0], fov[1], u) : fov, roll: Array.isArray(roll) ? lerp(roll[0], roll[1], u) : roll });
/** orbit around c: radius r0->r1, angle a0->a1 (radians, 0 = +z side), height h0->h1, looking at c[1] + lookUp */
export const orbit = (c, r0, r1, a0, a1, h0, h1, fov = 42, roll = 0, lookUp = 0) => (f, u) => {
  const a = lerp(a0, a1, u), r = lerp(r0, r1, u); return { pos: [c[0] + Math.sin(a) * r, lerp(h0, h1, u), c[2] + Math.cos(a) * r], look: [c[0], c[1] + lookUp, c[2]],
    fov: Array.isArray(fov) ? lerp(fov[0], fov[1], u) : fov, roll: Array.isArray(roll) ? lerp(roll[0], roll[1], u) : roll }; };
/** follow a moving target fn(f)->[x,y,z] from an offset that slides off0->off1 */
export const follow = (target, off0, off1, fov = 44, roll = 0, lookOff = [0, 0, 0]) => (f, u) => {
  const t = target(f); return { pos: add3(t, lerp3(off0, off1, u)), look: add3(t, lookOff), fov: Array.isArray(fov) ? lerp(fov[0], fov[1], u) : fov, roll: Array.isArray(roll) ? lerp(roll[0], roll[1], u) : roll }; };
/** SEG: [{id, a, b, set, cam: move(...)|orbit(...)|follow(...)|(f,u)=>{}, cut?, tr?, ease?}]  (cut: true = hard cut at a, max 2 per video) */
/** segment index at story frame f; a fractional f between b and the next a (tempo < 1) belongs to the next shot */
export const segAt = (SEG, f) => { const i = SEG.findIndex((s) => f <= s.b); return i < 0 ? SEG.length - 1 : i; };
export const buildCamera = (SEG, KICKS = []) => (f) => {
  const i = segAt(SEG, f), s = SEG[i];
  const uOf = (S, g) => (S.ease === 'linear' ? ramp(g, S.a, S.b) : smooth(ramp(g, S.a, S.b)));
  let c = s.cam(f, uOf(s, f)); const tr = s.tr ?? 10;
  if (i > 0 && !s.cut && tr && f < s.a + tr) { const S0 = SEG[i - 1], p = S0.cam(S0.b, 1), t = smooth((f - s.a + 1) / tr);
    c = { pos: lerp3(p.pos, c.pos, t), look: lerp3(p.look, c.look, t), fov: lerp(p.fov, c.fov, t), roll: lerp(p.roll || 0, c.roll || 0, t) }; }
  const hh = 0.006 * dist(c.pos, c.look) ** 0.5;
  c.look = [c.look[0] + hh * Math.sin(f * 0.13), c.look[1] + hh * Math.sin(f * 0.171 + 1), c.look[2] + hh * Math.sin(f * 0.11 + 2)];
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 8) { const sh = (Math.floor(d) % 2 ? -1 : 1) * (k.a || 0.035) * (1 - d / 8); c.look = [c.look[0] + sh, c.look[1] + sh * 1.5, c.look[2]]; c.roll = (c.roll || 0) + sh * 30; } }
  c.flash = 0; return c;
};
export const shotsOf = (SEG) => SEG.map((s) => ({ id: s.id, a: s.a, b: s.b, light: s.set }));
export const shotFinder = (SHOTS) => (f) => SHOTS[segAt(SHOTS, f)];
/** depth of field: focus on SEG.focus(f) if given, else on the look point */
export const buildDof = (SEG, camAt) => (f) => { const s = SEG[segAt(SEG, f)], C = camAt(f);
  const p = s.focus ? s.focus(f) : C.look; return { focus: dist(C.pos, p), cinf: s.cinf ?? 8 }; };

// ---------- light presets (copy and tweak per set) ----------
const W = { skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' };
export const LIGHT = {
  // second batch: each set has its own palette (office sea green + oak, control blue-green + orange, battleship grey + red, bank green marble + gold, gallery plum + gold, parlour blue + coral)
  office: { az: 270, el: 50, sky: '#f4faf6', ground: '#b8a07a', hemi: 1.4, sun: '#fff0d0', sunI: 1.45, fog: '#dcece4', fogNear: 18, fogFar: 80, sat: 1.16, vig: 0.2, shadowExt: 10, atmo: 'motes', atmoAmt: 0.4, bloom: 0.35, skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff', wind: 0.1 },
  control: { az: 180, el: 62, sky: '#bfeef4', ground: '#8fb8c0', hemi: 1.55, sun: '#dff6ff', sunI: 1.3, fog: '#5f94a4', fogNear: 14, fogFar: 60, sat: 1.22, vig: 0.28, shadowExt: 11, atmo: 'haze', atmoAmt: 0.25, bloom: 0.25, skyTop: '#1f3a4a', skyHor: '#2f5a6a', waterDeep: '#1f4a5a', waterShal: '#3f8a9a', glint: '#c8fff4', wind: 0 },
  battleship: { waves: 1.0, wet: 0.35, clouds: 0.6, wind: 1.2, az: 215, el: 38, sky: '#e4f2ff', ground: '#7f98a8', hemi: 1.3, sun: '#fff2d4', sunI: 1.75, fog: '#cfe2ee', fogNear: 45, fogFar: 260, sat: 1.18, vig: 0.18, shadowExt: 22, atmo: 'haze', atmoAmt: 0.3, bloom: 0.45, skyTop: '#4f9fe0', skyHor: '#dceef8', waterDeep: '#1f6a8a', waterShal: '#46a6b8', glint: '#f4fbff', reflect: -2.15 },
  bank: { az: 180, el: 58, sky: '#fffaf0', ground: '#a8b89a', hemi: 1.4, sun: '#fff0d0', sunI: 1.4, fog: '#eef0e0', fogNear: 20, fogFar: 90, sat: 1.16, vig: 0.2, shadowExt: 12, atmo: 'motes', atmoAmt: 0.35, bloom: 0.5, skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff', wind: 0.1 },
  gallery: { az: 180, el: 72, sky: '#f4f8ff', ground: '#c89a8a', hemi: 1.4, sun: '#ffffff', sunI: 1.4, fog: '#e8d4d4', fogNear: 20, fogFar: 90, sat: 1.18, vig: 0.22, shadowExt: 12, atmo: 'motes', atmoAmt: 0.4, bloom: 0.4, skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff', wind: 0.1 },
  parlour2: { az: 270, el: 48, sky: '#fffaf2', ground: '#c8a07a', hemi: 1.4, sun: '#ffeccc', sunI: 1.5, fog: '#e4e8ec', fogNear: 18, fogFar: 80, sat: 1.18, vig: 0.2, shadowExt: 10, atmo: 'motes', atmoAmt: 0.4, bloom: 0.5, skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff', wind: 0.1, fireShadow: true },
  camp: { az: 230, el: 32, sky: '#e8dcc8', ground: '#8a8060', hemi: 1.2, sun: '#ffe0b0', sunI: 1.45, fog: '#d8ccb4', fogNear: 25, fogFar: 140, sat: 1.08, vig: 0.26, shadowExt: 16, atmo: 'haze', atmoAmt: 0.35, hfog: 0.12, hfogCol: '#d8ccb4', bloom: 0.5, skyTop: '#8fa8c8', skyHor: '#ecdcc0', waterDeep: '#2f6f8f', waterShal: '#5fa8bf', glint: '#f0fbff' , wet: 0.35, clouds: 0.6, wind: 1.2 , fireShadow: true },
  desert: { az: 160, el: 62, sky: '#fff4dc', ground: '#e8c88a', hemi: 1.3, sun: '#fff0cc', sunI: 1.9, fog: '#f4e4c4', fogNear: 40, fogFar: 200, sat: 1.18, vig: 0.18, shadowExt: 20, atmo: 'dust', atmoAmt: 0.5, bloom: 0.6, shafts: 0.5, skyTop: '#6fa8e0', skyHor: '#f4e8d0', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , atmo: 'sand', atmoAmt: 0.7, clouds: 0.25, wind: 1.3, wear: 1.3 , sat: 1.04, clouds: 0.3, cloudCol: '#fffaf0' },
  castle: { az: 140, el: 45, sky: '#e4eef8', ground: '#8fae6a', hemi: 1.25, sun: '#fff2dc', sunI: 1.6, fog: '#dce6ee', fogNear: 30, fogFar: 160, sat: 1.12, vig: 0.22, shadowExt: 20, atmo: 'haze', atmoAmt: 0.4, bloom: 0.4, skyTop: '#6f9fd8', skyHor: '#e0ecf4', waterDeep: '#2f5f6a', waterShal: '#4f8a8a', glint: '#e8f4f8' , moss: 0.55, clouds: 0.6, wind: 1.1, waves: 0.3 , reflect: -0.15 , reflect: -0.45 , sat: 1.0 },
  station: { az: 120, el: 50, sky: '#eef0f2', ground: '#9a9088', hemi: 1.25, sun: '#fff0dc', sunI: 1.45, fog: '#e0dcd8', fogNear: 25, fogFar: 120, sat: 1.06, vig: 0.24, shadowExt: 18, atmo: 'haze', atmoAmt: 0.5, bloom: 0.4, skyTop: '#8fa8c0', skyHor: '#e8eaec', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , atmo: 'motes', atmoAmt: 0.5, clouds: 0.55, wind: 0.8 },
  market: { az: 130, el: 55, sky: '#f0f4f8', ground: '#c0a888', hemi: 1.3, sun: '#fff2d8', sunI: 1.6, fog: '#e8e4dc', fogNear: 25, fogFar: 120, sat: 1.18, vig: 0.2, shadowExt: 14, atmo: 'dust', atmoAmt: 0.4, bloom: 0.4, skyTop: '#6fa8e0', skyHor: '#e4eef4', waterDeep: '#3f8fb0', waterShal: '#7fd0e0', glint: '#f4fcff' , wet: 0.2, clouds: 0.5, wind: 0.9, atmo: 'leaves', atmoAmt: 0.3 , reflect: 0 },
  prison: { az: 150, el: 55, sky: '#b8c4d8', ground: '#5a5a62', hemi: 1.0, sun: '#d8e4ff', sunI: 1.15, fog: '#2a2e3a', fogNear: 12, fogFar: 50, sat: 0.95, vig: 0.4, shadowExt: 10, atmo: 'dust', atmoAmt: 0.6, hfog: 0.3, hfogCol: '#3a4050', bloom: 0.7, skyTop: '#7f98b8', skyHor: '#c8d4e0', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , moss: 0.45, wear: 1.4, atmo: 'motes', atmoAmt: 0.8, wind: 0.2 , az: 260, fireShadow: true },
  snow: { az: 200, el: 30, sky: '#eef4fc', ground: '#e8eef8', hemi: 1.35, sun: '#fff8f0', sunI: 1.5, fog: '#e4ecf6', fogNear: 25, fogFar: 160, sat: 1.05, vig: 0.22, shadowExt: 20, atmo: 'snow', atmoAmt: 0.6, bloom: 0.5, skyTop: '#7fa8d8', skyHor: '#eaf0f8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , atmo: 'blizzard', atmoAmt: 0.7, clouds: 0.8, cloudShade: '#8a98b0', wind: 1.6 },
  press: { az: 100, el: 55, sky: '#fff2e0', ground: '#a88a6a', hemi: 1.25, sun: '#fff0d8', sunI: 1.35, fog: '#e4d8c8', fogNear: 18, fogFar: 70, sat: 1.06, vig: 0.26, shadowExt: 10, atmo: 'dust', atmoAmt: 0.7, bloom: 0.4, skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , atmo: 'motes', atmoAmt: 0.8, wind: 0.3 , az: 260 , atmoAmt: 0.4 },
  street: { wet: 0.45, moss: 0.3, clouds: 0.62, wind: 1, az: 135, el: 48, sky: '#eaf2fa', ground: '#b0a490', hemi: 1.3, sun: '#fff2dc', sunI: 1.55, fog: '#dfe6ea', fogNear: 25, fogFar: 120, sat: 1.12, vig: 0.2, shadowExt: 16, atmo: 'leaves', atmoAmt: 0.6, bloom: 0.4, skyTop: '#7fb0e0', skyHor: '#e8eef2', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , reflect: 0 },
  streetNight: { wet: 0.7, moss: 0.3, clouds: 0.35, cloudCol: '#4a5078', cloudShade: '#1c2038', sunGlow: 0.08, wind: 0.7, atmo: 'dust', atmoAmt: 0.4, az: 160, el: 50, sky: '#8f9fd0', ground: '#3a3a52', hemi: 0.95, sun: '#b8c8ff', sunI: 0.9, fog: '#1f2440', fogNear: 18, fogFar: 110, sat: 1.1, vig: 0.32, shadowExt: 16, hfog: 0.18, hfogCol: '#3a4068', bloom: 0.9, bloomThr: 0.85, skyTop: '#0f1430', skyHor: '#2a3058', waterDeep: '#1a3048', waterShal: '#2a4a68', glint: '#c8d8ff' , reflect: 0, fireShadow: true , stars: 0.9, sunDisc: '#f4f0e0', sunSize: 0.008, sunGlow: 0.18, skyHor: '#3a4470' },
  atSea: { waves: 1.1, wet: 0.3, clouds: 0.55, wind: 1.3, az: 200, el: 30, sky: '#dcefff', ground: '#6f8fa0', hemi: 1.25, sun: '#fff0d0', sunI: 1.7, fog: '#cfe2ee', fogNear: 40, fogFar: 220, sat: 1.15, vig: 0.2, shadowExt: 18, atmo: 'haze', atmoAmt: 0.4, bloom: 0.5, shafts: 0.6, skyTop: '#5f9fdc', skyHor: '#dceef8', waterDeep: '#1f5f88', waterShal: '#3f98b8', glint: '#f4fbff' , reflect: -0.85 },
  court: { az: 110, el: 55, sky: '#fff4e0', ground: '#b08a60', hemi: 1.3, sun: '#fff0d8', sunI: 1.35, fog: '#e8dcc8', fogNear: 20, fogFar: 80, sat: 1.08, vig: 0.24, shadowExt: 12, atmo: 'dust', atmoAmt: 0.7, bloom: 0.3, skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , atmo: 'motes', atmoAmt: 0.7, wind: 0.15 , az: 180 , atmoAmt: 0.4 },
  throne: { az: 120, el: 60, sky: '#fff0d8', ground: '#c8a878', hemi: 1.25, sun: '#ffe8c8', sunI: 1.5, fog: '#efe0c8', fogNear: 25, fogFar: 100, sat: 1.15, vig: 0.26, shadowExt: 16, atmo: 'dust', atmoAmt: 0.5, bloom: 0.6, skyTop: '#7fb8ea', skyHor: '#d8ecf8', waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff' , atmo: 'motes', atmoAmt: 0.6, wind: 0.2 , az: 170, fireShadow: true , atmoAmt: 0.4 },
  warmHall: { az: 120, el: 62, sky: '#fff4e0', ground: '#c8a880', hemi: 1.3, sun: '#fff1dc', sunI: 1.5, fog: '#f3e6d0', fogNear: 30, fogFar: 160, sat: 1.12, vig: 0.2, shadowExt: 14, ...W },
  workshop: { az: 200, el: 58, sky: '#eef2ff', ground: '#a8846a', hemi: 1.35, sun: '#fff0dc', sunI: 1.35, fog: '#e0d8cc', fogNear: 18, fogFar: 90, sat: 1.14, vig: 0.24, shadowExt: 9, ...W },
  parlour: { az: 60, el: 60, sky: '#ffffff', ground: '#e0ccb0', hemi: 1.4, sun: '#fff6e8', sunI: 1.3, fog: '#f4f0ea', fogNear: 18, fogFar: 70, sat: 1.1, vig: 0.18, shadowExt: 7, ...W },
  dayOut: { az: 135, el: 48, sky: '#cfe8ff', ground: '#9fbf7a', hemi: 1.2, sun: '#fff3d6', sunI: 1.7, fog: '#d8ecf8', fogNear: 40, fogFar: 220, sat: 1.15, vig: 0.18, shadowExt: 18, ...W },
  tropic: { az: 150, el: 55, sky: '#d6f0ff', ground: '#8fbf6a', hemi: 1.25, sun: '#fff0c8', sunI: 1.75, fog: '#cfe9e0', fogNear: 30, fogFar: 160, sat: 1.2, vig: 0.2, shadowExt: 18,
    ...W, waterDeep: '#1f8fa0', waterShal: '#6fe0d0' },
  stormy: { az: 210, el: 40, sky: '#b8c4d0', ground: '#6f7f6a', hemi: 1.15, sun: '#e8ecf0', sunI: 1.1, fog: '#a8b4c0', fogNear: 20, fogFar: 120, sat: 1.0, vig: 0.28, shadowExt: 16,
    ...W, skyTop: '#6f8296', skyHor: '#b8c4d0', waterDeep: '#2a5a6a', waterShal: '#5a8a96' },
  night: { az: 160, el: 50, sky: '#9fb0e0', ground: '#4a4a6a', hemi: 1.0, sun: '#c8d4ff', sunI: 1.0, fog: '#2a3050', fogNear: 25, fogFar: 140, sat: 1.1, vig: 0.3, shadowExt: 16,
    ...W, skyTop: '#141a3a', skyHor: '#3a4a7a' },
  casino: { az: 90, el: 65, sky: '#fff0d0', ground: '#7a3a3a', hemi: 1.3, sun: '#ffe8c0', sunI: 1.35, fog: '#3a2030', fogNear: 18, fogFar: 80, sat: 1.18, vig: 0.26, shadowExt: 10, ...W },
};

// ---------- generic 3D FX data for W.rings / W.puffs / W.bolts ----------
/** rings flying from src to dst (radio waves, sound, a "thought"), n in flight */
export const ringsFrom = (f, f0, src, dst, n = 6, speed = 0.03, size = 0.22) => { const out = [];
  for (let i = 0; i < n; i++) { if (f - f0 < i / n / speed) continue; const t = ((f - f0) * speed + i / n) % 1, p = lerp3(src, dst, t);
    out.push({ x: p[0], y: p[1], z: p[2], s: 0.05 + size * Math.sin(Math.PI * t) + 0.04 * t, tx: dst[0], ty: dst[1], tz: dst[2] }); } return out; };
/** rings expanding in place (a shout, a bell, an impact), horizontal unless tilt given */
export const ripple = (f, f0, c, n = 3, per = 10, maxS = 0.9) => { const out = []; for (let i = 0; i < n; i++) { const t = (f - f0 - i * per) / 24; if (t < 0 || t > 1) continue;
  out.push({ x: c[0], y: c[1], z: c[2], s: 0.05 + maxS * t }); } return out; };
/** a puff burst (dust, smoke, splash) starting at f0 */
export const burst = (f, f0, c, n = 8, spread = 0.5, life = 18, size = 0.12, up = 0.4) => { const k = (f - f0) / life; if (k < 0 || k > 1) return [];
  return Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + hash(i + f0) * 0.6, r = spread * (0.4 + 0.6 * hash(i * 3 + f0)) * Math.sqrt(k);
    return { x: c[0] + Math.cos(a) * r, y: c[1] + up * k * (0.5 + hash(i * 7 + f0)), z: c[2] + Math.sin(a) * r, s: size * (1 - k) * (0.7 + 0.6 * hash(i * 5 + f0)) }; }); };
/** jagged sparks around a point, re-rolled every 2 frames */
export const bolts = (f, c, n = 3, len = 0.6) => { const seed = Math.floor(f / 2), r = (k) => hash(seed * 31 + k), out = [];
  for (let b = 0; b < n; b++) { const a = r(b) * 6.283, up = r(b + 9) - 0.3, pts = []; let p = [...c]; pts.push(p);
    for (let k = 1; k <= 5; k++) { p = [p[0] + Math.cos(a) * len / 5 + (r(b * 7 + k) - 0.5) * 0.12, p[1] + up * len / 5 + (r(b * 11 + k) - 0.5) * 0.12, p[2] + Math.sin(a) * len / 5 + (r(b * 13 + k) - 0.5) * 0.12]; pts.push(p); }
    out.push(pts); } return out; };

// ---------- light blending (a light change inside one continuous shot must fade, or QA counts it as a cut) ----------
const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), toHex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export const blendLight = (A, B, t) => { if (t <= 0) return A; if (t >= 1) return B; const o = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[k] ?? B[k], b = B[k] ?? A[k];
    o[k] = typeof a === 'number' ? lerp(a, b, t) : typeof a === 'string' && a[0] === '#' && a.length === 7 ? toHex(hx(a).map((v, i) => lerp(v, hx(b)[i], t))) : t < 0.5 ? a : b; } return o; };
/** lightFor(S, f) that fades over `fade` frames whenever the light key changes WITHOUT a hard cut */
export const buildLightFor = (SEG, LIGHTS, fade = 24) => (S, f) => { const i = SEG.findIndex((s) => f >= s.a && f <= s.b), s = SEG[Math.max(0, i)];
  const L = LIGHTS[s.set]; if (i <= 0 || s.cut) return L; let j = i; while (j > 0 && SEG[j - 1].set === s.set && !SEG[j].cut) j--;
  if (j === 0 || SEG[j].cut) return L; const prev = LIGHTS[SEG[j - 1].set]; return blendLight(prev, L, ramp(f, SEG[j].a, SEG[j].a + fade)); };

// ---------- ready-made scenes (built in world.js by setStreet / setShipDeck / setCourt / setThrone ...; see docs/10_SCENES.md) ----------
// Local coordinates: +z faces the camera side, y is the floor height at that spot. Cameras are [pos, look] pairs.
export const SCENE_LAYOUT = {
  // second batch (engine/parts/38_scenes2.js). 'low' cameras sit under eye level with a prop near the lens; 'front' cameras look back at the faces
  office: () => ({ bounds: [-5.0, 5.0, -3.4, 4.0, 3.5], light: 'office',
    spots: { clerk: [-0.6, 0, -2.75], counter: [-0.8, 0, -1.0], counterR: [0.9, 0, -0.9], deskR: [2.75, 0, 2.0], deskL: [-3.4, 0, 2.1], files: [4.1, 0, -1.9], centre: [0, 0, 1.2], door: [0, 0, 3.5], window: [-4.2, 0, -0.4], drawers: [1.9, 0, -2.9] },
    cams: { wide: [[1.6, 1.5, 3.9], [-0.6, 1.7, -2.4]], counter: [[1.4, 1.5, 0.9], [-0.7, 1.5, -2.2]], low: [[-1.9, 0.9, 3.4], [0.2, 1.6, -2.4]], desk: [[1.2, 1.35, 3.6], [2.8, 1.1, 1.0]], files: [[1.8, 1.5, -0.2], [4.6, 1.2, -2.6]], high: [[-4.0, 3.3, 3.6], [0.6, 0.6, -1.4]] } }),
  control: () => ({ bounds: [-6.4, 6.4, -5.2, 5.4, 5.0], light: 'control',
    spots: { chief: [-1.65, 0, 0.2], chiefR: [1.65, 0, 0.2], map: [-1.6, 0, -3.2], mapR: [1.8, 0, -3.2], opL: [-3.3, 0, -0.1], opC: [0, 0, -0.1], opR: [3.3, 0, -0.1], backL: [-3.3, 0.36, 3.2], backC: [0, 0.36, 3.2], backR: [3.3, 0.36, 3.2], door: [0, 0, 5.0], aisleL: [-5.3, 0, 0.6], aisleR: [5.0, 0, 1.2] },
    cams: { wide: [[0.8, 1.9, 5.2], [0, 2.5, -5]], front: [[0.9, 2.35, -4.4], [-0.2, 1.35, 0.3]], map: [[-1.4, 1.2, 1.2], [0.2, 2.9, -5.6]], low: [[-4.8, 0.8, 1.8], [0.6, 2.4, -4.4]], phone: [[1.7, 1.9, 1.0], [0.3, 1.6, 2.9]], high: [[4.6, 4.6, 4.4], [-0.6, 1.0, -2.2]], alarm: [[3.4, 1.4, -1.8], [5.0, 3.2, -5.7]] } }),
  battleship: () => ({ bounds: [-45, 45, -40, 40, 25], floor: [-13.5, 14, -3.2, 3.4], light: 'battleship',
    spots: { bow: [-11.4, 0, 1.4], gunA: [-9.2, 0, 2.2], gunAL: [-6.4, 0, 2.6], waist: [-3.2, 0, 2.3], waistC: [-1.2, 0, 2.5], waistR: [1.2, 0, 2.6], door: [5.6, 0, 2.2], gunB: [12.6, 0, 2.6], aft: [14, 0, 2.7], bridge: [-1.6, 3.93, 1.4], bridgeL: [-1.5, 3.93, -3.4] },
    cams: { wide: [[-12, 5.0, 19], [-1, 2.8, 0]], beam: [[-3, 2.0, 24], [0.5, 3.4, 0]], guns: [[-12.6, 1.5, 6.0], [-7.2, 1.4, 0.6]], muzzle: [[-14.8, 1.3, 2.4], [-7.0, 1.5, 0.2]], waist: [[-4.4, 1.5, 7.4], [-0.6, 1.6, 1.4]], low: [[-15.5, -0.6, 8.5], [-3, 3.6, 0]], bridge: [[-5.6, 5.4, 4.2], [-0.8, 4.9, 0]], high: [[-16, 12, 14], [0, 0, 0]] } }),
  bank: () => ({ bounds: [-6.0, 6.0, -4.6, 5.0, 5.2], light: 'bank',
    spots: { teller1: [-4.0, 0, -3.5], teller2: [-2.4, 0, -3.5], teller3: [-0.9, 0, -3.5], window1: [-4.1, 0, -1.5], window2: [-2.5, 0, -1.5], window3: [-0.9, 0, -1.5], vault: [2.9, 0, -3.6], vaultR: [4.6, 0, -2.4], manager: [2.0, 0, -1.8], desk: [0.6, 0, 0.9], centre: [1.9, 0, 0.6], door: [0.6, 0, 4.4], queue: [-2.6, 0, 0.6] },
    cams: { wide: [[-0.8, 1.6, 4.9], [0.9, 2.1, -4]], teller: [[-0.4, 1.5, 0.9], [-2.6, 1.6, -2.8]], vault: [[1.4, 1.3, 0.8], [3.6, 1.8, -5]], low: [[-3.5, 0.8, 3.7], [1.4, 2.1, -4]], desk: [[2.6, 1.45, 3.2], [0.5, 1.35, 0.7]], high: [[5.2, 4.7, 4.6], [-0.6, 0.6, -2.2]] } }),
  gallery: () => ({ bounds: [-6.0, 6.0, -4.7, 5.0, 5.0], light: 'gallery',
    spots: { easelL: [-1.35, 0, -1.7], easelR: [1.35, 0, -1.7], front: [0.1, 0, 0.5], frontL: [-1.2, 0, 0.6], frontR: [1.3, 0, 0.6], bench: [-2.3, 0, 2.7], left: [-3.6, 0, -2.2], right: [3.4, 0, -2.0], door: [0, 0, 4.4], table: [3.4, 0, 1.0] },
    cams: { wide: [[1.0, 1.5, 4.9], [0, 2.1, -3.6]], easel: [[0.5, 1.5, 1.3], [0, 1.75, -1.7]], back: [[-3.2, 1.6, -3.6], [0.4, 1.4, 0.8]], low: [[-4.2, 0.8, 3.4], [0.5, 2.1, -2.6]], side: [[3.6, 1.5, 0.6], [-0.8, 1.6, -2.0]], high: [[4.6, 4.5, 4.4], [-0.4, 0.8, -1.8]] } }),
  parlour: () => ({ bounds: [-4.5, 4.5, -3.6, 4.0, 3.7], light: 'parlour2',
    spots: { hearth: [-0.7, 0, -2.9], hearthR: [0.9, 0, -2.9], tea: [0.2, 0, 0.6], teaL: [-1.6, 0, 1.5], window: [-3.9, 0, 1.9], piano: [2.5, 0, -2.4], door: [3.9, 0, -2.6], centre: [0.9, 0, 1.3], front: [0, 0, 3.4], sofa: [-2.5, 0.42, 0.2], clock: [-2.6, 0, -3.0] },
    cams: { wide: [[1.8, 1.45, 3.9], [-0.4, 1.7, -3]], hearth: [[0.9, 1.4, 0.3], [-0.1, 1.6, -3.6]], tea: [[0.8, 1.2, 3.0], [-0.8, 1.1, 0.2]], window: [[-0.6, 1.5, 2.6], [-4.4, 1.8, 1.2]], door: [[0.4, 1.5, 0.4], [4.0, 1.5, -2.8]], low: [[-3.6, 0.8, 3.6], [1.0, 1.8, -2.6]], high: [[4.0, 3.5, 3.7], [-0.8, 0.5, -0.8]] } }),
  street: (o = {}) => { const L = o.length || 26; return { bounds: [-15, 15, -1.3, 12, 9], light: o.night ? 'streetNight' : 'street',
    spots: { centre: [0, 0, 1.5], road: [0, 0, 2.4], cart: [5.4, 0, -0.4], pavementL: [-6, 0.15, -2.6], pavementC: [0, 0.15, -2.6], pavementR: [8, 0.15, -2.6], doorway: [0, 0.15, -3.5] },
    cams: { wide: [[0, 1.7, 9], [0, 2.4, -3.5]], low: [[-7, 0.7, 2.2], [4, 1.6, -2.6]], high: [[2, 6.5, 10], [0, 0.5, -1.5]], pavement: [[-7, 1.6, 1.4], [1, 1.5, -2.6]], close: [[1.2, 1.6, 1.2], [0, 1.6, -2.6]] } }; },
  ship: () => ({ bounds: [-30, 30, -30, 30, 20], floor: [-9, 9.5, -2.8, 2.8], light: 'atSea',
    spots: { helm: [8.0, 1.22, 0.4], quarterdeck: [6.4, 1.22, 1.2], mainmast: [0.2, 0, -1.4], bow: [-7.8, 0, 0.6], railL: [-5.5, 0, 1.9], railC: [-0.6, 0, 2.0], railR: [3.5, 0, 1.3], hatch: [-1.3, 0, 0.2], cannon: [-1.5, 0, 1.3] },
    cams: { wide: [[-2, 3.2, 11], [0, 2.6, 0]], helm: [[3.2, 3.0, 2.1], [8.0, 2.3, 0.2]], low: [[-12, 1.4, 4.2], [-5, 2.0, 0.6]], mast: [[0.5, 8, 6], [0, 0.5, 0]], rail: [[-3, 1.7, 4.5], [-1, 1.6, 1.9]] } }),
  court: () => { const D = 12, jx = 13 / 2 - 1.9, s = { judge: [0, 0.5, -D / 2 + 1.35], witness: [-3.6, 0.35, -D / 2 + 2.5], defendant: [-1.8, 0, 1.6], counsel: [1.6, 0, 1.7], clerk: [-2.4, 0.5, -D / 2 + 1.5], door: [-13 / 2 + 0.9, 0, 4.2], aisle: [0, 0, 3.2] };
    for (let k = 0; k < 6; k++) s['jury' + k] = [jx + 0.25 + (k % 2) * 0.7, 0.3 + (k % 2) * 0.35, -2.2 + Math.floor(k / 2) * 1.4];
    for (let k = 0; k < 6; k++) s['public' + k] = [(k % 2 ? 1 : -1) * (2.0 + Math.floor(k / 2) * 0.9), 0, 3.6 + (k % 3 === 2 ? 1.2 : 0)];
    return { bounds: [-5.6, 5.6, -5.4, 5.1, 6.0], light: 'court', spots: s,
      cams: { wide: [[0, 2.4, 9.5], [0, 1.8, -3]], judge: [[0.4, 1.9, -1.2], [0, 2.1, -D / 2 + 1.4]], witness: [[-1.4, 1.8, -0.4], [-3.6, 1.9, -D / 2 + 2.5]], jury: [[1.4, 1.8, 0.8], [jx, 1.5, -0.6]], high: [[-4, 5.4, 4], [0, 0.6, -2]], table: [[0, 1.5, 4.4], [-1.8, 1.4, 1.2]] } }; },
  throne: () => { const D = 20, s = { throne: [0, 1.46, -D / 2 + 1.75], dais: [1.6, 0.9, -D / 2 + 2.6], guardL: [-3.0, 0, -D / 2 + 5.4], guardR: [3.0, 0, -D / 2 + 5.4], door: [0, 0, D / 2 - 1.5] };
    for (let k = 0; k < 8; k++) s['carpet' + k] = [0, 0, -D / 2 + 4.6 + k * 1.9];
    for (let k = 0; k < 4; k++) { s['courtL' + k] = [-2.4, 0, -D / 2 + 6 + k * 2.6]; s['courtR' + k] = [2.4, 0, -D / 2 + 6 + k * 2.6]; }
    return { bounds: [-6.8, 6.8, -9.4, 9.2, 8.5], light: 'throne', spots: s,
      cams: { wide: [[0, 2.6, D / 2 - 2], [0, 2.2, -D / 2 + 2]], throne: [[0.6, 2.4, -D / 2 + 6], [0, 2.6, -D / 2 + 1.7]], side: [[-3.2, 1.8, -1], [0, 1.8, -D / 2 + 3]], high: [[3.6, 7.5, 6], [0, 0.5, -4]], approach: [[0, 1.6, 2], [0, 2.0, -D / 2 + 1.8]] } }; },
  camp: () => ({ bounds: [-30, 30, -6.8, 25, 20], light: 'camp',
    spots: { fire: [2.4, 0, 1.9], fireL: [-1.7, 0, 2.0], fireR: [3.4, 0, 0.9], cannon: [-4.6, 0, 3.0], tent: [-2.8, 0, -3.2], flag: [2.0, 0, -5.4], centre: [0, 0, 3.4], gate: [0, 0, -6.4] },
    cams: { wide: [[0, 2.2, 11], [0, 1.6, -3]], fire: [[2.4, 1.3, 4.6], [0.6, 1.0, 0.6]], cannon: [[-3.0, 1.2, 5.2], [-5.6, 0.9, 0.8]], high: [[4, 8, 10], [0, 0, -2]], tents: [[-8, 1.8, 4], [-2.8, 1.4, -4.6]] } }),
  desert: () => ({ bounds: [-40, 40, -30, 30, 25], light: 'desert',
    spots: { tent: [-3.8, 0, -0.6], table: [-2.0, 0, 0.6], dig: [2.0, 0, -1.6], digDoor: [3.2, 0, -3.3], obelisk: [5.4, 0, -7.6], centre: [0, 0, 2], palm: [9.0, 0, -2.6] },
    cams: { wide: [[0, 2.0, 10], [0, 3.0, -10]], pyramid: [[1, 1.2, 6], [-6, 6, -38]], dig: [[0.6, 1.8, 2.4], [3.2, 0.9, -3.6]], tent: [[-1.2, 1.6, 3.4], [-3.8, 1.3, -1.6]], high: [[6, 9, 12], [0, 0, -4]] } }),
  castle: () => ({ bounds: [-30, 30, -2.2, 25, 25], light: 'castle',
    spots: { bridge: [0, 0.1, -4.6], gate: [0, 0.1, -7.4], bank: [0, 0, -1.4], bankL: [-2.4, 0, -1.2], bankR: [2.4, 0, -1.3], field: [0, 0, 2.5], wallTop: [-5, 7.0, -9.4] },
    cams: { wide: [[0, 2.0, 14], [0, 4.5, -9]], gate: [[1.4, 1.6, -1.2], [0, 2.2, -7.8]], tower: [[-7, 1.4, 6], [-14, 9, -10]], high: [[-6, 9, 8], [0, 2, -8]], bridge: [[3.6, 1.6, -0.8], [0, 1.0, -5]] } }),
  station: () => ({ bounds: [-25, 25, -0.3, 16, 4.8], light: 'station',
    spots: { platformL: [-6, 0.9, 1.6], platformC: [0, 0.9, 1.4], platformR: [5, 0.9, 1.2], clock: [0, 0.9, 1.8], bench: [9, 0.9, 2.4], edge: [-3.6, 0.9, 0.1], track: [-14, 0, -2.6] },
    cams: { wide: [[2, 2.4, 12], [0, 2.2, -1]], platform: [[-10, 2.2, 2.6], [2, 2.0, 0.8]], loco: [[-13, 1.9, 1.4], [-7, 1.6, -2.6]], clock: [[1.2, 2.3, 4.6], [0, 4.0, 1.2]], low: [[-4, 1.3, 5.6], [0, 2.4, -1]] } }),
  market: () => ({ bounds: [-14, 14, -8.8, 15, 12], light: 'market',
    spots: { fountain: [0, 0, -0.9], stallL: [-4.8, 0, -4.4], stallR: [4.8, 0, -4.4], stallW: [-5.4, 0, -0.4], crates: [3.6, 0, -2.2], centre: [0, 0, 1.8], cart: [6.0, 0, 1.6], left: [-2.4, 0, 0.8], right: [2.4, 0, 0.8] },
    cams: { wide: [[0, 2.2, 10], [0, 1.6, -4]], fountain: [[1.6, 1.4, 2.8], [0, 1.4, -2.6]], stall: [[-2.6, 1.6, -1.0], [-5.2, 1.3, -5.4]], high: [[3, 8, 9], [0, 0, -3]], low: [[6, 0.7, 4], [-1, 1.8, -4]] } }),
  prison: () => ({ bounds: [-5.4, 5.4, -1.05, 3.7, 3.8], light: 'prison',
    spots: { cell0: [-3.6, 0, -2.6], cell1: [0.4, 0, -2.6], cell2: [4.4, 0, -2.6], corridor: [0, 0, 0.4], guard: [2.3, 0, 3.0], bars: [0, 0, -0.9], door: [-5, 0, 2.2] },
    cams: { wide: [[0, 2.0, 8], [0, 1.6, -2]], cell: [[0.9, 1.6, 0.6], [0.4, 1.5, -2.8]], corridor: [[-5.2, 1.7, 2.6], [3, 1.5, -1.4]], guard: [[0.4, 1.6, 0.4], [2.3, 1.4, 3.0]], high: [[3, 3.9, 3.4], [0, 0.5, -2]] } }),
  mountain: () => ({ bounds: [-40, 40, -30, 30, 30], light: 'snow',
    spots: { camp: [-2.2, 0, -0.6], tentL: [-3.6, 0, -1.0], tentR: [-1.0, 0, -2.2], rope: [1.4, 0, -0.6], centre: [0, 0, 2], rocks: [5, 0, -3], summit: [4.3, 10.6, -17.4] },
    cams: { wide: [[0, 2.0, 11], [0, 4, -14]], summit: [[8, 9, -8], [4, 11.5, -18]], camp: [[0.4, 1.5, 3.2], [-2.4, 1.0, -1.8]], low: [[-6, 0.6, 4], [3, 5, -16]], high: [[6, 7, 10], [0, 0, -4]] } }),
  press: () => ({ bounds: [-6.4, 6.4, -4.4, 4.2, 4.6], light: 'press',
    spots: { press: [-1.0, 0, 0.6], desk: [4.4, 0, 2.9], stacks: [1.6, 0, -0.6], typecase: [5.2, 0, -3.6], centre: [0, 0, 2.4], lines: [-1, 0, 0.4], door: [-6, 0, 3] },
    cams: { wide: [[0, 2.0, 9], [0, 2.0, -2]], press: [[-0.6, 1.7, 1.4], [-3.2, 1.4, -2.4]], desk: [[2.2, 1.4, 4.2], [3.4, 1.0, 1.6]], lines: [[-5, 2.4, 3], [2, 3.1, 0]], high: [[3, 4.6, 4], [-1, 0.3, -2]] } }),
};
/** a scene placed at world (x, z): at(spot) -> [x,y,z]; cam(name) -> [pos, look]; shot(a, b, fov, roll) -> camera move from cam a to cam b */
export const place = (name, x, z, o = {}) => { const LY = SCENE_LAYOUT[name](o), w = (p) => [x + p[0], p[1], z + p[2]];
  const bounds = LY.bounds && [x + LY.bounds[0], x + LY.bounds[1], z + LY.bounds[2], z + LY.bounds[3], LY.bounds[4]], floor = LY.floor && [x + LY.floor[0], x + LY.floor[1], z + LY.floor[2], z + LY.floor[3]];
  const cam = (k) => LY.cams[k].map(w);
  return { ...LY, bounds, floor, x, z, at: (k, dx = 0, dz = 0) => { const p = w(Array.isArray(k) ? k : LY.spots[k]); return [p[0] + dx, p[1], p[2] + dz]; }, cam,
    shot: (a, b = a, fov = 40, roll = 0) => { const A = cam(a), B = cam(b); return move(A[0], B[0], A[1], B[1], fov, roll); } }; };

// ---------- full-body acting: act: 'hammer' in a cast entry (castAt fills arms, stance, lean, prop angle for every frame) ----------
// act: name | { name, prop, per (frames per cycle), f0 (story frame the action starts, for fall / jump / reveal) }. Anything set on the entry itself wins.
const saw_ = (t) => (t < 0.62 ? smooth(t / 0.62) : 1 - smooth((t - 0.62) / 0.16));   // slow lift, fast strike, a short hold
export const ACTS = {
  hammer: (f, i, a) => { const u = saw_(((f + i * 9) % (a.per || 26)) / (a.per || 26)); return { R: arm('swingDown', 'swingUp', u), L: 'hip', stance: 'wide', propR: a.prop || 'sledge', angR: q2(lerp(118, -24, u)), lean: q2(lerp(7, -5, u)) }; },
  saw: (f, i, a) => { const u = 0.5 + 0.5 * Math.sin((f + i * 5) * 0.45); return { R: arm('hold', 'reach', u), L: 'hip', stance: 'wide', propR: a.prop || 'saw', lean: q2(2 + u * 7) }; },
  dig: (f, i, a) => { const u = saw_(((f + i * 9) % (a.per || 34)) / (a.per || 34)); return { R: arm('reachDown', 'holdUp', u), L: 'hold', stance: 'crouch', propR: a.prop || 'shovel', angR: q2(lerp(-18, -78, u)), lean: q2(lerp(10, -3, u)) }; },
  paint: (f, i, a) => { const u = 0.5 + 0.5 * Math.sin((f + i * 5) * 0.3); return { R: arm('reach', 'swingUp', u), L: 'hold', propL: a.prop || 'palette', propR: 'brush', angR: q2(lerp(62, 14, u)), lean: q2(4 * Math.sin(f * 0.15)) }; },
  write: (f, i, a) => ({ R: 'write', L: 'hold', propR: a.prop || 'quill', angR: q2(9 * Math.sin((f + i * 3) * 0.7)), lean: 3 }),
  run: (f, i, a) => { const w = q2(((f + i * 4) / (a.per || 15)) % 1), u = 0.5 + 0.5 * Math.sin(w * 6.283); return { stance: 'run', walk: w, R: arm('swingDown', 'holdUp', u), L: arm('holdUp', 'swingDown', u), lean: 11 }; },
  carry: (f, i, a) => ({ R: 'overhead', L: 'overhead', propB: a.prop || 'crate', walk: walkPh(f, 0.08, i * 0.3), lean: q2(3 * Math.sin(f * 0.25 + i)) }),
  hold: (f, i, a) => ({ R: 'hug', L: 'hug', propB: a.prop || 'canvas', lean: q2(2 * Math.sin(f * 0.12 + i)) }),
  push: (f, i, a) => { const u = Math.sin((f + i * 5) * 0.35); return { R: 'push', L: 'push', stance: 'run', walk: q2(((f + i * 4) / 26) % 1), lean: q2(15 + u * 2) }; },
  phone: (f, i, a) => ({ R: 'ear', propR: a.prop || 'receiver', L: f % 54 < 27 ? 'point' : 'hip', lean: q2(3 * Math.sin(f * 0.2 + i)) }),
  shout: (f, i, a) => ({ R: 'cup', L: 'cup', stance: 'wide', lean: q2(-3 + 5 * Math.abs(Math.sin(f * 0.22 + i))) }),
  cheer: (f, i, a) => { const u = 0.5 + 0.5 * Math.sin((f + i * 6) * 0.42); return { R: arm('swingUp', 'overhead', u), L: arm('overhead', 'swingUp', u), stance: 'wide', hop: q(Math.abs(Math.sin((f + i * 6) * 0.21)) * 0.14, 3), squash: q2(-0.03 * u) }; },
  shiver: (f, i, a) => ({ R: 'cross', L: 'cross', stance: 'crouch', lean: q2(2.4 * Math.sin(f * 1.6 + i)) }),
  kneel: (f, i, a) => ({ stance: 'kneel', R: 'reach', L: 'hip', lean: q2(3 * Math.sin(f * 0.1)) }),
  fall: (f, i, a) => { const u = smooth(ramp(f, a.f0 || 0, (a.f0 || 0) + 13)), b = f > (a.f0 || 0) + 13 ? 5 * Math.exp(-(f - (a.f0 || 0) - 13) / 6) * Math.sin((f - (a.f0 || 0)) * 0.9) : 0; return { stance: u > 0.2 ? 'run' : 'stand', walk: 0.1, R: 'overhead', L: 'swingUp', hop: q(0.3 * u, 3), roll: q((84 * u - b) * Math.PI / 180, 3) }; },
  jump: (f, i, a) => { const u = ramp(f, a.f0 || 0, (a.f0 || 0) + 16); return { stance: u > 0 && u < 1 ? 'crouch' : 'stand', R: 'swingUp', L: 'swingUp', hop: q(Math.sin(Math.PI * u) * 0.45, 3), squash: q2(u >= 1 ? 0.12 * Math.exp(-(f - (a.f0 || 0) - 16) / 4) : 0) }; },
};
const actOf = (c, f, i) => { if (!c.act) return null; const a = typeof c.act === 'string' ? { name: c.act } : c.act; return ACTS[a.name](f, i, a); };

// ---------- director: a beat list becomes shots, close-ups and staging (ready-made scenes) ----------
// beats: [{ f, id, set: LIGHTS key, pl: place handle, cams: [['wide', 'low'], ['high', 'pavement'], ...] or custom [[pos0, look0], [pos1, look1]] pairs,
//          cut, fov: [a, b], focus: 'who' (sub-shots after the first close in on this actor), keep (inherit the previous beat's cast),
//          cast: { who: { at: spot | [x,y,z] | (f) => [x,y,z] | { from, to, f0, f1 }, expr: 'x' | ['x', 'y'], R, L, propR, propL, y, s, flip, still } } }]
// direct(beats, total, { shotLen }) -> { SEG, castAt(f) -> [{ who, pos, opts }] }
/** whip pan: the look swings away (out) or in from the side over [f0, f1]; dir = turn direction */
const whipCam = (cam, f0, f1, dir, out) => (f, u) => { const c = cam(f, u), t = out ? smooth(ramp(f, f0, f1)) : 1 - smooth(ramp(f, f0, f1)); if (t <= 0.001) return c;
  const ang = dir * 1.15 * t, dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], cs = Math.cos(ang), sn = Math.sin(ang);
  return { ...c, look: [c.pos[0] + dx * cs - dz * sn, c.look[1], c.pos[2] + dx * sn + dz * cs], roll: (c.roll || 0) + dir * 10 * t }; };
const rx = (d) => d * Math.PI / 180;
const GEST_R = ['hang', 'hip', 'point', 'hang', 'chin', 'hold'], GEST_L = ['hang', 'hang', 'hip', 'cross', 'hang', 'wave'];
export const direct = (beats, total, o = {}) => {
  const lenOf = o.shotLen || 46, SEG = [];
  // snap every beat to the real start of its sentence (o.words = WORDS from words.js): a word that follows a full stop, a question or a pause
  const orig = beats.map((b) => b.f);
  if (o.words && o.words.length) { const W = o.words, starts = W.map((w, i) => (i === 0 || /[.?!…]["”']?$/.test(W[i - 1][0]) || /\.\.\.$/.test(W[i - 1][0]) || w[1] - W[i - 1][2] > 9) ? Math.round(w[1]) : null).filter((v) => v != null);
    let prev = -1; beats.forEach((b, i) => { if (i === 0) { prev = 0; return; } let best = b.f, bd = 1e9; for (const st of starts) { const d = Math.abs(st - b.f) + (st < b.f ? 4 : 0); if (d < bd && d < 75 && st > prev + 12) { bd = d; best = st; } }
      b.f = Math.max(prev + 12, best); prev = b.f; }); }
  const snap = beats.map((b) => b.f);
  /** actual frame -> the frame the story was written against (world events, kicks): piecewise linear between beats */
  const warp = (f) => { for (let i = snap.length - 1; i >= 0; i--) if (f >= snap[i]) { const n = i + 1 < snap.length ? i + 1 : -1; if (n < 0) return orig[i] + (f - snap[i]);
      const t = (f - snap[i]) / Math.max(1, snap[n] - snap[i]); return orig[i] + t * (orig[n] - orig[i]); } return f; };
  const unwarp = (g) => { for (let i = orig.length - 1; i >= 0; i--) if (g >= orig[i]) { const n = i + 1 < orig.length ? i + 1 : -1; if (n < 0) return snap[i] + (g - orig[i]);
      const t = (g - orig[i]) / Math.max(1, orig[n] - orig[i]); return snap[i] + t * (snap[n] - snap[i]); } return g; };
  beats.forEach((b) => { for (const c of Object.values(b.cast || {})) if (c.at && c.at.from) { c.at = { ...c.at, f0: unwarp(c.at.f0), f1: unwarp(c.at.f1) }; } for (const c of Object.values(b.cast || {})) if (c.act && c.act.f0 != null) c.act = { ...c.act, f0: unwarp(c.act.f0) }; });
  // full cast per beat (keep: inherit)
  beats.forEach((b, i) => { if (b.keep && i > 0) b.cast = { ...beats[i - 1].cast, ...(b.cast || {}) }; b.cast ||= {}; b.end = (beats[i + 1]?.f ?? total) - 1; });
  const R3 = (pl, x) => (Array.isArray(x) ? x : pl.at(x));
  const posOf = (b, c, f) => { const at = c.at; if (typeof at === 'function') return at(f); if (at && at.from) return lerp3(R3(b.pl, at.from), R3(b.pl, at.to), smooth(ramp(f, at.f0, at.f1))); return R3(b.pl, at); };
  const camPair = (b, k) => { const c = b.cams[k % b.cams.length]; return typeof c[0] === 'string' ? b.pl.cam(c[0]).map((v, j) => [v, b.pl.cam(c[1])[j]]) : [[c[0][0], c[1][0]], [c[0][1], c[1][1]]]; };
  beats.forEach((b, i) => {
    const a = b.f, e = b.end, n = Math.max(1, Math.round((e - a + 1) / (b.shotLen || lenOf)));
    for (let k = 0; k < n; k++) {
      const sa = a + Math.round((e - a + 1) * k / n), sb = a + Math.round((e - a + 1) * (k + 1) / n) - 1, mid = (sa + sb) / 2;
      let cam, focus;
      if (k > 0 && b.focus && b.cast[b.focus] && !(b.cams.length > k)) {                                     // close-up on the lead, swinging round it
        const fa = Array.isArray(b.focus) ? b.focus[k % b.focus.length] : b.focus, c = b.cast[fa] || b.cast[b.focus];
        const T = add3(posOf(b, c, mid), [0, 1.3 * (c.s || 1), 0]), wide = camPair(b, 0)[0][0], dx = wide[0] - T[0], dz = wide[2] - T[2], dl = Math.hypot(dx, dz) || 1;
        const others = Object.entries(b.cast).filter(([w]) => w !== fa).map(([, oc]) => posOf(b, oc, mid));
        const clear = (an, d) => { const cx = T[0] + Math.cos(an) * d, cz = T[2] + Math.sin(an) * d;                  // nobody between the lens and the face
          return others.every((q) => { const vx = cx - T[0], vz = cz - T[2], L2 = vx * vx + vz * vz, u = Math.max(0, Math.min(1, ((q[0] - T[0]) * vx + (q[2] - T[2]) * vz) / L2));
            return Math.hypot(T[0] + vx * u - q[0], T[2] + vz * u - q[2]) > 0.55 || u < 0.05; }); };
        const bd = b.pl.bounds, inB = (an, d) => !bd || (() => { const cx = T[0] + Math.cos(an) * d, cz = T[2] + Math.sin(an) * d; return cx > bd[0] && cx < bd[1] && cz > bd[2] && cz < bd[3]; })();
        let ang = Math.atan2(dz / dl, dx / dl); for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.0, -1.0, 1.4, -1.4, 1.9, -1.9]) if (clear(ang + off, 2.6) && inB(ang + off, 2.9) && inB(ang + off + 0.3, 2.9) && inB(ang + off - 0.3, 2.9)) { ang += off; break; }   // a side with room for the lens
        const sd = k % 2 ? 1 : -1, a0 = ang + sd * 0.3, a1 = ang + sd * 0.08, d0 = 2.8, d1 = 2.3;
        const p0 = [T[0] + Math.cos(a0) * d0, T[1] + 0.25, T[2] + Math.sin(a0) * d0], p1 = [T[0] + Math.cos(a1) * d1, T[1] + 0.12, T[2] + Math.sin(a1) * d1];
        if (b.pl.bounds) { const bd = b.pl.bounds; for (const q of [p0, p1]) { q[0] = Math.min(bd[1], Math.max(bd[0], q[0])); q[1] = Math.min(bd[4], q[1]); q[2] = Math.min(bd[3], Math.max(bd[2], q[2])); } }
        cam = move(p0, p1, T, T, [40, 35], [sd, 0]); focus = () => T;
      } else { const [p, l] = camPair(b, k), who = Object.values(b.cast);
        if (who.length && !b.freeLook) { const cen = who.map((c) => posOf(b, c, mid)).reduce((acc, q) => acc.map((v, j) => v + q[j] / who.length), [0, 0, 0]); cen[1] += 1.25;   // keep the actors in frame
          if (b.focus && b.cast[b.focus]) { const fp = posOf(b, b.cast[b.focus], mid); for (const j of [0, 2]) cen[j] = cen[j] * 0.4 + fp[j] * 0.6; }   // the lead sits near the centre, never on the edge
          for (const j of [0, 1]) l[j] = l[j].map((v, q) => v * 0.3 + cen[q] * 0.7);
          const spread = Math.max(...who.map((c) => { const q = posOf(b, c, mid); return Math.hypot(q[0] - cen[0], q[2] - cen[2]); }));
          for (const j of [0, 1]) {                                                                   // fit the whole cast in the narrow vertical frame: back off along the view until everyone is inside
            const lx = l[j][0] - p[j][0], lz = l[j][2] - p[j][2], ll = Math.hypot(lx, lz) || 1, F = [lx / ll, lz / ll], Rt = [F[1], -F[0]], lim = Math.tan(rx((b.fov || [44, 40])[j] / 2)) * 0.5625 * 0.72;
            let back = 0; for (const c of who) { const q = posOf(b, c, mid), qx = q[0] - p[j][0], qz = q[2] - p[j][2], dep = qx * F[0] + qz * F[1], lat = Math.abs(qx * Rt[0] + qz * Rt[1]);
              if (dep > 0.3) back = Math.max(back, lat / lim - dep); }
            if (back > 0) p[j] = [p[j][0] - F[0] * back, p[j][1] + back * 0.15, p[j][2] - F[1] * back]; }
          for (const j of [0, 1]) { const dx = p[j][0] - cen[0], dz = p[j][2] - cen[2], d = Math.hypot(dx, dz) || 1, need = spread + 2.2;   // never inside the group: step back just enough
            if (d < need) p[j] = [cen[0] + dx / d * need, Math.max(p[j][1], 1.4), cen[2] + dz / d * need];
            const lx = l[j][0] - p[j][0], lz = l[j][2] - p[j][2], ll = Math.hypot(lx, lz) || 1;
            if (who.some((c) => { const q = posOf(b, c, mid); return ((q[0] - p[j][0]) * lx + (q[2] - p[j][2]) * lz) / ll < 0.8; })) {   // someone behind the lens: back off along the view
              p[j] = [p[j][0] - lx / ll * 1.6, p[j][1], p[j][2] - lz / ll * 1.6]; } } }
        if (b.pl.bounds) { const bd = b.pl.bounds; for (const j of [0, 1]) p[j] = [Math.min(bd[1], Math.max(bd[0], p[j][0])), Math.min(bd[4], Math.max(0.4, p[j][1])), Math.min(bd[3], Math.max(bd[2], p[j][2]))]; }   // stay inside the set
        cam = move(p[0], p[1], l[0], l[1], b.fov || [44, 40], b.roll || [k % 2 ? 1 : -1, k % 2 ? -1 : 1]); }
      const newScene = k === 0 && i > 0 && beats[i - 1].pl !== b.pl;   // another set: teleport, hidden by a whip pan out of the old set and into the new one
      if (newScene && !b.cut) { const c0 = cam; cam = whipCam(c0, sa, sa + 9, -1, false); const P_ = SEG[SEG.length - 1]; if (P_) P_.cam = whipCam(P_.cam, P_.b - 8, P_.b, 1, true); }
      SEG.push({ id: (b.id || 'b' + i) + (k ? '_' + k : ''), a: sa, b: sb, set: b.set, cut: k === 0 && !!b.cut, cam, focus, cinf: b.cinf, tr: k === 0 && (b.cut || newScene) ? 0 : 16 });
    }
  });
  // per shot, decided once: slide faces apart on screen, then keep every head either fully in frame or fully out (no half heads on the edge)
  const segBeat = (sg) => { let r = beats[0]; for (const b of beats) if (sg.a >= b.f) r = b; return r; };
  for (const sg of SEG) { const b = segBeat(sg), mid = (sg.a + sg.b) / 2, C = sg.cam(mid, 0.5), entries = Object.entries(b.cast); sg.shift = {}; if (!entries.length) continue;
    const fx = C.look[0] - C.pos[0], fz = C.look[2] - C.pos[2], fl = Math.hypot(fx, fz) || 1, F = [fx / fl, fz / fl], Rt = [F[1], -F[0]], fov = C.fov || 40, lim = Math.tan(rx(fov / 2)) * 0.5625;
    const it = entries.map(([w, c]) => { const q = posOf(b, c, mid), dx = q[0] - C.pos[0], dz = q[2] - C.pos[2]; return { w, q, fixed: !!(c.fixed || c.still || c.check === false || c.pose === 'sit' || (typeof c.at === 'string' && /throne|judge|helm|witness|cell|guardL|guardR/.test(c.at))), dep: dx * F[0] + dz * F[1], lat: dx * Rt[0] + dz * Rt[1], sh: 0 }; }).filter((o) => o.dep > 0.4);
    it.sort((p_, q_) => p_.dep - q_.dep);
    for (const u of [0.5, 0.08, 0.92, 0.3, 0.7]) {                                                    // faces apart all through the shot: the camera moves and people walk
      const fu = sg.a + (sg.b - sg.a) * u, Cu = sg.cam(fu, u), gx = Cu.look[0] - Cu.pos[0], gz = Cu.look[2] - Cu.pos[2], gl = Math.hypot(gx, gz) || 1, Fu = [gx / gl, gz / gl], Ru = [Fu[1], -Fu[0]];
      for (const o of it) { const c = b.cast[o.w], q = posOf(b, c, fu), sx = (o.sh * Rt[0]), sz = (o.sh * Rt[1]), dx = q[0] + sx - Cu.pos[0], dz = q[2] + sz - Cu.pos[2];
        o.du = Math.max(0.4, dx * Fu[0] + dz * Fu[1]); o.lu = dx * Ru[0] + dz * Ru[1]; o.k = Rt[0] * Ru[0] + Rt[1] * Ru[1] || 1; }
    for (let rep = 0; rep < 10; rep++) for (let i = 0; i < it.length; i++) for (let j = i + 1; j < it.length; j++) { const A = it[i], Bq = it[j]; if (Math.abs(A.q[1] - Bq.q[1]) > 0.6) continue;
      const xa = A.lu / A.du, xb = Bq.lu / Bq.du, need = 0.7 / A.du * 0.5 + 0.7 / Bq.du * 0.5, d = xb - xa; if (Math.abs(d) >= need) continue;
      const bd = b.pl.floor || b.pl.bounds, okAt = (o, sh) => { if (Math.abs(sh) > 1.6) return false; const q = o.q, x = q[0] + Rt[0] * sh, z = q[2] + Rt[1] * sh;   // stay on the floor of the set, clear of its walls
        return !bd || (x > bd[0] + 0.5 && x < bd[1] - 0.5 && z > bd[2] + 0.5 && z < bd[3] - 0.5); };
      const tries = []; for (const mv of [Bq, A]) if (!mv.fixed) for (const sgn0 of [1, -1]) { const sgn = sgn0 * (mv === Bq ? 1 : -1) * (d >= 0 ? 1 : -1) || 1, add = sgn * (need - Math.abs(d) + 0.02) * mv.du / mv.k;
        if (okAt(mv, mv.sh + add)) tries.push({ mv, add, cost: Math.abs(add) * (sgn0 > 0 ? 1 : 1.8) }); }
      tries.sort((p_, q_) => p_.cost - q_.cost); const t0 = tries[0]; if (t0) { t0.mv.sh += t0.add; t0.mv.lu += t0.add * t0.mv.k; } } }
    let look = 0;                                                                                   // lateral nudge of the look point (metres at 1 m)
    const lead = b.focus && it.find((o) => o.w === (Array.isArray(b.focus) ? b.focus[0] : b.focus));
    const hr = (o) => 0.34 / (lim * o.dep);                                                         // head radius as a fraction of the half frame width
    for (let rep = 0; rep < 4; rep++) { const bad = it.map((o) => ({ o, x: ((o.lat + o.sh) / o.dep - look) / lim, r: hr(o) })).find((e) => Math.abs(e.x) + e.r > 0.96 && Math.abs(e.x) - e.r < 1.04);
      if (!bad) break; const sgn = Math.sign(bad.x), inc = (Math.abs(bad.x) + bad.r - 0.92) * lim, exc = (1.08 + bad.r - Math.abs(bad.x)) * lim;
      look += bad.o === lead || inc <= exc * 1.3 ? sgn * inc : -sgn * exc; }
    if (lead) { const lx = ((lead.lat + lead.sh) / lead.dep - look) / lim, room = Math.max(0, 0.9 - hr(lead)); if (Math.abs(lx) > room) look += (lx - Math.sign(lx) * room) * lim; }   // the lead is always whole
    look = Math.max(-lim * 0.7, Math.min(lim * 0.7, look));   // never swing the view off the set
    for (const o of it) if (o.sh) sg.shift[o.w] = [Rt[0] * o.sh, Rt[1] * o.sh];
    if (look) { const cam0 = sg.cam; sg.cam = (f, u) => { const c = cam0(f, u), dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], d = Math.hypot(dx, dz) || 1, r = [dz / d, -dx / d];
        return { ...c, look: [c.look[0] + r[0] * look * d, c.look[1], c.look[2] + r[1] * look * d] }; }; } }
  const segOf = (f) => { let r = SEG[0]; for (const sg of SEG) if (f >= sg.a) r = sg; return r; };
  const beatAt = (f) => { let r = beats[0]; for (const b of beats) if (f >= b.f) r = b; return r; };
  const castAt = (f) => { const b = beatAt(f), out = []; let i = 0;
    for (const [who, c] of Object.entries(b.cast)) { i++; const pos = [...posOf(b, c, f)], base = pos[1], moving = c.at && c.at.from && f > c.at.f0 && f < c.at.f1;
      const ex = Array.isArray(c.expr) ? cyc(f, i, c.expr, c.per || 18) : c.expr || cyc(f, i, ['smile', 'think', 'grin'], 24);
      const opts = { expr: ex, R: c.R ?? (c.still ? 'hang' : cyc(f, i * 3, GEST_R, 26)), L: c.L ?? (c.still ? 'hang' : cyc(f, i * 5 + 2, GEST_L, 30)) };
      if (!c.still && c.L != null && c.R != null && !moving) opts.look = c.look ?? look(f, i * 3, 0.5);   // posed arms: the eyes keep moving
      let acRoll; const ac = actOf(c, f, i); if (ac) { const { hop, roll, ...rest } = ac; Object.assign(opts, rest); if (c.R != null) opts.R = c.R; if (c.L != null) opts.L = c.L; if (hop) pos[1] += hop; acRoll = roll; }
      for (const k of ['propS', 'propB', 'stance', 'lean', 'angR', 'angL', 'talk', 'headTilt']) if (c[k] != null) opts[k] = typeof c[k] === 'function' ? c[k](f) : c[k];
      if (c.propR) opts.propR = c.propR; if (c.propL) opts.propL = c.propL; if (moving && !(ac && ac.walk != null)) opts.walk = walkPh(f, 0.09, i * 0.3); if (c.pose) opts.pose = c.pose; if (c.look != null) opts.look = c.look;
      const sh = segOf(f).shift?.[who]; if (sh) { pos[0] += sh[0]; pos[2] += sh[1]; }
      out.push({ who, fixed: !!(c.fixed || c.still || base > 0.25 || c.check === false), pos: [pos[0], pos[1] + (c.y || 0), pos[2]], opts, extra: { ...(acRoll ? { roll: acRoll } : {}), ...(c.s ? { s: c.s } : {}), ...(c.flip ? { flip: true } : {}), ...(c.check === false ? { check: false } : {}) } }); }
    return out; };
  return { SEG, castAt, beatAt, warp, unwarp };
};
/** keep faces apart on screen: for camera state C, an actor whose head would sit behind another's is slid sideways just enough (max 0.9 m) */
export const declutter = (list, C) => { if (!C) return list; const fx = C.look[0] - C.pos[0], fz = C.look[2] - C.pos[2], fl = Math.hypot(fx, fz) || 1, F = [fx / fl, fz / fl], Rt = [F[1], -F[0]];
  const items = list.map((a) => { const dx = a.pos[0] - C.pos[0], dz = a.pos[2] - C.pos[2]; return { a, depth: dx * F[0] + dz * F[1], lat: dx * Rt[0] + dz * Rt[1] }; }).filter((o) => o.depth > 0.5);
  items.sort((p, q) => p.depth - q.depth);
  for (let it = 0; it < 2; it++) for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i], Bq = items[j], dy = Math.abs(A.a.pos[1] - Bq.a.pos[1]); if (dy > 0.6) continue;
    const xa = A.lat / A.depth, xb = Bq.lat / Bq.depth, need = 0.5 * (0.6 / A.depth + 0.6 / Bq.depth), d = xb - xa; if (Math.abs(d) >= need) continue;
    const mover = Bq.a.fixed ? (A.a.fixed ? null : A) : Bq; if (!mover) continue;
    const sg = (mover === Bq ? 1 : -1) * (d >= 0 ? 1 : -1), shift = Math.max(-1.4, Math.min(1.4, sg * (need - Math.abs(d)) * mover.depth));
    mover.lat += shift; mover.a.pos = [mover.a.pos[0] + Rt[0] * shift, mover.a.pos[1], mover.a.pos[2] + Rt[1] * shift]; }
  return list; };

