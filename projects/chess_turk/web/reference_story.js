// Shot plan for "Tesla's Radio Boat" (1898), timed to Raw/voice_tight.wav (43.18 s; last word ends 42.92 s) at 30 fps.
// Word start frames (Whisper): In@0 1898@4 | Nikola@49 Tesla@57 puts@68 four-foot@84 steel@104 boat@112 pool@134 | and@159 tells@166 crowd@176 ask@196 questions@207 |
// And@264 boat@270 answers@275 | You see@330 nobody@338 board@357 | No ropes@382 no wires@404 | Some@450 steering@470 mind@489 |
// Half@519 laugh@544 | other@574 run@598 | Tesla@626 smiles@639 moves@672 tiny@686 lever@693 | Wait@721 lever@744 |
// Back@772 New York@791 lab@801 | built@818 little box@826 shoots@850 invisible@856 radio@864 waves@881 straight@894 boat@932 |
// Even@957 patent@964 office@970 believe@990 | until@1002 see@1032 move@1042 | Today@1073 little box@1098 lives@1111 TV@1136 remote@1144 |
// every drone@1177 | and every toy car@1215 lost@1254 under@1265 couch@1282 (ends 42.92 s -> cut at 1297).
export const FPS = 30, TOTAL = 1297;
const LAB_X = 60, HOME_X = 120;

