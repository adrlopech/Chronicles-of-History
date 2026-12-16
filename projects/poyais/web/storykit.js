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