export const SHOTS = [
  { id: 'hook', a: 0, b: 48, light: 'hall' }, { id: 'tesla', a: 49, b: 99, light: 'hall' }, { id: 'ruler', a: 100, b: 158, light: 'hall' },
  { id: 'reveal', a: 159, b: 210, light: 'hall' }, { id: 'ask', a: 211, b: 262, light: 'hall' }, { id: 'answer', a: 263, b: 329, light: 'hall' },
  { id: 'board', a: 330, b: 380, light: 'hall' }, { id: 'wires', a: 381, b: 446, light: 'hall' }, { id: 'mind', a: 447, b: 518, light: 'hall' },
  { id: 'laugh', a: 519, b: 570, light: 'hall' }, { id: 'run', a: 571, b: 625, light: 'hall' }, { id: 'smile', a: 626, b: 689, light: 'hall' },
  { id: 'lever', a: 690, b: 720, light: 'hall' }, { id: 'wait', a: 721, b: 771, light: 'hall' },
  { id: 'lab', a: 772, b: 816, light: 'lab' }, { id: 'built', a: 817, b: 880, light: 'lab' }, { id: 'waves', a: 881, b: 952, light: 'lab' },
  { id: 'office', a: 953, b: 1001, light: 'lab' }, { id: 'move', a: 1002, b: 1072, light: 'lab' },
  { id: 'today', a: 1073, b: 1140, light: 'home' }, { id: 'tv', a: 1141, b: 1176, light: 'home' }, { id: 'drone', a: 1177, b: 1214, light: 'home' },
  { id: 'car', a: 1215, b: 1296, light: 'home' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const add3 = (a, b) => a.map((v, i) => v + b[i]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;           // quantise card states (never coarser than 0.02)
const q2 = (x) => Math.round(x * 50) / 50;

// ---------- lights ----------
export const LIGHTS = {
  hall: { az: 120, el: 62, sky: '#fff4e0', ground: '#c8a880', hemi: 1.3, sun: '#fff1dc', sunI: 1.5, fog: '#f3e6d0', fogNear: 30, fogFar: 160,
    skyTop: '#7fb8ea', skyHor: '#d8ecf8', sat: 1.12, waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff', vig: 0.2, shadowExt: 14 },
  lab: { az: 200, el: 58, sky: '#eef2ff', ground: '#a8846a', hemi: 1.35, sun: '#fff0dc', sunI: 1.35, fog: '#e0d8cc', fogNear: 18, fogFar: 90,
    skyTop: '#7fb8ea', skyHor: '#d8ecf8', sat: 1.14, waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff', vig: 0.24, shadowExt: 9 },
  home: { az: 60, el: 60, sky: '#ffffff', ground: '#e0ccb0', hemi: 1.4, sun: '#fff6e8', sunI: 1.3, fog: '#f4f0ea', fogNear: 18, fogFar: 70,
    skyTop: '#7fb8ea', skyHor: '#d8ecf8', sat: 1.1, waterDeep: '#2f86a8', waterShal: '#6fd0e0', glint: '#f0fbff', vig: 0.18, shadowExt: 7 },
};
export const lightFor = (S) => LIGHTS[S.light];

// ---------- the boat ----------
const POOL_Y = 0.47, TANK = { x: LAB_X + 0.6, z: 0.9, y: 0.4 };
const hallPath = (f) => { const t = f / 30, w = 0.42; return [3.7 * Math.sin(w * t + 0.4), 1.75 * Math.sin(2 * w * t + 0.4)]; };
const SPIN = [700, 726];
export const boatAt = (f) => {
  const S = shotAt(f);
  if (S.light === 'hall') {
    const [x, z] = hallPath(f), [x1, z1] = hallPath(f + 1);
    let yaw = Math.atan2(-(z1 - z), x1 - x); const sp = Math.hypot(x1 - x, z1 - z) * 30;
    yaw += Math.PI * 2 * smooth(ramp(f, SPIN[0], SPIN[1]));                               // the lever: the boat pirouettes
    const answer = f >= 270 && f < 330, blink = answer ? Math.floor((f - 270) / 6) % 2 === 0 : (f >= 693 && f < 740 ? Math.floor(f / 4) % 2 === 0 : f % 60 < 40);
    return { x, y: POOL_Y + 0.012 * Math.sin(f * 0.3), z, yaw, roll: 0.06 * Math.sin(f * 0.21), pitch: 0.03 * Math.sin(f * 0.27), sp, lamps: blink, lamps2: answer ? !blink : blink };
  }
  if (S.light === 'lab') {
    const go = f >= 935 ? (f >= 1032 ? 1 : 0.25 * smooth(ramp(f, 935, 960))) : 0;
    const t = f >= 1032 ? (f - 1032) / 30 : 0;
    const x = TANK.x + (f >= 1032 ? 0.55 * Math.sin(2.6 * t) : 0.12 * go * Math.sin(f * 0.1)), z = TANK.z + (f >= 1032 ? 0.22 * Math.sin(5.2 * t) : 0);
    const dx = f >= 1032 ? 0.55 * 2.6 * Math.cos(2.6 * t) : 0.01, dz = f >= 1032 ? 0.22 * 5.2 * Math.cos(5.2 * t) : 0;
    return { x, y: TANK.y + 0.01 * Math.sin(f * 0.3), z, yaw: Math.atan2(-dz, dx), roll: 0.05 * Math.sin(f * 0.2), sp: f >= 1032 ? 1.2 : 0.1, lamps: f >= 932 ? f % 8 < 5 : false };
  }
  return null;
};

// ---------- cast (same designs as tesla_boat_cast.js, plus colour variants for the crowd) ----------
const CAST = {
  tesla: { outfit: 'tesla', hairStyle: 'teslahair', hair: '#1f1a1c', moustache: '#1f1a1c', shoes: '#1a1416' },
  bowler: { outfit: 'suit', top: '#6b4e36', tie: '#2e5a7a', hat: 'bowler', moustache: '#5a3b2a', shoes: '#3a2418' },
  bowler2: { outfit: 'suit', top: '#3e5a3a', tie: '#b5463a', hat: 'bowler', hatCol: '#5a3a24', shoes: '#2a2018' },
  bowler3: { outfit: 'suit', top: '#5a4a7a', tie: '#f2c14e', hat: 'bowler', moustache: '#2b211c', shoes: '#2a2018' },
  lady: { outfit: 'dress', top: '#2f7f7a', hairStyle: 'ladyhat', hatCol: '#6a3f7a', hair: '#6b4226' },
  lady2: { outfit: 'dress', top: '#b5463a', hairStyle: 'ladyhat', hatCol: '#2f5f9a', hair: '#2b211c' },
  lady3: { outfit: 'dress', top: '#d9a441', hairStyle: 'ladyhat', hatCol: '#3f8f4f', hair: '#8a5a32' },
  tophat: { outfit: 'suit', top: '#2b2f3d', tie: '#b52a32', hat: 'tophat', goatee: '#7a7068', shoes: '#141218' },
  tophat2: { outfit: 'suit', top: '#7a2f3a', tie: '#2b2f3d', hat: 'tophat', moustache: '#c9c2b8', shoes: '#141218' },
  newsboy: { kid: true, outfit: 'tee', top: '#d9a441', pants: '#4a5a7a', hat: 'flatcap', hatCol: '#8a6a4a' },
  examiner: { outfit: 'suit', top: '#7a7f8a', tie: '#2b2f3d', hairStyle: 'bald', hair: '#c9c2b8', glasses: 'round', moustache: '#c9c2b8' },
  kid: { kid: true, outfit: 'hoodie', top: '#e0583a', print: '#f2c14e', hairStyle: 'curly', hair: '#2b211c', shoes: '#3a6fd1' },
};
const blinkAt = (f, seed) => { const per = 46 + (seed * 17) % 37, ph = (f + seed * 13) % per; return ph < 3; };
const card = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => { const g = p.g; g.save(); g.translate(300, 975); g.scale(1.15, 1.15); T.rick(g, CAST[who], o); g.restore(); }, x: pos[0], y: pos[1], z: pos[2], ...extra });
const arm = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : { a, b, t: q2(t) });
const look = (f, seed, amp = 0.5) => q2(amp * Math.sin(f * 0.045 + seed) * (Math.sin(f * 0.013 + seed * 2) > -0.2 ? 1 : -1));
const exprCycle = (f, seed, list, per = 16) => list[Math.floor((f + seed * 7) / per) % list.length];

// hall positions
const TESLA = [-4.3, 0, 3.95], NEWS = [-5.5, 0, 4.55];
const FAR = [['bowler', -3.3], ['lady', -1.9], ['tophat', -0.4], ['bowler2', 1.1], ['lady2', 2.5], ['bowler3', 3.9]];
const SIDE = [['tophat2', -7.25, -1.2], ['lady3', -7.2, 1.0], ['bowler', 7.25, -0.9], ['lady', 7.2, 1.2]];

// ---------- cameras: one continuous flight per set (2 hard cuts in total, both on word onsets) ----------
const boatP = (f, dy = 0) => { const b = boatAt(f); return [b.x, b.y + dy, b.z]; };
const sideOf = (f, d, h, ang = 1.2) => { const b = boatAt(f), a = b.yaw + ang; return [b.x + Math.cos(a) * d, b.y + h, b.z - Math.sin(a) * d]; };
const runX = (f) => lerp(-1.6, 6.2, smooth(ramp(f, 578, 625)));
const carAt = (f) => { const t = smooth(ramp(f, 1212, 1276)); const p0 = [HOME_X + 3.4, 0.9], p1 = [HOME_X + 1.6, -0.4], p2 = [HOME_X - 0.28, -3.45];
  const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], z = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
  const t2 = Math.min(1, t + 0.01), x2 = (1 - t2) ** 2 * p0[0] + 2 * (1 - t2) * t2 * p1[0] + t2 * t2 * p2[0], z2 = (1 - t2) ** 2 * p0[1] + 2 * (1 - t2) * t2 * p1[1] + t2 * t2 * p2[1];
  return { x, z, yaw: Math.atan2(-(z2 - z), x2 - x + 1e-6) }; };
const droneAt = (f) => { const t = smooth(ramp(f, 1168, 1222)); const x = lerp(HOME_X - 3.4, HOME_X + 1.4, t), z = lerp(1.6, -2.3, t) + 0.5 * Math.sin(t * Math.PI), y = 1.75 - 0.35 * t + 0.04 * Math.sin(f * 0.25);
  return { x, y, z, yaw: -0.8 + 0.3 * Math.sin(f * 0.05), tilt: 0.25 * (1 - t), bank: 0.15 * Math.sin(f * 0.1) }; };

const SEG = [
  { a: 0, b: 48, cam: (f) => { const u = ramp(f, 0, 48); return { pos: sideOf(f, lerp(2.0, 2.5, u), lerp(0.62, 0.95, u), 1.15), look: boatP(f + 6, 0.2), fov: 46, roll: lerp(5, -2, u) }; } },
  { a: 49, b: 99, tr: 12, cam: (f) => { const u = smooth(ramp(f, 49, 99)); return { pos: lerp3([-2.55, 1.6, 7.7], [-2.95, 1.52, 7.0], u), look: [-4.35, 1.2, 3.9], fov: 35, roll: lerp(-1.5, 1.5, u) }; } },
  { a: 100, b: 158, tr: 12, cam: (f) => ({ pos: sideOf(f, 1.55, 0.62, 1.3), look: boatP(f + 4, 0.28), fov: 42, roll: 2 * Math.sin(f * 0.05) }) },
  { a: 159, b: 210, tr: 8, cam: (f) => { const u = smooth(ramp(f, 162, 210)); return { pos: lerp3(sideOf(159, 1.55, 0.62, 1.3), [0.6, 6.6, 13.2], u), look: lerp3(boatP(f, 0.28), [0, 0.9, -2.2], u), fov: lerp(42, 50, u), roll: lerp(2, 0, u) }; } },
  { a: 211, b: 262, tr: 12, cam: (f) => { const u = smooth(ramp(f, 211, 262)); return { pos: lerp3([0.2, 1.75, 1.3], [1.1, 1.72, 0.9], u), look: lerp3([-0.6, 1.3, -5.2], [0.3, 1.3, -5.2], u), fov: 44, roll: lerp(-2, 1, u) }; } },
  { a: 263, b: 329, tr: 10, cam: (f) => { const u = smooth(ramp(f, 263, 329)), b = boatP(f); return { pos: add3(b, [lerp(0.95, 0.7, u), lerp(0.78, 0.62, u), lerp(2.2, 1.65, u)]), look: add3(b, [0, 0.42, -0.25]), fov: 44, roll: lerp(1, -2, u) }; } },
  { a: 330, b: 380, tr: 10, cam: (f) => { const b = boatP(f), a = 0.9 + (f - 330) * 0.03; return { pos: add3(b, [Math.cos(a) * 1.15, 1.9, Math.sin(a) * 1.15]), look: add3(b, [0, 0.2, 0]), fov: 46, roll: -3 + (f - 330) * 0.06 }; } },
  { a: 381, b: 446, tr: 12, cam: (f) => { const u = smooth(ramp(f, 381, 446)); return { pos: lerp3([3.4, 1.05, 6.5], [0.5, 0.95, 6.6], u), look: lerp3([1.6, 0.45, 3.5], [0.6, 0.55, 1.4], u), fov: 42, roll: lerp(2, -1, u) }; } },
  { a: 447, b: 518, tr: 12, cam: (f) => { const u = smooth(ramp(f, 447, 518)); return { pos: lerp3([-2.3, 1.62, 6.5], [-3.3, 1.55, 7.0], u), look: [-4.75, 1.25, 3.4], fov: 34, roll: lerp(-2, 2, u) }; } },
  { a: 519, b: 570, tr: 12, cam: (f) => { const u = smooth(ramp(f, 519, 570)); return { pos: lerp3([-2.2, 1.65, -1.4], [0.6, 1.62, -1.6], u), look: lerp3([-2.6, 1.3, -5.1], [0.2, 1.3, -5.1], u), fov: 40, roll: lerp(2, -2, u) }; } },
  { a: 571, b: 625, tr: 8, cam: (f) => { const x = runX(f); return { pos: [x - 0.9, 1.5, -1.9], look: [x + 0.6, 1.05, -5.6], fov: 42, roll: -3 }; } },
  { a: 626, b: 689, tr: 10, cam: (f) => { const u = smooth(ramp(f, 626, 689)); return { pos: lerp3([-3.45, 1.52, 5.6], [-3.7, 1.5, 5.25], u), look: [-4.3, 1.3, 3.95], fov: 30, roll: lerp(1.5, -1, u) }; } },
  { a: 690, b: 720, tr: 8, cam: (f) => { const u = smooth(ramp(f, 690, 720)); return { pos: lerp3([-3.7, 1.3, 5.95], [-3.85, 1.25, 5.65], u), look: [-4.25, 1.15, 3.95], fov: 36, roll: lerp(-2, 2, u) }; } },
  { a: 721, b: 771, tr: 8, cam: (f) => { const u = smooth(ramp(f, 721, 760)); return { pos: lerp3([0.9, 1.75, 1.0], [0.0, 1.62, -1.4], u), look: [-0.9, 1.35, -5.1], fov: lerp(42, 32, u), roll: lerp(0, -3, u) }; } },
  // CUT 1 at 772 "Back"
  { a: 772, b: 816, cut: true, cam: (f) => { const u = smooth(ramp(f, 772, 816)); return { pos: lerp3([57.35, 1.62, -2.85], [60.6, 2.3, 3.5], u), look: lerp3([57.62, 1.12, -4.15], [59.8, 1.3, -2.3], u), fov: lerp(40, 50, u), roll: lerp(-3, 0, u) }; } },
  { a: 817, b: 880, tr: 12, cam: (f) => { const u = smooth(ramp(f, 817, 880)); return { pos: lerp3([58.7, 1.55, -0.8], [57.1, 1.6, -0.6], u), look: [57.2, 1.25, -3.4], fov: 38, roll: lerp(2, -2, u) }; } },
  { a: 881, b: 952, tr: 10, cam: (f) => { const u = smooth(ramp(f, 885, 945)), w = lerp3(WSRC, TANKBOAT, u); return { pos: add3(w, [lerp(1.4, 0.9, u), lerp(0.55, 0.65, u), lerp(1.2, 1.5, u)]), look: add3(w, [0, 0.05, 0]), fov: 44, roll: lerp(-3, 2, u) }; } },
  { a: 953, b: 1001, tr: 12, cam: (f) => { const u = smooth(ramp(f, 953, 1001)); return { pos: lerp3([60.7, 1.65, 4.75], [60.9, 1.6, 4.5], u), look: [60.75, 1.0, 0.4], fov: 50, roll: lerp(-1, 1, u) }; } },
  { a: 1002, b: 1072, tr: 12, cam: (f) => { const u = smooth(ramp(f, 1002, 1034)), v = smooth(ramp(f, 1036, 1060)); const p1 = lerp3([60.0, 0.95, 2.85], [60.9, 1.0, 2.75], u);
    return { pos: lerp3(p1, [60.8, 1.72, 4.7], v), look: lerp3(boatP(f, 0.2), [60.8, 1.3, 0.6], v), fov: lerp(42, 50, v), roll: lerp(2, -1, u) }; } },
  // CUT 2 at 1073 "Today"
  { a: 1073, b: 1140, cut: true, cam: (f) => { const u = smooth(ramp(f, 1073, 1140)); return { pos: lerp3([118.2, 1.12, 0.7], [118.9, 1.05, 0.15], u), look: lerp3([119.4, 0.9, -3.0], [119.8, 0.9, -2.8], u), fov: 44, roll: lerp(-2, 1, u) }; } },
  { a: 1141, b: 1176, tr: 9, cam: (f) => { const u = smooth(ramp(f, 1141, 1176)); return { pos: lerp3([121.0, 1.28, -2.3], [121.7, 1.25, -2.0], u), look: [124.75, 1.2, -1.0], fov: 42, roll: lerp(2, -1, u) }; } },
  { a: 1177, b: 1214, tr: 9, cam: (f) => { const d = droneAt(f); return { pos: [d.x - 0.95, d.y + 0.22, d.z + 1.15], look: [d.x, d.y, d.z], fov: 46, roll: 3 * Math.sin(f * 0.07) }; } },
  { a: 1215, b: 1296, tr: 10, cam: (f) => { const c = carAt(f), v = smooth(ramp(f, 1262, 1290)); const chase = [c.x + 0.6, 0.22, Math.max(c.z + 0.85, -1.9)];
    return { pos: lerp3(chase, [HOME_X + 0.12, 0.05, -2.25], v), look: lerp3([c.x, 0.06, c.z], [HOME_X + 0.1, 0.04, -3.45], v), fov: lerp(46, 62, v), roll: lerp(3, 0, v) }; } },
];
const WSRC = [LAB_X - 2.4 + 0.19, 1.83, -4.25], TANKBOAT = [TANK.x, TANK.y + 0.3, TANK.z];
const KICKS = [{ f: 693, a: 0.035 }, { f: 1042, a: 0.04 }, { f: 1276, a: 0.03 }];
export const camAt = (f) => {
  const i = Math.max(0, SEG.findIndex((s) => f >= s.a && f <= s.b)), s = SEG[i];
  let c = s.cam(f);
  if (i > 0 && !s.cut && s.tr && f < s.a + s.tr) { const p = SEG[i - 1].cam(SEG[i - 1].b), t = smooth((f - s.a + 1) / s.tr);
    c = { pos: lerp3(p.pos, c.pos, t), look: lerp3(p.look, c.look, t), fov: lerp(p.fov, c.fov, t), roll: lerp(p.roll || 0, c.roll || 0, t) }; }
  // subtle handheld + impact shakes
  const hh = 0.006 * dist(c.pos, c.look) ** 0.5;
  c.look = [c.look[0] + hh * Math.sin(f * 0.13), c.look[1] + hh * Math.sin(f * 0.171 + 1), c.look[2] + hh * Math.sin(f * 0.11 + 2)];
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 8) { const sh = (d % 2 ? -1 : 1) * k.a * (1 - d / 8); c.look = [c.look[0] + sh, c.look[1] + sh * 1.5, c.look[2]]; c.roll = (c.roll || 0) + sh * 30; } }
  c.flash = 0;
  return c;
};

// ---------- lens ----------
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), L = C.look;
  const focusOn = (p, k = 8) => ({ focus: dist(C.pos, p), cinf: k });
  switch (S.id) {
    case 'hook': case 'ruler': case 'answer': case 'board': return focusOn(boatP(f, 0.25), 9);
    case 'tesla': case 'smile': return focusOn([TESLA[0], 1.3, TESLA[2]], 9);
    case 'reveal': return { focus: dist(C.pos, L), cinf: lerp(9, 3, smooth(ramp(f, 165, 205))) };
    case 'lever': return focusOn([-4.2, 0.98, 3.95], 12);
    case 'waves': return focusOn(C.look, 9);
    case 'drone': return focusOn(C.look, 9);
    case 'car': return focusOn(C.look, 11);
  }
  return focusOn(L, 7);
};

// ---------- world state ----------
const wavesFrom = (f, f0, src, dst, n = 7, speed = 0.022) => {
  const out = []; for (let i = 0; i < n; i++) { const t = ((f - f0) * speed + i / n) % 1; if (f - f0 < i / n / speed) continue;
    const p = lerp3(src, dst, t); out.push({ x: p[0], y: p[1], z: p[2], s: 0.06 + 0.22 * Math.sin(Math.PI * t) + 0.05 * t, tx: dst[0], ty: dst[1], tz: dst[2] }); }
  return out;
};
const sparksAt = (f) => { // jagged 3D bolts off the coil top (re-rolled every 2 frames)
  const seed = Math.floor(f / 2), r = (k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, top = [LAB_X + 4.6, 2.2, -2.6], out = [];
  for (let b = 0; b < 4; b++) { const a = r(b) * Math.PI * 2, up = 0.2 + r(b + 9) * 0.8, len = 0.5 + r(b + 20) * 0.7, pts = []; const R = 0.42;
    let p = [top[0] + Math.cos(a) * R, top[1] + 0.05, top[2] + Math.sin(a) * R]; pts.push(p);
    for (let k = 1; k <= 5; k++) { p = [p[0] + Math.cos(a) * len / 5 + (r(b * 7 + k) - 0.5) * 0.14, p[1] + up * len / 5 + (r(b * 11 + k) - 0.5) * 0.14, p[2] + Math.sin(a) * len / 5 + (r(b * 13 + k) - 0.5) * 0.14]; pts.push(p); }
    out.push(pts); }
  return out;
};
export const worldAt = (f) => {
  const S = shotAt(f), W = { boat: boatAt(f) };
  if (W.boat && W.boat.sp > 0.3) { // wake rings + bow foam from the boat's own past path
    W.ripples = []; for (let i = 0; i < 10; i++) { const k = i * 5 + (f % 5); const b = boatAt(Math.max(0, f - k)); if (shotAt(Math.max(0, f - k)).light !== S.light) continue; W.ripples.push({ x: b.x, y: b.y - 0.005, z: b.z, s: 0.12 + k * 0.022, a: 0.75 * (1 - k / 52) }); }
    const b = W.boat; W.foam = []; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, back = 0.1 * (i >> 1); W.foam.push({ x: b.x + Math.cos(b.yaw) * (0.6 - back) + Math.sin(b.yaw) * s * (0.1 + back * 0.6), y: b.y + 0.02 + 0.02 * Math.sin(f * 0.9 + i), z: b.z - Math.sin(b.yaw) * (0.6 - back) + Math.cos(b.yaw) * s * (0.1 + back * 0.6), s: 0.6 + 0.4 * Math.sin(f * 0.7 + i * 2) }); }
  }
  if (S.id === 'ruler') { const b = W.boat, a = b.yaw + 1.3 + Math.PI, x = b.x + Math.cos(a) * 0.3, z = b.z - Math.sin(a) * 0.3, c = camAt(f).pos; W.ruler = { x, y: b.y + 0.45, z, yaw: Math.atan2(c[0] - x, c[2] - z) }; }
  const HAND = [TESLA[0] + 0.12, 1.12, TESLA[2] + 0.05];
  if (S.id === 'lever' || S.id === 'wait' || (S.id === 'smile' && f > 676)) W.waves = wavesFrom(f, 676, HAND, boatP(f, 0.5), 6, 0.03);
  if (S.light === 'lab') { W.sparks = sparksAt(f); W.lever = f >= 905; }
  if (S.id === 'waves' || S.id === 'move') W.waves = wavesFrom(f, 892, WSRC, TANKBOAT, 7, 0.024);
  if (S.id === 'move') { const k = ramp(f, 1040, 1050); W.stamp = f < 1040 ? 0 : k < 1 ? 1.18 * Math.sin(k * Math.PI / 2) : 1 + 0.18 * Math.exp(-(f - 1050) * 0.25) * Math.cos((f - 1050) * 0.8); }
  if (S.light === 'home') {
    W.channel = f < 1098 ? 0 : f < 1146 ? 1 : f < 1160 ? 2 : (Math.floor((f - 1160) / 20) % 3);
    W.drone = droneAt(Math.max(1168, f)); if (f < 1168) W.drone = { ...droneAt(1168) };
    W.car = f >= 1150 ? carAt(f) : { ...carAt(1212) };
    const KIDR = [HOME_X - 0.15, 0.95, -2.95];
    if (S.id === 'tv') W.waves = wavesFrom(f, 1141, KIDR, [HOME_X + 4.7, 1.2, -1.0], 6, 0.035);
    if (S.id === 'drone') W.waves = wavesFrom(f, 1177, KIDR, [W.drone.x, W.drone.y, W.drone.z], 5, 0.04);
    if (S.id === 'car' && f < 1262) W.waves = wavesFrom(f, 1215, KIDR, [W.car.x, 0.1, W.car.z], 5, 0.04);
    if (S.id === 'car' && f >= 1274) { const k = (f - 1274) / 12; W.foam = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; W.foam.push({ x: W.car.x + Math.cos(a) * 0.1 * (1 + k * 2), y: 0.04 + 0.05 * Math.sin(Math.min(1, k) * Math.PI), z: W.car.z + Math.sin(a) * 0.08 * (1 + k * 2), s: Math.max(0, 1 - k) * 0.9 }); } }
  }
  return W;
};

// ---------- actors (2D cards, faces always pure white) ----------
export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], P = (who, o, pos, extra) => out.push(card(T, who, o, pos, extra));
  const crowd = (exprFor, armsFor, bob = 0) => {
    FAR.forEach(([who, x], i) => { const e = exprFor(i); const [L, R] = armsFor(i); const b = bob ? q(Math.abs(Math.sin((f + i * 5) * 0.5)) * bob, 3) : 0;
      P(who, { expr: e, L, R, look: look(f, i, 0.4), blink: blinkAt(f, i + 3) && !['laugh', 'beam'].includes(e), squash: b ? q2(b * 2) : 0 }, [x, b * 2, -5.05 - (i % 2) * 0.35]); });
    SIDE.forEach(([who, x, z], i) => { const e = exprFor(i + 6); const [L, R] = armsFor(i + 6); P(who, { expr: e, L, R, look: x < 0 ? 0.5 : -0.5, blink: blinkAt(f, i + 9) }, [x, 0, z]); });
  };
  const tesla = (o, pos = TESLA) => P('tesla', { R: 'hold', propR: 'radiobox', blink: blinkAt(f, 1), ...o }, pos);
  const news = (o) => P('newsboy', { blink: blinkAt(f, 2), ...o }, NEWS);
  switch (S.id) {
    case 'hook': case 'ruler': case 'board': case 'wires': {
      tesla({ expr: exprCycle(f, 1, ['smirk', 'smugsmile', 'sly'], 22), look: 0.3 });
      news({ expr: exprCycle(f, 2, ['shock', 'grin'], 20), L: 'point', look: 0.6 });
      crowd((i) => exprCycle(f, i, ['shock', 'grin', 'think', 'beam'], 18), (i) => (i % 3 === 0 ? ['point', 'hang'] : i % 3 === 1 ? ['hang', 'mouth'] : ['hip', 'hang']));
      break;
    }
    case 'tesla': {
      const t = smooth(ramp(f, 60, 74));
      tesla({ expr: f < 66 ? 'smirk' : 'grin', L: arm('hang', 'point', t), look: q2(lerp(0, 0.6, t)) });
      news({ expr: f < 80 ? 'shock' : 'beam', L: arm('hang', 'wave', smooth(ramp(f, 80, 92))), look: -0.6 });
      P('tophat2', { expr: 'think', R: 'chin', look: 0.4, blink: blinkAt(f, 7) }, [-6.9, 0, 2.4]);
      break;
    }
    case 'reveal': case 'ask': {
      const up = smooth(ramp(f, 196, 210));
      tesla({ expr: 'grin', L: arm('point', 'wave', smooth(ramp(f, 166, 180))), look: 0 });
      news({ expr: 'beam', L: 'wave', look: 0.4 });
      crowd((i) => (f < 200 ? exprCycle(f, i, ['think', 'neutral', 'smirk'], 20) : exprCycle(f, i, ['grin', 'beam', 'shock'], 14)),
        (i) => [i % 2 ? arm('hang', 'up', up) : 'hang', i % 2 ? 'hang' : arm('hang', 'wave', up)]);
      break;
    }
    case 'answer': {
      tesla({ expr: 'smugsmile', look: 0.5 });
      news({ expr: 'shock', L: 'mouth', look: 0.6 });
      crowd((i) => (f < 278 ? 'think' : exprCycle(f, i, ['shock', 'shock', 'nervous'], 12)), (i) => (f < 278 ? ['hang', 'hang'] : [i % 2 ? 'mouth' : 'up', i % 2 ? 'hang' : 'up']));
      break;
    }
    case 'mind': {
      tesla({ expr: f < 480 ? 'smirk' : 'smugsmile', look: q2(-0.4 + 0.3 * Math.sin(f * 0.08)), headTilt: q(4 * Math.sin(f * 0.06), 1) });
      const tp = smooth(ramp(f, 455, 470));
      P('tophat2', { expr: f < 490 ? 'nervous' : 'shock', R: arm('hang', 'point', tp), L: 'hang', look: 0.6, blink: blinkAt(f, 7) }, [-6.35, 0, 3.05]);
      news({ expr: 'think', L: 'chin', look: 0.5 });
      P('lady3', { expr: 'nervous', L: 'mouth', look: 0.5, blink: blinkAt(f, 8) }, [-6.9, 0, 1.3]);
      break;
    }
    case 'laugh': {
      crowd((i) => (i < 4 ? 'laugh' : 'nervous'), (i) => (i < 4 ? [i % 2 ? 'hip' : 'point', 'hip'] : ['mouth', 'hang']), 0.03);
      tesla({ expr: 'smirk', look: 0.6 });
      break;
    }
    case 'run': {
      const x = runX(f), ph = q2((f * 0.09) % 1);
      FAR.forEach(([who, xx], i) => { if (i >= 4) return; P(who, { expr: 'laugh', L: 'hip', R: 'point', look: 0.5, squash: q2(Math.abs(Math.sin((f + i * 5) * 0.5)) * 0.06) }, [xx, 0, -5.05 - (i % 2) * 0.35]); });
      P('lady2', { expr: 'nervous', L: 'up', R: 'up', walk: ph }, [x, Math.abs(Math.sin(ph * Math.PI * 2)) * 0.05, -5.7]);
      P('newsboy', { expr: 'shock', L: 'up', R: 'up', walk: q2((ph + 0.5) % 1) }, [x - 0.9, Math.abs(Math.sin(ph * Math.PI * 2 + 1)) * 0.05, -5.5]);
      P('bowler3', { expr: 'nervous', L: 'hang', R: 'up', walk: q2((ph + 0.25) % 1) }, [x + 1.0, 0, -5.9]);
      break;
    }
    case 'smile': case 'lever': {
      const lv = f >= 693;
      tesla({ expr: f < 640 ? 'smirk' : 'smugsmile', propR: lv ? 'radioboxL' : 'radiobox', look: q2(f < 660 ? 0 : 0.4), headTilt: q(lerp(0, -5, smooth(ramp(f, 639, 660))), 1) });
      news({ expr: lv ? 'shock' : 'think', L: lv ? 'mouth' : 'chin', look: 0.6 });
      P('tophat2', { expr: lv ? 'shock' : 'think', R: 'chin', look: 0.5, blink: blinkAt(f, 7) }, [-6.9, 0, 2.4]);
      crowd((i) => (lv ? exprCycle(f, i, ['shock', 'nervous'], 10) : 'think'), () => ['hang', 'hang']);
      break;
    }
    case 'wait': {
      const turn = smooth(ramp(f, 721, 736));
      crowd((i) => (f < 744 ? 'think' : exprCycle(f, i, ['shock', 'think', 'nervous'], 9)), (i) => [i % 2 ? 'chin' : 'hang', i % 2 ? 'hang' : arm('hang', 'point', turn)]);
      tesla({ expr: 'wink', propR: 'radioboxL', look: 0.5 });
      break;
    }
    // ----- lab -----
    case 'lab': case 'built': case 'waves': {
      const work = Math.floor(f / 14) % 2;
      P('tesla', { expr: S.id === 'waves' ? 'grin' : exprCycle(f, 1, ['think', 'smirk', 'grin'], 20), L: work ? 'up' : 'hold', R: work ? 'hold' : 'up', propR: 'wrench', look: q2(-0.3 + 0.2 * Math.sin(f * 0.1)), blink: blinkAt(f, 1) }, [LAB_X - 3.1, 0, -3.3]);
      break;
    }
    case 'office': case 'move': {
      const walkIn = smooth(ramp(f, 953, 985)), saw = f >= 1032;
      const ex = lerp(LAB_X + 3.3, LAB_X + 1.7, walkIn);
      P('examiner', { expr: saw ? 'shock' : exprCycle(f, 4, ['stern', 'bored', 'angry'], 18), R: 'hold', propR: 'clipboard', L: saw ? 'up' : 'hang', walk: walkIn < 1 ? q2((f * 0.08) % 1) : undefined, headTilt: !saw && walkIn >= 1 ? q(8 * Math.sin(f * 0.35), 1) : 0, blink: blinkAt(f, 4), look: -0.5 }, [ex, 0, 0.0]);
      P('tesla', { expr: saw ? 'smugsmile' : 'smirk', L: 'hip', R: 'hold', propR: 'radioboxL', look: 0.5, blink: blinkAt(f, 1) }, [LAB_X + 0.25, 0, 1.8]);
      break;
    }
    // ----- home -----
    case 'today': case 'tv': case 'drone': case 'car': {
      const press = f % 24 < 6;
      const e = S.id === 'car' ? (f < 1262 ? 'grin' : 'shock') : S.id === 'drone' ? 'beam' : exprCycle(f, 5, ['grin', 'smirk', 'beam'], 18);
      P('kid', { pose: 'sit', expr: e, R: press ? 'point' : 'thumb', propR: 'remote', L: S.id === 'drone' ? 'up' : 'hang', look: S.id === 'car' ? -0.4 : 0.6, blink: blinkAt(f, 5) }, [HOME_X - 0.45, 0.61, -3.05], { blob: false });
      break;
    }
  }
  return out;
};

// every FX in this video is real 3D geometry (see worldAt), so no 2D effect cards
export const fxAt = () => [];
