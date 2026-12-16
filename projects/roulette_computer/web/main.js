import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import * as ST from './story.js';
import * as SK from './storykit.js';
const { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } = ST;
// optional story exports: MOTION_BLUR = false | { px: 10, max: 12, shutter: 0.5 } (px: blur length per sub-frame)

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- shared materials (projects add their own to M in src/world.js) ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const glow = (color, emissive, k = 1) => toon({ color, emissive, emissiveIntensity: k });
const M = {
  parquet: texM(P.planks(21), 10, 10, '#f0d2a8'), labFloor: texM(P.planks(23), 5, 5, '#c8a888'), homeFloor: texM(P.planks(27), 4, 4, '#f6dcb6'),
  plank: texM(P.planks(1), 1, 3), beam: texM(P.beam(2), 1, 2),
  tile: texM(P.stone(31, 205, 18, 86, 64, 64), 4, 1), tileTop: toon({ color: '#e9ecef' }),
  brick: texM(P.stone(33, 12, 48, 48, 96, 40), 4, 2), brickDark: texM(P.stone(35, 10, 40, 38, 96, 40), 3, 1),
  plaster: texM(P.plaster(8, 42), 4, 3, '#fff1d8'), plasterB: texM(P.plaster(18, 200), 3, 2, '#d9f0ec'),
  iron: toon({ color: '#3f4b5c' }), ironLight: toon({ color: '#6f7f92' }), brass: toon({ color: '#d9a845' }), copper: toon({ color: '#c8703a' }),
  wood: toon({ color: '#8a5a32' }), woodDark: toon({ color: '#5a3a24' }), woodLight: toon({ color: '#c08a52' }),
  velvet: toon({ color: '#b5243a' }), green: toon({ color: '#3f8f4f' }), cream: toon({ color: '#f3ead6' }), white: toon({ color: '#f7f7f4' }),
  steel: toon({ color: '#7d8c9c' }), steelDark: toon({ color: '#4d5a68' }), black: toon({ color: '#26262c' }),
  glass: toon({ color: '#bfe6f2', transparent: true, opacity: 0.55 }), glassG: toon({ color: '#8fd49a', transparent: true, opacity: 0.7 }),
  bulb: glow('#fff6d8', '#ffcf6a', 0.9), bulbOff: toon({ color: '#d8d2c0' }), lampRed: glow('#ff6a5a', '#ff3a2a', 1.2), lampGreen: glow('#8dffa0', '#3aff6a', 1.2),
  spark: new THREE.MeshBasicMaterial({ color: '#e8f6ff' }), wave: new THREE.MeshBasicMaterial({ color: '#7fe6ff', transparent: true, opacity: 0.85 }),
  red: toon({ color: '#d63a32' }), blue: toon({ color: '#3a6fd1' }), yellow: toon({ color: '#f2c14e' }), teal: toon({ color: '#2f9a8f' }), purple: toon({ color: '#7a4fa0' }),
  couch: toon({ color: '#4f7fb8' }), couchDark: toon({ color: '#3d6596' }), rug: null, dust: toon({ color: '#b9b4ac' }),
};
M.spark.userData = {}; M.wave.userData = {};
// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);
// ---------- shared world helpers (water, primitives, signs, bulbs, palms, windows) ----------
const DECK = 0; // floor height used by the card shadow blobs
const world = new THREE.Group(); scene.add(world);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// shared water shader (pool + lab tank)
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*vec2(1.3,1.1) + vec2(t*.15, -t*.22);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4;
      vec3 c = mix(deep, shal, .3 + .55*n);
      float streak = smoothstep(.74, .80, noise(vW.xz*vec2(5.0,3.4) + vec2(t*.3, -t*.5)));
      c = mix(c, glint, streak*.32);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const waterPlane = (w, d, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.nd = waterNd; parent.add(m); return m; };

// ---------- helpers ----------
const cyl = (r0, r1, h, n = 16) => new THREE.CylinderGeometry(r0, r1, h, n);
const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const tube = (pts, r, mat, parent, seg = 24) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6, false), mat, 0, 0, 0, parent, { cast: false });
const sagPts = (a, b, sag, n = 8) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push(V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t)); } return o; };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const ctex = (c) => { const t = P.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
// auto-fit sign text (never overflows the board)
const signCanvas = (lines, o = {}) => {
  const [c, g] = mkCanvas(o.w || 1024, o.h || 384), W = c.width, H = c.height;
  g.fillStyle = o.bg || '#1f3a5a'; g.fillRect(0, 0, W, H);
  g.strokeStyle = o.border || '#e5c158'; g.lineWidth = H * 0.05; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
  const n = lines.length, lh = (H * 0.78) / n;
  lines.forEach((ln, i) => {
    const big = Array.isArray(ln) ? ln[1] : (i === 0 ? 1 : 0.7), txt = Array.isArray(ln) ? ln[0] : ln;
    let fs = lh * 0.82 * big; g.font = `bold ${fs}px Georgia, 'Times New Roman', serif`;
    while (g.measureText(txt).width > W * 0.86 && fs > 8) { fs -= 2; g.font = `bold ${fs}px Georgia, 'Times New Roman', serif`; }
    g.fillStyle = (o.fgs && o.fgs[i]) || o.fg || '#f6efdc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, W / 2, H * 0.11 + lh * (i + 0.5));
  });
  return c;
};
const TEXTS = [];   // meshes with words on them; text(mesh) registers any other
const text = (m) => (TEXTS.push(m), m);
const sign = (lines, w, h, parent, x, y, z, ry = 0, o = {}) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const face = toon({ map: ctex(signCanvas(lines, { ...o, w: 1024, h: Math.round(1024 * h / w) })) }), edge = o.edgeMat || M.woodDark;
  TEXTS.push(add(box(w, h, 0.06), [edge, edge, edge, edge, face, edge], 0, 0, 0, g));   // readable: motion blur keeps it sharp
  return g;
};
const bulbMats = [glow('#fff6d8', '#ffcf6a', 0.9), glow('#fff6d8', '#ffcf6a', 0.9), glow('#fff6d8', '#ffcf6a', 0.9)];
const bulbString = (a, b, sag, n, parent) => {
  const pts = sagPts(a, b, sag, 12); tube(pts, 0.012, M.black, parent, 30);
  const cur = new THREE.CatmullRomCurve3(pts);
  for (let i = 1; i < n; i++) { const p = cur.getPoint(i / n); add(sph(0.065, 10, 8), bulbMats[i % 3], p.x, p.y - 0.08, p.z, parent, { cast: false }); add(cyl(0.025, 0.025, 0.05, 6), M.brass, p.x, p.y - 0.02, p.z, parent, { cast: false }); }
};
const palm = (x, z, parent, s = 1) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  add(cyl(0.32, 0.24, 0.55, 14), M.copper, 0, 0.275, 0, g); add(cyl(0.34, 0.34, 0.06, 14), M.brass, 0, 0.55, 0, g);
  add(cyl(0.05, 0.07, 1.4, 6), M.woodDark, 0, 1.2, 0, g);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, l = add(sph(0.5, 10, 6), M.green, Math.cos(a) * 0.45, 1.85 - (i % 2) * 0.12, Math.sin(a) * 0.45, g); l.scale.set(1.2, 0.12, 0.32); l.rotation.y = -a; l.rotation.z = -0.5; }
  return g;
};
const skyCanvas = (city) => {
  const [c, g] = mkCanvas(512, 512); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#4f9be0'); gr.addColorStop(1, '#cfe8f8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#ffffff'; for (const [x, y, r] of [[120, 120, 40], [170, 110, 52], [220, 126, 36], [380, 170, 30], [420, 160, 42]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  if (city) { const r = P.rng(5); let x = 0; while (x < 512) { const w = 50 + r() * 70, h = 120 + r() * 170; g.fillStyle = ['#a8604a', '#8a5a4a', '#b9876a', '#7a6a6a'][(r() * 4) | 0]; g.fillRect(x, 512 - h, w, h);
    g.fillStyle = '#f2e6b8'; for (let wy = 512 - h + 16; wy < 500; wy += 26) for (let wx = x + 8; wx < x + w - 10; wx += 18) if (r() < 0.6) g.fillRect(wx, wy, 8, 12);
    if (r() < 0.4) { g.fillStyle = '#5a4030'; g.fillRect(x + w * 0.3, 512 - h - 46, 34, 40); g.beginPath(); g.moveTo(x + w * 0.3 - 4, 512 - h - 46); g.lineTo(x + w * 0.3 + 17, 512 - h - 70); g.lineTo(x + w * 0.3 + 38, 512 - h - 46); g.fill(); }
    x += w + 4; } }
  return c;
};
const windowPane = (w, h, parent, x, y, z, ry, city, frameMat = M.woodDark) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ctex(skyCanvas(city)), fog: false })); pane.position.z = 0.01; g.add(pane);
  for (const s of [-1, 1]) { add(box(0.12, h + 0.12, 0.14), frameMat, s * w / 2, 0, 0.05, g); add(box(w + 0.12, 0.12, 0.14), frameMat, 0, s * h / 2, 0.05, g); }
  add(box(0.06, h, 0.08), frameMat, 0, 0, 0.05, g); add(box(w, 0.06, 0.08), frameMat, 0, 0, 0.05, g);
  add(box(w + 0.3, 0.1, 0.3), frameMat, 0, -h / 2 - 0.08, 0.14, g);
  return g;
};
// ---------- shared set kit: rooms, furniture, outdoor bits, generic 3D FX, and story-driven objects ----------
// Story-driven objects: register with obj('name', mesh); then worldAt(f) can return W.obj = { name: {x,y,z,ry,rx,rz,s,vis} } (any field optional).
// Generic FX pools (all real 3D, inked): W.rings [{x,y,z,s,tx,ty,tz}] (radio/sound/magic rings), W.puffs [{x,y,z,s}] (dust, smoke, foam), W.bolts [[[x,y,z],...]] (sparks).
const OBJ = {}, ANIM = [];
const obj = (name, m) => { OBJ[name] = m; m.userData.home = { p: m.position.clone(), r: m.rotation.clone(), s: m.scale.clone() }; return m; };
const anim = (fn) => ANIM.push(fn);                  // anim((W, f) => { ... }) for background life (spinning, flicker, sway)
const grp = (x = 0, z = 0, parent = world) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.set = true; parent.add(g); return g; };
const mat = (color, o = {}) => toon({ color, ...o });
const hexMat = {}; const C = (hex) => (hexMat[hex] ??= mat(hex));   // cached flat colour material

// ----- rooms and architecture -----
/** open-front room: floor, back + side walls, skirting; o: {w, d, h, floor, wall, wallL, wallR, skirt, ceiling, noL, noR} */
/** wall with a doorway along z (at local x), gap centred at z0 */
const mkDoorWall = (G, x, d, h, z0, gap = 1.4, m = M.plaster) => { const a = z0 - gap / 2 + d / 2, b = d / 2 - (z0 + gap / 2);
  add(tbox(0.2, h, a, 2), m, x, h / 2, -d / 2 + a / 2, G, { cast: false }); add(tbox(0.2, h, b, 2), m, x, h / 2, d / 2 - b / 2, G, { cast: false }); add(tbox(0.2, h - 2.3, gap, 2), m, x, 2.3 + (h - 2.3) / 2, z0, G, { cast: false }); };
const mkRoom = (G, o) => {
  const { w = 10, d = 8, h = 3.4 } = o;
  add(tbox(w, 0.2, d, 2), o.floor || M.parquet, 0, -0.1, 0, G, { cast: false });
  add(tbox(w, h, 0.2, 2), o.wall || M.plaster, 0, h / 2, -d / 2, G, { cast: false });
  if (!o.noL) add(tbox(0.2, h, d, 2), o.wallL || o.wall || M.plaster, -w / 2, h / 2, 0, G, { cast: false });
  if (!o.noR) add(tbox(0.2, h, d, 2), o.wallR || o.wall || M.plaster, w / 2, h / 2, 0, G, { cast: false });
  const sk = o.skirt || M.woodDark; add(box(w, 0.18, 0.06), sk, 0, 0.09, -d / 2 + 0.12, G, { cast: false });
  for (const s of [-1, 1]) add(box(0.06, 0.18, d), sk, s * (w / 2 - 0.12), 0.09, 0, G, { cast: false });
  if (o.ceiling) add(box(w, 0.12, d), o.ceiling, 0, h, 0, G, { cast: false });
  return G;
};
const mkBeams = (G, w, d, h, n = 4, m = M.woodDark) => { for (let i = 0; i < n; i++) add(box(w, 0.22, 0.2), m, 0, h - 0.11, -d / 2 + (i + 0.5) * d / n, G, { cast: false }); };
const mkDoor = (G, x, z, ry = 0, col = '#6a3f24', w = 1.0, h = 2.2) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(w + 0.16, h + 0.08, 0.08), M.woodDark, 0, (h + 0.08) / 2, 0, g); add(box(w, h, 0.1), C(col), 0, h / 2, 0.03, g);
  for (const y of [0.55, 1.5]) add(box(w * 0.7, 0.6, 0.03), M.woodDark, 0, y, 0.09, g);
  add(sph(0.04), M.brass, w * 0.38, 1.05, 0.1, g); return g; };
const mkWindow = (G, x, y, z, ry = 0, w = 1.6, h = 1.8, city = false) => windowPane(w, h, G, x, y, z, ry, city);
const mkFrame = (G, x, y, z, ry, w, h, draw, frameCol = '#8a5a32') => { // picture on a wall; draw(g, W, H) paints the canvas
  const [c, g] = mkCanvas(512, Math.round(512 * h / w)); draw(g, c.width, c.height); const t = ctex(c);
  const fr = new THREE.Group(); fr.position.set(x, y, z); fr.rotation.y = ry; G.add(fr);
  add(box(w + 0.1, h + 0.1, 0.05), C(frameCol), 0, 0, 0, fr); add(new THREE.PlaneGeometry(w, h), toon({ map: t }), 0, 0, 0.03, fr, { cast: false }); return fr; };
const mkColumn = (G, x, z, h = 3.4, r = 0.18, m = M.plaster) => { add(cyl(r, r * 1.1, h, 12), m, x, h / 2, z, G); add(box(r * 3, 0.16, r * 3), m, x, h - 0.08, z, G); add(box(r * 3, 0.16, r * 3), m, x, 0.08, z, G); };
const mkCurtains = (G, x, y, z, w, h, col = '#b5243a', ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(cyl(0.07, 0.09, h, 8), C(col), s * (w / 2 - 0.08 - k * 0.12), -h / 2, 0.05 + (k % 2) * 0.04, g, { cast: false });
  add(cyl(0.025, 0.025, w + 0.3, 6), M.brass, 0, 0.02, 0.04, g).rotation.z = Math.PI / 2; return g; };

// ----- furniture and clutter -----
const mkTable = (G, x, z, w = 1.6, d = 0.9, h = 0.78, m = M.wood, cloth) => { const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
  add(box(w, 0.07, d), cloth || m, 0, h, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.07, h, 0.07), m, sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08), g);
  if (cloth) add(box(w + 0.04, 0.3, d + 0.04), cloth, 0, h - 0.15, 0, g); return g; };
const mkChair = (G, x, z, ry = 0, m = M.woodDark, seat) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(0.48, 0.06, 0.46), seat || m, 0, 0.46, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.05, 0.46, 0.05), m, sx * 0.2, 0.23, sz * 0.19, g);
  add(box(0.48, 0.55, 0.05), m, 0, 0.76, -0.21, g); return g; };
const mkCrate = (G, x, z, s = 0.6, y = 0, ry = 0) => { const m = add(tbox(s, s, s, 0.6), M.plank, x, y + s / 2, z, G); m.rotation.y = ry;
  for (const k of [-1, 1]) add(box(s + 0.02, 0.06, 0.04), M.woodDark, x, y + s / 2 + k * s * 0.3, z + s / 2, G); return m; };
const mkBarrel = (G, x, z, s = 1, y = 0) => { const m = add(cyl(0.3 * s, 0.26 * s, 0.85 * s, 14), M.wood, x, y + 0.425 * s, z, G);
  for (const h of [0.15, 0.7]) add(cyl(0.305 * s, 0.305 * s, 0.05, 14), M.iron, x, y + h * s, z, G); return m; };
const BOOKC = ['#b5463a', '#2f5f9a', '#3f8f4f', '#d9a441', '#7a4fa0', '#e0e0d8', '#2b2f3d'];
const mkShelf = (G, x, y, z, w = 2, ry = 0, rows = 1, seed = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
  const r = P.rng(seed); for (let k = 0; k < rows; k++) { add(box(w, 0.05, 0.3), M.woodDark, 0, k * 0.42, 0, g);
    for (let bx = -w / 2 + 0.06; bx < w / 2 - 0.08;) { const bw = 0.05 + r() * 0.05, bh = 0.24 + r() * 0.12; add(box(bw, bh, 0.22), C(BOOKC[Math.floor(r() * BOOKC.length)]), bx + bw / 2, k * 0.42 + 0.025 + bh / 2, 0, g); bx += bw + 0.01; } }
  return g; };
const mkLamp = (G, x, y, z, shade = '#3f8f4f') => { add(cyl(0.08, 0.1, 0.03, 10), M.brass, x, y + 0.015, z, G); add(cyl(0.012, 0.012, 0.35, 6), M.brass, x, y + 0.19, z, G);
  add(new THREE.ConeGeometry(0.13, 0.12, 12, 1, true), C(shade), x, y + 0.38, z, G); return add(sph(0.05), M.bulb, x, y + 0.34, z, G, { cast: false }); };
const mkCandle = (G, x, y, z) => { add(cyl(0.025, 0.025, 0.16, 8), M.cream, x, y + 0.08, z, G); const fl = add(sph(0.022, 8, 6), glow('#ffd27a', '#ffb02a', 1.4), x, y + 0.19, z, G, { cast: false });
  fl.scale.y = 1.6; anim((W, f) => { fl.scale.set(1 + 0.15 * Math.sin(f * 0.7 + x * 9), 1.5 + 0.3 * Math.sin(f * 0.9 + z * 7), 1); }); return fl; };
const mkHangLamp = (G, x, y, z, len = 0.8) => { add(cyl(0.008, 0.008, len, 4), M.black, x, y - len / 2, z, G, { cast: false }); add(new THREE.ConeGeometry(0.22, 0.18, 14, 1, true), M.iron, x, y - len, z, G, { cast: false });
  const b = add(sph(0.07), M.bulb, x, y - len - 0.05, z, G, { cast: false }); return b; };
const mkRug = (G, x, z, w, d, col = '#b5463a', border = '#f2c14e') => { add(box(w, 0.012, d), C(border), x, 0.006, z, G, { cast: false }); add(box(w - 0.2, 0.014, d - 0.2), C(col), x, 0.008, z, G, { cast: false }); };
const mkPlant = (G, x, z, s = 1, y = 0) => { add(cyl(0.16 * s, 0.12 * s, 0.3 * s, 10), M.copper, x, y + 0.15 * s, z, G);
  for (let k = 0; k < 7; k++) { const a = k * 0.9; const l = add(new THREE.ConeGeometry(0.06 * s, 0.5 * s, 5), M.green, x + Math.cos(a) * 0.08 * s, y + 0.5 * s, z + Math.sin(a) * 0.08 * s, G); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } };
const mkRopePosts = (G, pts, h = 0.95) => { pts.forEach(([x, z]) => { add(cyl(0.05, 0.07, h, 10), M.brass, x, h / 2, z, G); add(sph(0.07), M.brass, x, h + 0.04, z, G); });
  for (let i = 0; i < pts.length - 1; i++) tube(sagPts(V3(pts[i][0], h - 0.05, pts[i][1]), V3(pts[i + 1][0], h - 0.05, pts[i + 1][1]), 0.18), 0.03, M.velvet, G, 12); };
const mkBunting = (G, a, b, n = 10, cols = ['#d63a32', '#f2c14e', '#3a6fd1', '#f7f7f4']) => { tube(sagPts(a, b, 0.35), 0.012, M.black, G, 16);
  for (let i = 1; i < n; i++) { const t = i / n, p = V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 0.35 * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
    const fl = add(new THREE.ConeGeometry(0.12, 0.26, 3), C(cols[i % cols.length]), p.x, p.y - 0.14, p.z, G, { cast: false }); fl.rotation.z = Math.PI; } };
const mkBench = (G, x, z, w = 2, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(w, 0.07, 0.4), M.wood, 0, 0.45, 0, g); for (const s of [-1, 1]) add(box(0.07, 0.45, 0.36), M.woodDark, s * (w / 2 - 0.15), 0.225, 0, g); return g; };
const mkPapers = (G, x, y, z, n = 5, seed = 3) => { const r = P.rng(seed); for (let k = 0; k < n; k++) { const m = add(box(0.21, 0.004, 0.29), M.cream, x + (r() - 0.5) * 0.3, y + 0.003 + k * 0.004, z + (r() - 0.5) * 0.2, G, { cast: false }); m.rotation.y = (r() - 0.5) * 1.2; } };

// ----- outdoor -----
const mkGround = (G, w, d, m = C('#8fbf6a'), y = 0) => add(tbox(w, 0.2, d, 3), m, 0, y - 0.1, 0, G, { cast: false });
const mkTree = (G, x, z, s = 1, leaf = '#3f8f4f') => { add(cyl(0.12 * s, 0.18 * s, 2.2 * s, 8), M.wood, x, 1.1 * s, z, G);
  for (const [dx, dy, dz, r] of [[0, 2.5, 0, 0.9], [0.5, 2.2, 0.2, 0.6], [-0.45, 2.3, -0.2, 0.65], [0.1, 3.0, -0.1, 0.6]]) add(sph(r * s, 10, 8), C(leaf), x + dx * s, dy * s, z + dz * s, G); };
const mkBush = (G, x, z, s = 1, col = '#4f9f4a') => { for (const [dx, dz, r] of [[0, 0, 0.45], [0.35, 0.1, 0.32], [-0.3, -0.05, 0.34]]) add(sph(r * s, 9, 7), C(col), x + dx * s, r * s * 0.8, z + dz * s, G); };
const mkRock = (G, x, z, s = 1, col = '#9a948a') => { const m = add(new THREE.DodecahedronGeometry(0.5 * s, 0), C(col), x, 0.25 * s, z, G); m.rotation.set(x, z, x * z); m.scale.y = 0.6; return m; };
const mkFence = (G, x0, x1, z, h = 0.9) => { for (let x = x0; x <= x1 + 1e-6; x += 1.2) add(box(0.09, h, 0.09), M.wood, x, h / 2, z, G); for (const y of [h * 0.4, h * 0.85]) add(box(x1 - x0, 0.07, 0.05), M.woodLight, (x0 + x1) / 2, y, z, G); };
const mkHut = (G, x, z, s = 1, ry = 0, wall = M.plank, roof = C('#c9a25a')) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); G.add(g);
  add(tbox(2.4, 1.8, 2, 1), wall, 0, 0.9, 0, g); const r = add(new THREE.ConeGeometry(2.1, 1.3, 4), roof, 0, 2.45, 0, g); r.rotation.y = Math.PI / 4; add(box(0.6, 1.2, 0.05), M.woodDark, 0, 0.6, 1.01, g); return g; };
/** a sailing ship (hull, deck, 1-2 masts, sails); returns the group so it can be registered with obj() */
const mkShip = (G, x, z, s = 1, ry = 0, hullCol = '#5a3a24', sailCol = '#f3ead6', masts = 2) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); G.add(g);
  const sh = new THREE.Shape(); sh.moveTo(-3, 0.6); sh.lineTo(3.4, 0.6); sh.quadraticCurveTo(3.0, -0.3, 1.8, -0.8); sh.lineTo(-2.6, -0.8); sh.quadraticCurveTo(-3.1, -0.3, -3, 0.6);
  const hull = add(new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false }), C(hullCol), 0, 0, -0.9, g); hull.position.z = -0.9;
  add(box(6.2, 0.08, 1.7), M.plank, 0.1, 0.6, 0, g); add(box(6.4, 0.12, 0.06), M.woodLight, 0.1, 0.78, 0.88, g); add(box(6.4, 0.12, 0.06), M.woodLight, 0.1, 0.78, -0.88, g);
  for (let k = 0; k < masts; k++) { const mx = masts === 1 ? 0 : -1.2 + k * 2.4; add(cyl(0.07, 0.09, 4.4, 8), M.wood, mx, 2.8, 0, g);
    const sail = add(new THREE.PlaneGeometry(1.9, 1.6, 6, 4), C(sailCol), mx + 0.05, 3.35, 0, g);   // sail bottom at 2.55 m: passengers' heads stay clear sail.rotation.y = Math.PI / 2; sail.material.side = THREE.DoubleSide;
    add(cyl(0.035, 0.035, 2.2, 6), M.wood, mx, 4.15, 0, g).rotation.x = Math.PI / 2; }
  return g; };

// ----- generic FX pools -----
const kRingMat = new THREE.MeshBasicMaterial({ color: '#7fe6ff', transparent: true, opacity: 0.85 }); kRingMat.userData = {};
const kRings = Array.from({ length: 10 }, () => { const m = add(new THREE.TorusGeometry(1, 0.06, 6, 40), kRingMat, 0, -50, 0, world, { cast: false }); m.visible = false; m.userData.noCheck = true; return m; });   // effects: never a clash
const kPuffMat = mat('#f4efe6');
const kPuffs = Array.from({ length: 14 }, () => { const m = add(new THREE.IcosahedronGeometry(1, 1), kPuffMat, 0, -50, 0, world, { cast: false }); m.visible = false; return m; });
const kBoltMat = new THREE.MeshBasicMaterial({ color: '#e8f6ff' }); kBoltMat.userData = {};
const kBoltG = new THREE.Group(); world.add(kBoltG);
const runAnims = (W, f) => {
  for (const [k, m] of Object.entries(OBJ)) { const d = W.obj && W.obj[k], h = m.userData.home;
    if (!d) { m.visible = true; m.position.copy(h.p); m.rotation.copy(h.r); m.scale.copy(h.s); continue; }
    m.visible = d.vis ?? true; m.position.set(d.x ?? h.p.x, d.y ?? h.p.y, d.z ?? h.p.z); m.rotation.set(d.rx ?? h.r.x, d.ry ?? h.r.y, d.rz ?? h.r.z);
    if (d.s != null) m.scale.setScalar(d.s); else m.scale.copy(h.s); if (d.sx != null) m.scale.x = d.sx; if (d.sy != null) m.scale.y = d.sy; if (d.sz != null) m.scale.z = d.sz; }
  kRings.forEach((r, i) => { const d = W.rings && W.rings[i]; r.visible = !!d; if (d) { r.position.set(d.x, d.y, d.z); r.scale.setScalar(d.s); if (d.tx != null) r.lookAt(d.tx, d.ty, d.tz); else r.rotation.set(Math.PI / 2, 0, 0); } });
  if (W.ringColor) kRingMat.color.set(W.ringColor); else kRingMat.color.set('#7fe6ff');
  kPuffs.forEach((p, i) => { const d = W.puffs && W.puffs[i]; p.visible = !!d; if (d) { p.position.set(d.x, d.y, d.z); p.scale.setScalar(d.s); } });
  if (W.puffColor) kPuffMat.color.set(W.puffColor); else kPuffMat.color.set('#f4efe6');
  while (kBoltG.children.length) kBoltG.children.pop().geometry.dispose();
  for (const pts of W.bolts || []) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), pts.length * 3, 0.018, 5, false), kBoltMat); kBoltG.add(m); }
  ANIM.forEach((a) => a(W, f));
};
/** tall outdoor palm (curved trunk, drooping fronds) */
const mkPalmTree = (G, x, z, s = 1, lean = 0.2) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = lean * 7; G.add(g);
  const pts = [V3(0, 0, 0), V3(lean * 0.6, 1.6, 0), V3(lean * 1.6, 3.2, 0), V3(lean * 2.6, 4.4, 0)]; tube(pts, 0.14, M.wood, g, 12).castShadow = true;
  const top = pts[3]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, l = add(sph(0.9, 10, 6), C(i % 2 ? '#3f8f4f' : '#4fa04a'), top.x + Math.cos(a) * 0.75, top.y - 0.25, top.z + Math.sin(a) * 0.75, g);
    l.scale.set(1.25, 0.1, 0.32); l.rotation.set(0, -a, -0.5); } add(sph(0.22, 8, 6), M.woodDark, top.x, top.y - 0.1, top.z, g); return g; };
// ---------- map and route kit: a parchment map on a table, routes that draw themselves, moving tokens, dropping pins, year stamps ----------
// In src/world.js:
//   const MAP = mapBoard(G, { x, y, z, ry, w: 3.2, d: 2.2, title: 'THE MOSQUITO COAST', seed: 3,
//     land: [[[0.1, 0.2], [0.4, 0.15], ...], blobLand(0.7, 0.6, 0.12, 5)],    // polygons in map space (u right, v down, 0..1)
//     labels: [[0.2, 0.3, 'LONDON'], [0.75, 0.7, 'POYAIS', 1.3]], sea: '#9fb8b0' });
//   MAP.route('voyage', [[0.2, 0.3], [0.5, 0.5], [0.75, 0.7]], { color: '#b0302a', token: 'ship' });
//   MAP.pin('london', 0.2, 0.3, 'LONDON'); MAP.stamp('y1822', '1822', 0.8, 0.2);
// In worldAt(f): W.maps = { [MAP.name]: { routes: { voyage: t }, pins: { london: t }, stamps: { y1822: t } } }   (t 0..1, eased by you)
// Routes draw from 0 to t with the token at the tip; pins drop and bounce in; stamps slam down (pair with a camera KICK and a stinger cue).
const MAPS = {};
/** an irregular island/continent outline around (u, v), radius r, for invented or simplified coasts */
const blobLand = (u, v, r, seed = 1, n = 22, rough = 0.35) => { const rnd = P.rng(seed * 977 + 13), k = [rnd(), rnd(), rnd()];
  return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, m = 1 + rough * (0.5 * Math.sin(a * 2 + k[0] * 6) + 0.3 * Math.sin(a * 5 + k[1] * 6) + 0.2 * (rnd() - 0.5));
    return [u + Math.cos(a) * r * m * 1.15, v + Math.sin(a) * r * m * 0.85]; }); };

const mapCanvas = (o) => {
  const W = 2048, H = Math.round(2048 * o.d / o.w), [c, g] = mkCanvas(W, H), rnd = P.rng(o.seed || 1), px = (p) => [p[0] * W, p[1] * H];
  // parchment: warm base, blotches, darker burnt edges
  g.fillStyle = o.paper || '#ead6a6'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 140; const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${150 + rnd() * 40},${110 + rnd() * 30},60,${0.04 + rnd() * 0.06})`); gr.addColorStop(1, 'rgba(150,110,60,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const edge = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
  edge.addColorStop(0, 'rgba(90,50,20,0)'); edge.addColorStop(1, 'rgba(90,50,20,0.55)'); g.fillStyle = edge; g.fillRect(0, 0, W, H);
  // sea wash with ripple lines, then the land on top
  if (o.sea !== false) { g.fillStyle = o.sea || '#a9c2b4'; g.globalAlpha = 0.55; g.fillRect(W * 0.04, H * 0.05, W * 0.92, H * 0.9); g.globalAlpha = 1; }
  g.strokeStyle = 'rgba(70,40,20,0.07)'; g.lineWidth = 3; for (let y = H * 0.05; y < H * 0.95; y += 44) { g.beginPath(); for (let x = W * 0.04; x <= W * 0.96; x += 16) g.lineTo(x, y + 4 * Math.sin(x * 0.02 + y)); g.stroke(); }
  g.strokeStyle = 'rgba(70,40,20,0.1)'; g.lineWidth = 2; for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(W * k / 8, H * 0.05); g.lineTo(W * k / 8, H * 0.95); g.stroke(); g.beginPath(); g.moveTo(W * 0.04, H * k / 8); g.lineTo(W * 0.96, H * k / 8); g.stroke(); }
  for (const poly of o.land || []) {
    const pts = poly.map(px); const path = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
    for (let k = 3; k >= 1; k--) { path(); g.strokeStyle = `rgba(60,40,25,${0.08 * k})`; g.lineWidth = 10 + k * 14; g.stroke(); }   // shore halo
    path(); g.fillStyle = o.landCol || '#d9c08a'; g.fill();
    g.save(); path(); g.clip(); g.strokeStyle = 'rgba(110,80,40,0.25)'; g.lineWidth = 3;                                         // hatching
    for (let x = -H; x < W; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); } g.restore();
    path(); g.strokeStyle = '#3a2414'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
  }
  // compass rose, double border, title cartouche, labels
  const cx = W * 0.86, cy = H * 0.8, R = Math.min(W, H) * 0.09; g.strokeStyle = '#3a2414'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, l = i % 2 ? R * 0.55 : R * 1.15; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.18) * R * 0.18, cy + Math.sin(a - 0.18) * R * 0.18);
    g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.lineTo(cx + Math.cos(a + 0.18) * R * 0.18, cy + Math.sin(a + 0.18) * R * 0.18); g.closePath(); g.fillStyle = i === 0 ? '#b0302a' : '#3a2414'; g.fill(); }
  g.font = `bold ${R * 0.5}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2414'; g.fillText('N', cx, cy - R * 1.45);
  g.lineWidth = 10; g.strokeRect(W * 0.02, H * 0.025, W * 0.96, H * 0.95); g.lineWidth = 4; g.strokeRect(W * 0.035, H * 0.045, W * 0.93, H * 0.91);
  if (o.title) { let fs = H * 0.065; g.font = `bold ${fs}px Georgia, serif`; while (g.measureText(o.title).width > W * 0.6) { fs -= 4; g.font = `bold ${fs}px Georgia, serif`; }
    const tw = g.measureText(o.title).width + fs * 1.6; g.fillStyle = '#f3e4bd'; g.fillRect(W / 2 - tw / 2, H * 0.07, tw, fs * 1.6); g.strokeRect(W / 2 - tw / 2, H * 0.07, tw, fs * 1.6);
    g.fillStyle = '#3a2414'; g.fillText(o.title, W / 2, H * 0.07 + fs * 0.82); }
  for (const [u, v, txt, k = 1] of o.labels || []) { const fs = H * 0.04 * k; g.font = `italic bold ${fs}px Georgia, serif`; g.lineWidth = fs * 0.22; g.strokeStyle = 'rgba(243,228,189,0.9)';
    g.strokeText(txt, u * W, v * H); g.fillStyle = '#2a1a0e'; g.fillText(txt, u * W, v * H); }
  return c;
};

/** parchment map on a wooden board; returns the handle used by route/pin/stamp and by W.maps */
const mapBoard = (G, o = {}) => {
  o = { w: 3.2, d: 2.2, x: 0, y: 0.9, z: 0, ry: 0, name: 'map', ...o };
  const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = o.ry; G.add(g);
  add(box(o.w + 0.16, 0.06, o.d + 0.16), o.frame || M.woodDark, 0, -0.03, 0, g, { cast: false });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.d), toon({ map: ctex(mapCanvas(o)) }));
  paper.rotation.x = -Math.PI / 2; paper.position.y = 0.002; paper.receiveShadow = true; g.add(paper); text(paper);
  const at = (u, v, h = 0) => new THREE.Vector3((u - 0.5) * o.w, h, (v - 0.5) * o.d);               // map space -> board space
  const H = { name: o.name, group: g, at, world: (u, v, h = 0) => g.localToWorld(at(u, v, h)), routes: {}, pins: {}, stamps: {} };

  H.route = (key, uv, ro = {}) => {
    const curve = new THREE.CatmullRomCurve3(uv.map(([u, v]) => at(u, v, 0.006)), false, 'centripetal'), L = curve.getLength();
    const step = ro.dash ?? 0.07, n = Math.max(2, Math.floor(L / step)), mat = C(ro.color || '#b0302a');
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(step * 0.6, 0.008, ro.width ?? 0.03), mat, n); dash.userData.ndSkip = true; dash.castShadow = false; dash.frustumCulled = false;
    const q = new THREE.Object3D(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = curve.getPointAt(t), d = curve.getTangentAt(t);
      q.position.copy(p); q.rotation.set(0, -Math.atan2(d.z, d.x), 0); q.updateMatrix(); dash.setMatrixAt(i, q.matrix); }
    dash.count = 0; g.add(dash);
    let token = null; if (ro.token) { token = new THREE.Group(); g.add(token); mapToken(ro.token, token, ro.tokenScale || 1); token.visible = false; }
    H.routes[key] = { curve, dash, n, token };
  };
  H.pin = (key, u, v, label, po = {}) => {
    const p = new THREE.Group(); p.position.copy(at(u, v)); g.add(p);
    add(cyl(0.008, 0.002, 0.22, 6), M.steel, 0, 0.11, 0, p, { cast: false }); add(sph(0.05, 12, 10), C(po.color || '#c0302a'), 0, 0.24, 0, p);
    let lab = null; if (label) { lab = sign([label], 0.5, 0.16, p, 0.32, 0.3, 0, -o.ry * 0, { bg: '#f3e4bd', fg: '#2a1a0e', border: '#3a2414', edgeMat: M.woodDark }); lab.rotation.x = -0.35; }
    p.visible = false; H.pins[key] = { p, lab };
  };
  H.stamp = (key, text, u, v, so = {}) => {
    const [c, gg] = mkCanvas(512, 512); gg.strokeStyle = gg.fillStyle = so.color || '#b0302a'; gg.globalAlpha = 0.92;
    gg.lineWidth = 26; gg.beginPath(); gg.arc(256, 256, 220, 0, 7); gg.stroke(); gg.lineWidth = 8; gg.beginPath(); gg.arc(256, 256, 180, 0, 7); gg.stroke();
    let fs = 170; gg.font = `bold ${fs}px Georgia, serif`; while (gg.measureText(text).width > 330) { fs -= 6; gg.font = `bold ${fs}px Georgia, serif`; }
    gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(text, 256, 262);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(so.size || 0.7, so.size || 0.7), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false }));
    s.rotation.x = -Math.PI / 2; s.rotation.z = so.rot ?? -0.18; s.position.copy(at(u, v, 0.01)); s.userData.ndSkip = true; s.visible = false; g.add(s); H.stamps[key] = s;
  };
  H.update = (S = {}) => {
    for (const [k, r] of Object.entries(H.routes)) { const t = Math.max(0, Math.min(1, S.routes?.[k] ?? 0)); r.dash.count = Math.round(r.n * t); r.dash.instanceMatrix.needsUpdate = true;
      if (r.token) { r.token.visible = t > 0; if (t > 0) { const tt = Math.max(0.001, Math.min(0.999, t)), p = r.curve.getPointAt(tt), d = r.curve.getTangentAt(tt);
        r.token.position.copy(p); r.token.rotation.y = -Math.atan2(d.z, d.x); r.token.position.y += 0.012 * Math.sin(tt * 60); } } }
    for (const [k, pn] of Object.entries(H.pins)) { const t = S.pins?.[k] ?? 0; pn.p.visible = t > 0; if (t <= 0) continue;
      const b = t < 0.6 ? 1 - (t / 0.6) ** 2 : Math.abs(Math.sin((t - 0.6) / 0.4 * Math.PI)) * 0.18 * (1 - t);                     // drop, then two small bounces
      pn.p.position.y = 0.9 * b; if (pn.lab) pn.lab.scale.setScalar(Math.min(1, Math.max(0.001, (t - 0.55) / 0.3))); }
    for (const [k, st] of Object.entries(H.stamps)) { const t = S.stamps?.[k] ?? 0; st.visible = t > 0; if (t <= 0) continue;
      const e = Math.min(1, t / 0.35), s = 1 + 1.6 * (1 - e) ** 2; st.scale.setScalar(s); st.position.y = 0.01 + 0.6 * (1 - e) ** 2; st.material.opacity = Math.min(1, e * 1.4); }
  };
  MAPS[o.name] = H; anim((W) => H.update(W.maps?.[o.name])); return H;
};

/** small 3D tokens that ride a route: ship, coach, pawn (scale 1 = about 18 cm long) */
const mapToken = (kind, g, s = 1) => {
  g.scale.setScalar(s);
  if (kind === 'ship') { add(box(0.18, 0.05, 0.07), M.woodDark, 0, 0.03, 0, g); add(box(0.06, 0.04, 0.06), M.wood, -0.05, 0.07, 0, g);
    add(cyl(0.006, 0.006, 0.18, 5), M.woodDark, 0.01, 0.14, 0, g); const sail = add(box(0.004, 0.11, 0.1), M.cream, 0.015, 0.15, 0, g); sail.rotation.y = 0.2; }
  else if (kind === 'coach') { add(box(0.14, 0.07, 0.08), C('#7a2a22'), 0, 0.07, 0, g); for (const [x, z] of [[-0.05, -0.045], [0.05, -0.045], [-0.05, 0.045], [0.05, 0.045]]) { const w = add(cyl(0.025, 0.025, 0.012, 10), M.woodDark, x, 0.025, z, g); w.rotation.x = Math.PI / 2; } }
  else { add(cyl(0.03, 0.045, 0.06, 12), C('#2f5f9a'), 0, 0.03, 0, g); add(sph(0.03, 10, 8), C('#2f5f9a'), 0, 0.09, 0, g); }
};
// ---------- ready-made scenes: one call builds a whole set (layouts, spots and cameras live in storykit.js SCENE_LAYOUT) ----------
// world.js:  setStreet(60, 0, { seed: 4 });          story.js:  const ST1 = K.place('street', 60, 0, { seed: 4 });
// then ST1.at('pavementC') -> actor position, ST1.shot('wide', 'low', fov) -> a camera move, ST1.light -> K.LIGHT key.
// Keep scenes ~40 m apart. Every scene passes tools/scene_check.mjs on its own.
const SCENES = {};
const sceneHandle = (name, G, o) => (SCENES[name] = { name, G, ...SK.SCENE_LAYOUT[name](o) });
const rngOf = (o, base) => P.rng((o.seed ?? 1) * 131 + base);
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
/** window on a facade: frame, glass (lit at night), sill, optional shutters; faces +z */
const facadeWin = (G, x, y, z, w, h, o = {}) => {
  add(box(w + 0.16, h + 0.16, 0.08), o.frame || M.cream, x, y, z + 0.02, G, { cast: false });
  add(box(w, h, 0.06), o.lit ? glow('#ffe2a0', '#ffb85a', 0.8) : C(o.glass || '#2e3f52'), x, y, z + 0.05, G, { cast: false });
  add(box(0.05, h, 0.04), o.frame || M.cream, x, y, z + 0.09, G, { cast: false }); add(box(w, 0.05, 0.04), o.frame || M.cream, x, y + h * 0.15, z + 0.09, G, { cast: false });
  add(box(w + 0.3, 0.08, 0.22), o.frame || M.cream, x, y - h / 2 - 0.1, z + 0.1, G, { cast: false });
  if (o.shutters) for (const s of [-1, 1]) add(box(w * 0.48, h, 0.04), C(o.shutters), x + s * (w * 0.74 + 0.08), y, z + 0.06, G, { cast: false });
};
/** striped awning sticking out of a wall at height y, faces +z */
const awning = (G, x, y, z, w, cols = ['#b5243a', '#f3ead6']) => { const n = Math.max(4, Math.round(w / 0.3));
  for (let i = 0; i < n; i++) { const a = add(box(w / n, 0.03, 1.0), C(cols[i % 2]), x - w / 2 + (i + 0.5) * w / n, y, z + 0.45, G, { cast: false }); a.rotation.x = 0.35; }
  add(box(w, 0.18, 0.03), C(cols[0]), x, y - 0.25, z + 0.93, G, { cast: false }); };
/** gas street lamp at (x, z) on ground y */
const gasLamp = (G, x, z, y = 0, night = false) => { add(cyl(0.05, 0.08, 3.1, 8), M.black, x, y + 1.55, z, G); add(cyl(0.13, 0.16, 0.3, 8), M.black, x, y + 0.15, z, G);
  add(box(0.32, 0.42, 0.32), night ? glow('#fff0c0', '#ffc860', 1.6) : M.glass, x, y + 3.3, z, G, { cast: false });
  add(new THREE.ConeGeometry(0.26, 0.22, 4), M.black, x, y + 3.62, z, G).rotation.y = Math.PI / 4; add(box(0.36, 0.04, 0.36), M.black, x, y + 3.08, z, G); };
/** flat circular seal/coat of arms texture */
const sealCanvas = (txt, bg = '#2a3a6a', fg = '#e6c25a') => { const [c, g] = mkCanvas(512, 512); g.fillStyle = bg; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = fg; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 225, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 190, 0, 7); g.stroke();
  g.fillStyle = fg; g.beginPath(); g.moveTo(256, 120); g.lineTo(350, 170); g.lineTo(330, 330); g.lineTo(256, 390); g.lineTo(182, 330); g.lineTo(162, 170); g.closePath(); g.fill();
  g.fillStyle = bg; g.font = 'bold 120px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 262); return c; };
const seal = (G, x, y, z, r, txt, bg, fg) => add(new THREE.CircleGeometry(r, 40), toon({ map: ctex(sealCanvas(txt, bg, fg)) }), x, y, z, G, { cast: false });
/** hanging cloth banner with an emblem (faces +z) */
const bannerCanvas = (bg, fg, mark = 'crown') => { const [c, g] = mkCanvas(256, 640); g.fillStyle = bg; g.fillRect(0, 0, 256, 640);
  g.fillStyle = fg; g.fillRect(16, 0, 10, 640); g.fillRect(230, 0, 10, 640); g.beginPath(); g.moveTo(0, 560); g.lineTo(128, 640); g.lineTo(256, 560); g.lineTo(256, 640); g.lineTo(0, 640); g.fill();
  g.beginPath(); if (mark === 'crown') { g.moveTo(58, 300); g.lineTo(58, 210); g.lineTo(96, 250); g.lineTo(128, 190); g.lineTo(160, 250); g.lineTo(198, 210); g.lineTo(198, 300); }
  else { g.arc(128, 260, 70, 0, 7); } g.closePath(); g.fill(); return c; };
const hangBanner = (G, x, y, z, w, h, bg, fg, mark) => { const m = add(new THREE.PlaneGeometry(w, h), toon({ map: ctex(bannerCanvas(bg, fg, mark)), side: THREE.DoubleSide }), x, y, z, G, { cast: false });
  add(cyl(0.025, 0.025, w + 0.2, 6), M.brass, x, y + h / 2 + 0.02, z, G, { cast: false }).rotation.z = Math.PI / 2; return m; };
/** two-wheel hand cart with crates */
const handCart = (G, x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(1.5, 0.08, 0.9), M.plank, 0, 0.55, 0, g); for (const s of [-1, 1]) add(box(1.5, 0.3, 0.05), M.wood, 0, 0.72, s * 0.43, g);
  for (const s of [-1, 1]) { const wh = add(cyl(0.42, 0.42, 0.06, 18), M.woodDark, 0.1, 0.42, s * 0.52, g); wh.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) add(box(1.2, 0.05, 0.05), M.wood, -1.3, 0.62, s * 0.3, g);
  add(box(0.4, 0.35, 0.4), M.plank, 0.35, 0.78, 0.15, g); add(box(0.35, 0.3, 0.35), M.plank, -0.25, 0.76, -0.1, g); return g; };

// ===== 1. STREET: 19th-century city street (cobbles, pavement, facades with shops, gas lamps, cart) =====
// o: { seed, night, length (default 26), names: ['BAKERY', 'BANK', ...] }   spots: centre, pavementL/C/R (on the pavement), door0..n, cart, lamp
const setStreet = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 1), L = o.length || 26, night = !!o.night;
  add(tbox(L + 8, 0.2, 16, 1.2), texM(P.stone(41, 30, 10, 58, 48, 32), (L + 8) / 3, 16 / 3, '#d8cfc0'), 0, -0.1, 3.5, G, { cast: false });   // cobbles
  add(tbox(L + 8, 0.15, 2.6, 1.2), texM(P.stone(43, 35, 8, 72, 96, 96), (L + 8) / 2, 1.3, '#e8e0d0'), 0, 0.075, -2.9, G, { cast: false });   // pavement
  add(box(L + 8, 0.17, 0.16), C('#b8b0a0'), 0, 0.085, -1.6, G, { cast: false });                                                                  // kerb
  add(box(L + 8, 0.02, 0.35), C('#6a6258'), 0, 0.005, -1.35, G, { cast: false });                                                                // gutter
  const names = o.names || ['BAKERY', 'TAILOR', 'BANK', 'APOTHECARY', 'TOBACCO', 'NEWS', 'HATTER', 'WATCHES'];
  const walls = [M.brick, M.brickDark, texM(P.plaster(51, 36), 3, 3, '#f0dcc0'), texM(P.plaster(52, 200), 3, 3, '#cfe0e6'), texM(P.plaster(53, 20), 3, 3, '#e8c8b0')];
  let bx = -L / 2 - 2, i = 0;
  while (bx < L / 2 + 2) {
    const w = 3.2 + r() * 1.4, h = 6 + Math.floor(r() * 3) * 1.6, cx = bx + w / 2, wall = pick(r, walls), trim = pick(r, [M.cream, C('#e8dcc0'), C('#f4f0e8')]);
    add(tbox(w, h, 0.6, 2), wall, cx, h / 2, -4.5, G, { cast: false });
    add(box(w + 0.1, 0.3, 0.8), trim, cx, h + 0.15, -4.45, G, { cast: false });                                                                   // cornice
    add(box(w, 0.22, 0.7), trim, cx, 3.0, -4.45, G, { cast: false });                                                                              // string course
    if (r() < 0.7) add(box(0.5, 1.0, 0.5), M.brickDark, cx + (r() - 0.5) * w * 0.6, h + 0.8, -4.6, G);                                           // chimney
    const shop = i % 2 === 0, doorX = cx + (shop ? w * 0.28 : 0);
    const door = mkDoor(G, doorX, -4.17, 0, pick(r, ['#2f4a3a', '#5a2a2a', '#2a3a5a', '#4a3a2a']), 1.0, 2.3);
    door.position.y = 0.15;
    if (shop) { facadeWin(G, cx - w * 0.18, 1.45, -4.2, w * 0.46, 1.6, { lit: night, frame: C('#3a2a1a'), glass: '#3a4a58' });
      sign([[names[i / 2 % names.length], 1]], Math.min(w - 0.4, 2.6), 0.42, G, cx, 2.62, -4.1, 0, { bg: pick(r, ['#26304d', '#3a2a1a', '#2f4a3a', '#5a1f24']), fg: '#f2c14e', border: '#f2c14e' });
      if (r() < 0.6) awning(G, cx - w * 0.18, 2.35, -4.2, w * 0.5, pick(r, [['#b5243a', '#f3ead6'], ['#2f5f9a', '#f3ead6'], ['#3f8f4f', '#f3ead6']])); }
    for (let fy = 4.1; fy < h - 0.9; fy += 1.6) for (let k = 0; k < Math.floor(w / 1.25); k++) {
      const wx = bx + (k + 0.5) * w / Math.floor(w / 1.25); facadeWin(G, wx, fy, -4.2, 0.62, 1.05, { lit: night && r() < 0.5, frame: trim, shutters: r() < 0.4 ? '#3f6f4a' : null }); }
    bx += w + 0.05; i++;
  }
  for (let lx = -L / 2 + 3.5; lx <= L / 2; lx += 7) gasLamp(G, lx, -1.85, 0.15, night);
  handCart(G, 5.4, 0.6, 0.2); mkBarrel(G, -6.2, -3.4, 0.9, 0.15); mkCrate(G, -5.5, -3.6, 0.5, 0.15, 0.3); mkCrate(G, -5.5, -3.6, 0.4, 0.65, 0.7);
  add(box(0.5, 0.9, 0.3), C('#b5243a'), 9.5, 0.6, -3.7, G);                                                                                       // post box
  add(cyl(0.2, 0.2, 0.05, 14), M.iron, -2, 0.001, 1.2, G, { cast: false });                                                                      // drain cover
  return sceneHandle('street', G, o);
};

// ===== 2. SHIP AT SEA: big sailing-ship deck on open water (masts, sails above heads, helm on the quarterdeck, cannons, rope) =====
// o: { seed, hull, sail, flag }   spots: helm (on the quarterdeck), mainmast, bow, railL/C/R (port rail, camera side), hatch, cannon
const setShipDeck = (x, z, o = {}) => {
  const G = grp(x, z), hull = C(o.hull || '#5a3a24'), sailM = toon({ color: o.sail || '#f3ead6', side: THREE.DoubleSide });
  const L = 18, Wd = 5.4;
  add(tbox(L, 0.2, Wd, 1.5), M.plank, 0, -0.1, 0, G, { cast: false });                                                                          // main deck
  for (const s of [-1, 1]) { add(box(L, 1.6, 0.25), hull, 0, -0.1, s * (Wd / 2 + 0.12), G, { cast: false }); add(box(L, 0.12, 0.34), M.woodLight, 0, 0.75, s * (Wd / 2 + 0.12), G, { cast: false }); }
  for (let k = -8; k <= 8; k += 1.6) for (const s of [-1, 1]) add(box(0.1, 0.75, 0.1), M.woodDark, k, 0.38, s * (Wd / 2 + 0.05), G, { cast: false });   // rail posts
  add(box(1.0, 1.6, Wd + 0.5), hull, -L / 2 - 0.4, -0.1, 0, G, { cast: false });                                                                 // bow block
  add(cyl(0.12, 0.08, 6, 8), M.woodDark, -L / 2 - 2.6, 1.4, 0, G).rotation.z = -1.2;                                                            // bowsprit
  add(box(5, 1.2, Wd + 0.5), hull, L / 2 - 2.5, 0.5, 0, G, { cast: false });                                                                     // quarterdeck block
  add(tbox(5, 0.12, Wd + 0.3, 1.5), M.plank, L / 2 - 2.5, 1.16, 0, G, { cast: false });
  for (const s of [-1, 1]) add(box(5, 0.12, 0.2), M.woodLight, L / 2 - 2.5, 1.9, s * (Wd / 2 + 0.15), G, { cast: false });
  for (let k = 0; k < 5; k++) add(box(0.32, 0.1, 1.2), M.woodLight, L / 2 - 5.2 - k * 0.3, 0.12 + k * 0.24, 1.6, G, { cast: false });           // stairs
  const helm = new THREE.Group(); helm.position.set(L / 2 - 1.6, 1.22, 0); G.add(helm); add(box(0.25, 0.9, 0.25), M.woodDark, 0, 0.45, 0, helm);
  const wheel = add(new THREE.TorusGeometry(0.5, 0.04, 6, 24), M.wood, -0.16, 1.05, 0, helm); wheel.rotation.y = Math.PI / 2;
  for (let k = 0; k < 8; k++) { const sp = add(cyl(0.02, 0.02, 1.3, 5), M.wood, -0.16, 1.05, 0, helm); sp.rotation.x = k * Math.PI / 8; }
  anim((W, f) => { wheel.rotation.x = 0.25 * Math.sin(f * 0.02); });
  const mast = (mx, h, sw) => { add(cyl(0.16, 0.22, h, 10), M.wood, mx, h / 2, 0, G); add(cyl(0.3, 0.3, 0.25, 10), M.woodDark, mx, 0.12, 0, G);
    for (const [yy, ww, hh] of [[3.6, sw, 2.4], [6.6, sw * 0.8, 2.2]]) { if (yy + hh / 2 > h) continue;
      const sl = add(new THREE.PlaneGeometry(ww, hh, 8, 4), sailM, mx + 0.25, yy, 0, G, { cast: false }); sl.rotation.y = Math.PI / 2;
      const p = sl.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * (1 - (p.getY(i) / (hh / 2)) ** 2) * (1 - (p.getX(i) / (ww / 2)) ** 2)); sl.geometry.computeVertexNormals();
      add(cyl(0.06, 0.06, ww + 0.6, 6), M.woodDark, mx + 0.1, yy + hh / 2 + 0.05, 0, G).rotation.x = Math.PI / 2; }
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) tube([V3(mx + k * 0.9, 0.8, s * (Wd / 2 + 0.1)), V3(mx, h - 0.6, 0)], 0.012, M.black, G, 2); };
  mast(-4.5, 9, 4.6); mast(1.5, 10, 5.2);
  const flag = add(new THREE.PlaneGeometry(1.2, 0.75, 10, 3), toon({ color: o.flag || '#b5243a', side: THREE.DoubleSide }), 2.15, 10.2, 0, G, { cast: false });
  anim((W, f) => { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.6; p.setZ(i, 0.08 * u * Math.sin(f * 0.3 - u * 5)); } p.needsUpdate = true; });
  for (const cx of [-6.5, -1.5, 3.5]) { const c = new THREE.Group(); c.position.set(cx, 0, Wd / 2 - 0.65); G.add(c); add(box(0.8, 0.3, 0.7), M.woodDark, 0, 0.2, 0, c);
    const b = add(cyl(0.14, 0.18, 1.4, 12), M.iron, 0, 0.5, 0.2, c); b.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const wh = add(cyl(0.16, 0.16, 0.06, 12), M.woodDark, s * 0.36, 0.16, 0, c); wh.rotation.z = Math.PI / 2; } }
  add(box(1.6, 0.12, 1.4), M.woodDark, -1.3, 0.06, -1.2, G, { cast: false }); for (let k = 0; k < 5; k++) add(box(0.06, 0.13, 1.3), M.black, -1.9 + k * 0.3, 0.07, -1.2, G, { cast: false });   // hatch grate
  mkBarrel(G, -7.5, -1.6); mkBarrel(G, -7.0, -2.1, 0.85); mkCrate(G, 5.2, -2.0, 0.6); mkCrate(G, 5.4, -1.4, 0.45, 0, 0.4);
  for (const [cx, cz] of [[-3, -2.1], [4.2, 2.0]]) for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.28 - k * 0.07, 0.04, 6, 18), C('#c9a86a'), cx, 0.04 + k * 0.06, cz, G, { cast: false }).rotation.x = Math.PI / 2;   // coiled rope
  waterPlane(400, 400, G.position.x, -0.85, G.position.z, world).userData.noCheck = true;
  return sceneHandle('ship', G, o);
};

// ===== 3. COURTROOM: judge's bench on a dais, coat of arms, witness stand, jury box, counsel tables, public benches =====
// o: { seed, arms: 'R' (letter on the seal), wood }   spots: judge (behind the bench, raised), witness, defendant, counsel, jury0..5, public0..5, clerk, door
const setCourt = (x, z, o = {}) => {
  const G = grp(x, z), wood = C(o.wood || '#6a4128'), woodD = C('#4a2c1a');
  const W = 13, D = 12, H = 6.5;
  mkRoom(G, { w: W, d: D, h: H, floor: texM(P.planks(61), 6, 6, '#c89a6a'), wall: M.plaster, skirt: woodD });
  for (const [px, pz, ry, len] of [[0, -D / 2 + 0.14, 0, W], [-W / 2 + 0.14, 0, Math.PI / 2, D], [W / 2 - 0.14, 0, Math.PI / 2, D]]) {   // wainscot panels
    const p = add(box(len, 1.5, 0.08), wood, px, 0.75, pz, G, { cast: false }); p.rotation.y = ry; }
  add(box(5.4, 0.5, 2.6), woodD, 0, 0.25, -D / 2 + 1.5, G, { cast: false });                                                                    // dais
  add(box(4.6, 1.15, 0.5), wood, 0, 1.08, -D / 2 + 2.5, G);                                                                                       // bench front (top 1.65)
  add(box(4.8, 0.08, 0.8), woodD, 0, 1.69, -D / 2 + 2.4, G, { cast: false });
  for (const s of [-1, 0, 1]) add(box(1.2, 0.7, 0.04), woodD, s * 1.45, 1.05, -D / 2 + 2.76, G, { cast: false });                                // panels
  add(box(1.0, 2.6, 0.14), C('#7a2a24'), 0, 1.8, -D / 2 + 0.6, G, { cast: false });                                                                 // judge's chair back
  seal(G, 0, 4.4, -D / 2 + 0.12, 0.9, o.arms || 'J');
  for (const s of [-1, 1]) { add(cyl(0.03, 0.03, 2.8, 6), M.brass, s * 2.0, 1.4, -D / 2 + 0.6, G); add(new THREE.PlaneGeometry(0.8, 1.2), toon({ color: s < 0 ? '#2f4a7a' : '#7a2a2a', side: THREE.DoubleSide }), s * 2.0 + s * 0.42, 2.3, -D / 2 + 0.6, G, { cast: false }); }
  add(box(0.5, 0.05, 0.25), woodD, 0.9, 1.75, -D / 2 + 2.4, G); add(cyl(0.05, 0.05, 0.22, 8), woodD, 0.9, 1.85, -D / 2 + 2.4, G).rotation.z = Math.PI / 2;   // gavel
  const wsX = -3.6, wsZ = -D / 2 + 2.6; add(box(1.6, 0.35, 1.6), woodD, wsX, 0.175, wsZ, G, { cast: false });                                  // witness stand
  for (const [a, b, c, d] of [[1.6, 1.0, 0.1, [0, 0.85, 0.75]], [0.1, 1.0, 1.6, [-0.75, 0.85, 0]], [0.1, 1.0, 1.6, [0.75, 0.85, 0]]]) add(box(a, b, c), wood, wsX + d[0], d[1], wsZ + d[2], G);
  const jx = W / 2 - 1.9; add(box(2.4, 0.3, 4.4), woodD, jx, 0.15, -0.6, G, { cast: false });                                                  // jury box
  add(box(0.12, 1.0, 4.4), wood, jx - 1.2, 0.8, -0.6, G); add(box(2.4, 1.0, 0.12), wood, jx, 0.8, 1.6, G);
  for (const k of [0, 1]) mkBench(G, jx + 0.25 + k * 0.7, -0.6, 4, Math.PI / 2).position.y = 0.3 + k * 0.35;
  for (const [tx, lab] of [[-1.8, 'def'], [1.6, 'pro']]) { mkTable(G, tx, 0.6, 2.0, 0.9, 0.78, M.woodDark); mkPapers(G, tx - 0.3, 0.82, 0.6, 4, tx > 0 ? 7 : 8);
    for (const k of [-1, 1]) mkChair(G, tx + k * 0.55, 1.4, Math.PI, M.woodDark); }
  add(box(W - 2, 0.9, 0.1), wood, 0, 0.45, 2.6, G); for (let k = -5; k <= 5; k++) add(cyl(0.04, 0.04, 0.9, 6), woodD, k, 0.45, 2.62, G, { cast: false });   // the bar
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) mkBench(G, s * 3.0, 3.6 + k * 1.2, 3.6, 0);                                             // public benches
  for (const s of [-1, 1]) for (const zz of [-2, 1.5]) { add(box(1.2, 2.4, 0.12), C('#2e3f52'), s * (W / 2 - 0.11), 3.8, zz, G, { cast: false }).rotation.y = Math.PI / 2; }
  for (const xx of [-3.5, 0, 3.5]) mkHangLamp(G, xx, H, 0.2, 1.8);
  mkDoor(G, -W / 2 + 0.12, 4.2, Math.PI / 2, '#4a2c1a', 1.2, 2.4);
  return sceneHandle('court', G, o);
};

// ===== 4. THRONE ROOM: marble hall, long carpet to a stepped dais, tall throne under a canopy, columns, banners, braziers =====
// o: { seed, banner: ['#b5243a', '#e6c25a'], carpet }   spots: throne (seated on the throne), dais (standing beside), carpetN (along the carpet), guardL/R, door, courtL0..3, courtR0..3
const setThrone = (x, z, o = {}) => {
  const G = grp(x, z), [bB, bF] = o.banner || ['#7a1f2a', '#e6c25a'], gold = C('#d9a845');
  const W = 15, D = 20, H = 9;
  mkRoom(G, { w: W, d: D, h: H, floor: texM(P.marble(71), 7, 10, '#f4ecdc'), wall: texM(P.stone(72, 36, 14, 70, 128, 64), 5, 3, '#efe4d0'), skirt: C('#8a7a60') });
  add(box(2.6, 0.03, D - 3), C(o.carpet || '#9a1f2a'), 0, 0.015, 1.2, G, { cast: false }); add(box(3.0, 0.02, D - 2.8), gold, 0, 0.01, 1.2, G, { cast: false });
  for (let k = 0; k < 3; k++) add(box(6 - k * 1.2, 0.3, 3.6 - k * 0.8), C(k % 2 ? '#e8dcc4' : '#d8c8a8'), 0, 0.15 + k * 0.3, -D / 2 + 2.0 - k * 0.15, G, { cast: false });   // dais
  const T = new THREE.Group(); T.position.set(0, 0.9, -D / 2 + 1.6); G.add(T);                                                                // throne
  add(box(1.3, 0.5, 1.0), gold, 0, 0.25, 0, T); add(box(1.1, 0.12, 0.85), C(o.carpet || '#9a1f2a'), 0, 0.56, 0.05, T);
  add(box(1.3, 2.4, 0.2), gold, 0, 1.4, -0.45, T); add(box(1.0, 1.9, 0.06), C(o.carpet || '#9a1f2a'), 0, 1.45, -0.33, T);
  for (const s of [-1, 1]) { add(box(0.16, 0.5, 0.9), gold, s * 0.65, 0.75, 0.02, T); add(sph(0.12), gold, s * 0.65, 2.7, -0.45, T); }
  add(new THREE.ConeGeometry(0.22, 0.4, 5), gold, 0, 2.85, -0.45, T);
  add(box(3.6, 0.2, 1.6), gold, 0, 6.2, -D / 2 + 1.0, G, { cast: false });                                                                      // canopy
  mkCurtains(G, 0, 6.1, -D / 2 + 1.7, 3.4, 5.2, bB);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {                                                                                          // columns + banners
    const cz = -D / 2 + 4.5 + k * 3.4; mkColumn(G, s * 4.2, cz, H, 0.35, texM(P.marble(73 + k), 1, 3, '#f0e8d8'));
    if (k < 4) hangBanner(G, s * 4.2, 5.2, cz + 1.7, 1.1, 2.8, bB, bF, k % 2 ? 'sun' : 'crown').rotation.y = s * Math.PI / 2; }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mkWindow(G, s * (W / 2 - 0.12), 4.6, -D / 2 + 5 + k * 5, -s * Math.PI / 2, 1.6, 3.4, false);
  for (const s of [-1, 1]) for (const bz of [-D / 2 + 3.2, 2]) { add(cyl(0.12, 0.2, 1.1, 8), M.iron, s * 2.4, 0.55, bz, G); add(cyl(0.38, 0.22, 0.3, 10), M.iron, s * 2.4, 1.22, bz, G);
    const fl = add(new THREE.ConeGeometry(0.28, 0.6, 8), glow('#ffd27a', '#ff8a2a', 1.6), s * 2.4, 1.6, bz, G, { cast: false });
    anim((W_, f) => { fl.scale.set(1, 0.85 + 0.25 * Math.abs(Math.sin(f * 0.37 + s + bz)), 1); }); }
  seal(G, 0, 7.4, -D / 2 + 0.12, 1.0, o.arms || 'R', bB, bF);
  mkDoor(G, 0, D / 2 - 0.12, Math.PI, '#5a3a24', 2.0, 3.6);
  return sceneHandle('throne', G, o);
};

// ----- shared pieces for the scenes below -----
const cannonAt = (G, x, z, ry = 0, s = 1) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; c.scale.setScalar(s); G.add(c);
  add(box(0.9, 0.35, 0.8), M.woodDark, 0, 0.35, 0, c); const b = add(cyl(0.16, 0.22, 1.7, 12), M.iron, 0, 0.62, 0.35, c); b.rotation.x = Math.PI / 2 - 0.12;
  for (const sx of [-1, 1]) { const wh = add(cyl(0.38, 0.38, 0.08, 16), M.woodDark, sx * 0.5, 0.38, 0.05, c); wh.rotation.z = Math.PI / 2; } return c; };
const ballPile = (G, x, z) => { for (const [dx, dy, dz] of [[0, 0, 0], [0.24, 0, 0], [0.12, 0, 0.2], [0.12, 0.19, 0.07]]) add(sph(0.12, 10, 8), M.iron, x + dx, 0.12 + dy, z + dz, G); };
const tentAt = (G, x, z, ry = 0, s = 1, col = '#e8dcc0') => { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; t.scale.setScalar(s); G.add(t);   // ridge tent, door faces +z
  const sh = new THREE.Shape(); sh.moveTo(-1.3, 0); sh.lineTo(0, 1.8); sh.lineTo(1.3, 0); sh.lineTo(-1.3, 0);
  add(new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }), C(col), 0, 0, -1.3, t); add(new THREE.ShapeGeometry((() => { const d = new THREE.Shape(); d.moveTo(-0.45, 0); d.lineTo(0, 1.1); d.lineTo(0.45, 0); return d; })()), C('#3a2e22'), 0, 0, 1.31, t, { cast: false });
  add(cyl(0.03, 0.03, 2.1, 5), M.woodDark, 0, 1.05, 1.36, t); return t; };
const flame = (G, x, y, z, s = 1) => { const fl = add(new THREE.ConeGeometry(0.22 * s, 0.6 * s, 8), glow('#ffd27a', '#ff8a2a', 1.7), x, y + 0.3 * s, z, G, { cast: false });
  const in_ = add(new THREE.ConeGeometry(0.11 * s, 0.35 * s, 6), glow('#fff4c0', '#ffd060', 2), x, y + 0.2 * s, z, G, { cast: false });
  anim((W, f) => { const k = 0.85 + 0.25 * Math.abs(Math.sin(f * 0.41 + x * 3)); fl.scale.set(1, k, 1); in_.scale.set(1, 2 - k, 1); }); return fl; };
const campfire = (G, x, z) => { for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; add(new THREE.DodecahedronGeometry(0.13, 0), C('#8a847a'), x + Math.cos(a) * 0.45, 0.08, z + Math.sin(a) * 0.45, G); }
  for (let k = 0; k < 4; k++) { const l = add(cyl(0.05, 0.05, 0.8, 6), M.woodDark, x, 0.12, z, G); l.rotation.set(Math.PI / 2, k * 0.8, 0.3); } flame(G, x, 0.1, z, 1.3); };
const torchOnWall = (G, x, y, z) => { add(box(0.08, 0.5, 0.08), M.woodDark, x, y, z, G); flame(G, x, y + 0.25, z, 0.55); };
const peak = (G, x, z, h, r, snow = true, col = '#8a8a92') => { add(new THREE.ConeGeometry(r, h, 7), C(col), x, h / 2 - 0.2, z, G, { cast: false });
  if (snow) add(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7), C('#f4f8fc'), x, h - h * 0.21 - 0.18, z, G, { cast: false }); };
const crateOf = (G, x, z, col) => { add(box(0.7, 0.35, 0.5), M.plank, x, 0.175, z, G); for (let k = 0; k < 6; k++) add(sph(0.09, 8, 6), C(col), x - 0.2 + (k % 3) * 0.2, 0.4, z - 0.1 + Math.floor(k / 3) * 0.2, G, { cast: false }); };
const bars = (G, x0, x1, z, h = 2.6, gap = 0.16) => { for (let x = x0; x <= x1 + 1e-6; x += gap) add(cyl(0.022, 0.022, h, 6), M.iron, x, h / 2, z, G, { cast: false });
  for (const y of [0.12, h - 0.1, h * 0.5]) add(box(x1 - x0 + 0.06, 0.05, 0.06), M.iron, (x0 + x1) / 2, y, z, G, { cast: false }); };
const newsCanvas = (title) => { const [c, g] = mkCanvas(256, 340); g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#2b211c'; g.font = 'bold 34px Georgia'; g.textAlign = 'center';
  g.fillText(title, 128, 44); g.fillRect(14, 56, 228, 3); g.font = 'bold 22px Georgia'; g.fillText('EXTRA! EXTRA!', 128, 92); g.fillStyle = '#6a625a';
  for (let y = 110; y < 330; y += 12) { g.fillRect(14, y, 110, 6); g.fillRect(132, y, 110, 6); } return c; };

// ===== 5. CAMP: army camp on a battlefield (tents, cannons, palisade, campfire, flag, hills) =====
const setCamp = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 5);
  add(tbox(70, 0.2, 50, 3), texM(P.dirt(81), 20, 14, '#b8a078'), 0, -0.1, -5, G, { cast: false });
  for (let k = 0; k < 14; k++) { const m = add(sph(6 + r() * 6, 16, 8), C(pick(r, ['#7f9a5a', '#6f8a52', '#8aa266'])), -40 + k * 6 + r() * 3, -3.5, -26 - r() * 10, G, { cast: false }); m.scale.y = 0.35; }
  for (let lx = -12; lx <= 12; lx += 0.45) { const h = 2.0 + r() * 0.4; add(cyl(0.17, 0.19, h, 7), M.wood, lx, h / 2, -7.5, G); add(new THREE.ConeGeometry(0.17, 0.4, 7), M.wood, lx, h + 0.2, -7.5, G); }
  for (const [tx, tz, ry, s] of [[-6.5, -4.2, 0.3, 1], [-2.8, -5.2, 0, 1.1], [5.6, -4.6, -0.3, 1], [8.8, -2.4, -0.7, 0.9]]) tentAt(G, tx, tz, ry, s, pick(r, ['#e8dcc0', '#d8ccb0', '#f0e8d4']));
  campfire(G, 0.6, 0.4); for (const [lx, lz, ry] of [[-0.9, 0.9, 0.4], [1.9, 1.2, -0.5]]) { const l = add(cyl(0.18, 0.18, 1.4, 8), M.woodDark, lx, 0.18, lz, G); l.rotation.set(0, ry, Math.PI / 2); }
  cannonAt(G, -5.2, 1.6, 0.4); cannonAt(G, 6.8, 2.0, -0.5); ballPile(G, -6.4, 2.6); ballPile(G, 7.8, 3.0);
  mkBarrel(G, 3.6, -2.2); mkBarrel(G, 4.2, -2.6, 0.85); mkCrate(G, -3.6, -1.8, 0.6, 0, 0.3); mkCrate(G, -3.0, -2.2, 0.5);
  add(cyl(0.05, 0.05, 6, 6), M.woodDark, 2.6, 3, -6.2, G); const flag = add(new THREE.PlaneGeometry(1.6, 1.0, 10, 3), toon({ color: o.flag || '#2f5f9a', side: THREE.DoubleSide }), 3.42, 5.4, -6.2, G, { cast: false });
  anim((W, f) => { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.8; p.setZ(i, 0.1 * u * Math.sin(f * 0.28 - u * 4)); } p.needsUpdate = true; });
  for (let k = 0; k < 3; k++) { const st = add(cyl(0.03, 0.03, 1.6, 5), M.woodDark, -8.6 + k * 0.25, 0.8, 4.2, G); st.rotation.z = (k - 1) * 0.25; }   // musket stack
  return sceneHandle('camp', G, o);
};

// ===== 6. DESERT: dunes, a pyramid and an obelisk, expedition tent, dig site with a stone doorway, palms =====
const setDesert = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 6), sand = C('#e8c88a');
  add(tbox(120, 0.2, 90, 4), texM(P.dirt(91), 30, 22, '#f0d29a'), 0, -0.1, -20, G, { cast: false });
  for (let k = 0; k < 12; k++) { const m = add(sph(5 + r() * 7, 16, 8), C(pick(r, ['#e8c88a', '#e0bc7a', '#f0d49a'])), -45 + k * 8 + r() * 4, -2.5, -14 - r() * 30, G, { cast: false }); m.scale.set(1.6, 0.3, 1); }
  const pyr = add(new THREE.ConeGeometry(16, 14, 4), texM(P.stone(92, 40, 30, 70, 64, 32), 6, 5, '#e8d0a0'), -6, 7, -38, G, { cast: false }); pyr.rotation.y = Math.PI / 4;
  add(new THREE.ConeGeometry(7, 6, 4), C('#d8c090'), 18, 3, -46, G, { cast: false }).rotation.y = 0.5;
  add(box(0.8, 6.5, 0.8), C('#d8c4a0'), 6.5, 3.25, -9, G); add(new THREE.ConeGeometry(0.58, 0.8, 4), C('#e6c25a'), 6.5, 6.9, -9, G).rotation.y = Math.PI / 4;
  const T = tentAt(G, -4.6, -2.6, 0.35, 1.2, '#f0e6d0'); for (const k of [-1, 1]) add(box(2.9, 0.06, 0.4), C('#b5243a'), 0, 0.9 + k * 0.4, 1.3, T, { cast: false });
  mkTable(G, -2.0, -0.2, 1.4, 0.8, 0.76, M.woodLight); mkPapers(G, -2.1, 0.8, -0.2, 3, 11); mkCrate(G, -0.6, -1.2, 0.55); mkCrate(G, -0.2, -1.6, 0.45, 0, 0.5);
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const m = add(sph(0.9, 10, 6), sand, 3.2 + Math.cos(a) * 1.9, -0.25, -3.4 + Math.sin(a) * 1.3, G, { cast: false }); m.scale.y = 0.45; }   // dig ring
  add(box(1.9, 2.0, 0.6), C('#c8b088'), 3.2, 0.6, -4.0, G); add(box(0.9, 1.4, 0.62), C('#3a2a1e'), 3.2, 0.5, -3.99, G, { cast: false }); add(box(2.2, 0.35, 0.7), C('#b89c74'), 3.2, 1.75, -4.0, G);
  for (const [px, pz, s] of [[10, -4, 1.1], [11.5, -5.5, 0.9], [-10, -6, 1]]) mkPalmTree(G, px, pz, s, 0.25);
  add(cyl(0.02, 0.02, 1.4, 4), M.woodDark, 1.6, 0.7, -1.4, G); add(cyl(0.02, 0.02, 1.4, 4), M.woodDark, 4.8, 0.7, -1.6, G);
  tube([V3(1.6, 1.3, -1.4), V3(4.8, 1.3, -1.6)], 0.01, C('#c9a86a'), G, 2);                                                                 // dig rope
  return sceneHandle('desert', G, o);
};

// ===== 7. CASTLE: curtain wall with crenels, two round towers, gatehouse with portcullis, moat and drawbridge =====
const setCastle = (x, z, o = {}) => {
  const G = grp(x, z), stoneM = texM(P.stone(101, 34, 10, 62, 96, 48), 6, 3, '#d8d0c0'), stoneT = texM(P.stone(102, 30, 10, 58, 96, 48), 3, 4, '#d0c8b8');
  add(tbox(80, 0.2, 60, 3), texM(P.grass(103), 20, 15, '#9ac078'), 0, -0.1, 0, G, { cast: false });
  waterPlane(40, 4, G.position.x, -0.15, G.position.z - 6.6, world).userData.noCheck = true;
  add(box(40, 0.6, 4.2), C('#5a6a4a'), 0, -0.45, -6.6, G, { cast: false });
  add(box(28, 7, 2.2), stoneM, 0, 3.5, -10, G, { cast: false });                                                                                 // curtain wall
  for (let k = -13.5; k <= 13.5; k += 1.2) if (Math.abs(k) > 2.4) add(box(0.7, 0.8, 2.3), stoneM, k, 7.4, -10, G, { cast: false });
  for (const s of [-1, 1]) { add(cyl(3, 3.3, 10, 16), stoneT, s * 14, 5, -10, G, { cast: false }); add(new THREE.ConeGeometry(3.6, 4, 16), C('#3f4a6a'), s * 14, 12, -10, G, { cast: false });
    for (let k = 0; k < 4; k++) facadeWin(G, s * 14 + (k - 1.5) * 0, 3 + k * 2, -6.9, 0.4, 0.9, { frame: C('#8a8478'), glass: '#1f1a22' }); }
  add(box(6, 9, 3.2), stoneM, 0, 4.5, -9.6, G, { cast: false });                                                                                 // gatehouse
  for (let k = -2.6; k <= 2.6; k += 1.04) add(box(0.7, 0.8, 3.3), stoneM, k, 9.4, -9.6, G, { cast: false });
  add(box(3.0, 4.2, 0.1), C('#1f1a22'), 0, 2.1, -7.95, G, { cast: false }); bars(G, -1.35, 1.35, -7.85, 3.0, 0.27);
  const br = add(tbox(3.2, 0.2, 4.6, 1.2), M.plank, 0, 0.0, -6.0, G); br.rotation.x = -0.03;                                                    // drawbridge
  for (const s of [-1, 1]) tube([V3(s * 1.5, 0.1, -4.0), V3(s * 1.5, 5.5, -7.9)], 0.03, M.iron, G, 2);
  for (const s of [-1, 1]) { torchOnWall(G, s * 2.2, 2.6, -7.85); hangBanner(G, s * 7, 4.6, -8.85, 1.4, 3.2, o.banner?.[0] || '#2f4a7a', o.banner?.[1] || '#e6c25a', s < 0 ? 'crown' : 'sun'); }
  for (const [tx, tz] of [[-12, 2], [11, 3], [-17, -2]]) mkTree(G, tx, tz, 1.2); mkRock(G, 5, 3, 0.9); mkBush(G, -4.5, -3.2, 1); mkBush(G, 4.4, -3.4, 0.9);
  return sceneHandle('castle', G, o);
};

// ===== 8. STATION: platform with canopy and clock, tracks, a steam locomotive and a carriage =====
const setStation = (x, z, o = {}) => {   // platform on the camera side, the train waits behind the people
  const G = grp(x, z), loco = C(o.loco || '#2f4a3a');
  add(tbox(60, 0.2, 30, 2), texM(P.dirt(111), 15, 8, '#a89a88'), 0, -0.1, 0, G, { cast: false });
  add(tbox(34, 0.9, 4.2, 1.2), texM(P.stone(112, 30, 8, 70, 96, 96), 17, 2, '#d8d0c4'), 0, 0.45, 1.5, G, { cast: false });                    // platform (top 0.9, z -0.6..3.6)
  add(box(34, 0.02, 0.3), C('#f2c14e'), 0, 0.91, -0.35, G, { cast: false });
  for (const rz of [-1.9, -3.3]) add(box(60, 0.12, 0.08), M.steel, 0, 0.16, rz, G, { cast: false });
  for (let lx = -29; lx <= 29; lx += 0.8) add(box(0.25, 0.1, 2.2), M.woodDark, lx, 0.05, -2.6, G, { cast: false });
  for (let k = -15; k <= 15; k += 5) add(cyl(0.12, 0.14, 4.2, 10), M.iron, k, 3.0, -0.2, G);
  add(box(34, 0.15, 4.8), C('#6a5a4a'), 0, 5.15, 1.4, G, { cast: false }); add(box(34, 0.45, 0.1), C('#c8b088'), 0, 4.88, 3.75, G, { cast: false });
  add(box(40, 6, 0.4), M.brick, 0, 3, -6.2, G, { cast: false }); for (let k = -16; k <= 16; k += 4) facadeWin(G, k, 3.2, -6.0, 1.1, 1.8, { frame: M.cream });
  const clk = new THREE.Group(); clk.position.set(0, 4.3, 1.2); G.add(clk); add(cyl(0.45, 0.45, 0.16, 24), C('#26262c'), 0, 0, 0, clk).rotation.x = Math.PI / 2;
  add(new THREE.CircleGeometry(0.38, 24), C('#f4f0e8'), 0, 0, 0.09, clk, { cast: false }); const hand = add(box(0.03, 0.3, 0.02), M.black, 0, 0.12, 0.1, clk, { cast: false });
  anim((W, f) => { hand.rotation.z = -f * 0.01; hand.position.set(0.12 * Math.sin(f * 0.01), 0.12 * Math.cos(f * 0.01), 0.1); });
  sign([[o.name || 'KING’S CROSS', 1]], 3.2, 0.5, G, 6, 4.3, 1.2, 0, { bg: '#26304d', fg: '#f4f0e8', border: '#f4f0e8' });
  for (const bx of [-9, 9]) mkBench(G, bx, 3.0, 2.2, 0).position.y = 0.9;
  mkCrate(G, -3.6, 2.6, 0.5, 0.9, 0.2); mkCrate(G, -3.1, 2.8, 0.4, 0.9, 0.6); mkBarrel(G, 12, 2.4, 0.8, 0.9);
  const L = new THREE.Group(); L.position.set(-7, 0.2, -2.6); G.add(L);                                                                         // locomotive, nose to -x
  add(cyl(0.85, 0.85, 5.2, 18), loco, 0, 1.3, 0, L).rotation.z = Math.PI / 2; add(box(2.2, 2.4, 2.0), loco, 3.4, 1.6, 0, L); add(box(2.4, 0.15, 2.3), M.black, 3.4, 2.85, 0, L);
  add(cyl(0.28, 0.36, 1.2, 12), M.black, -1.8, 2.6, 0, L); add(cyl(0.45, 0.3, 0.3, 12), M.black, -1.8, 3.3, 0, L); add(sph(0.35, 12, 8), M.brass, 0.4, 2.2, 0, L);
  add(box(0.15, 1.2, 2.0), M.black, -2.7, 0.6, 0, L); add(new THREE.ConeGeometry(0.9, 0.8, 4), C('#b5243a'), -3.0, 0.35, 0, L).rotation.set(0, Math.PI / 4, Math.PI / 2);
  for (const wx of [-1.6, 0, 1.6, 3.2]) for (const s_ of [-1, 1]) { const wh = add(cyl(0.55, 0.55, 0.1, 18), C('#b5243a'), wx, 0.55, s_ * 1.0, L); wh.rotation.x = Math.PI / 2; }
  add(sph(0.2, 10, 8), glow('#fff6d0', '#ffd27a', 1.2), -2.75, 1.5, 0, L, { cast: false });
  const car = new THREE.Group(); car.position.set(2.6, 0.2, -2.6); G.add(car); add(box(7, 2.3, 2.2), C(o.car || '#7a2a24'), 0, 1.75, 0, car); add(box(7.2, 0.2, 2.4), M.black, 0, 3.0, 0, car);
  for (let k = -2.6; k <= 2.6; k += 1.3) facadeWin(car, k, 1.95, 1.1, 0.8, 0.7, { frame: C('#d9a845'), glass: '#2e3f52' });
  for (const wx of [-2.5, 2.5]) for (const s_ of [-1, 1]) { const wh = add(cyl(0.4, 0.4, 0.1, 16), M.black, wx, 0.4, s_ * 1.0, car); wh.rotation.x = Math.PI / 2; }
  return sceneHandle('station', G, o);
};

// ===== 9. MARKET: town square with a fountain, striped stalls, fruit crates, bunting, low houses =====
const setMarket = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 9);
  add(tbox(40, 0.2, 30, 1.2), texM(P.stone(121, 32, 12, 64, 48, 32), 14, 10, '#e0d4c0'), 0, -0.1, -2, G, { cast: false });
  for (let k = -14; k < 14;) { const w = 3 + r() * 1.5, h = 4.5 + r() * 2.5, cx = k + w / 2; add(tbox(w, h, 0.6, 2), pick(r, [texM(P.plaster(122, 40), 2, 2, '#f0dcc0'), texM(P.plaster(123, 18), 2, 2, '#e8c0a8'), texM(P.plaster(124, 190), 2, 2, '#d0e0e0')]), cx, h / 2, -10, G, { cast: false });
    add(new THREE.ConeGeometry(w * 0.75, 1.6, 4), M.copper, cx, h + 0.8, -10, G, { cast: false }).rotation.y = Math.PI / 4;
    facadeWin(G, cx - w * 0.22, 2.9, -9.7, 0.6, 0.9, { shutters: '#3f6f4a' }); facadeWin(G, cx + w * 0.22, 2.9, -9.7, 0.6, 0.9, { shutters: '#3f6f4a' }); mkDoor(G, cx, -9.68, 0, pick(r, ['#5a2a2a', '#2f4a3a', '#2a3a5a']), 0.9, 2.0); k += w + 0.1; }
  add(cyl(1.6, 1.7, 0.55, 24), C('#d8d0c0'), 0, 0.275, -3, G); waterPlane(2.9, 2.9, G.position.x, 0.5, G.position.z - 3, world).userData.noCheck = true;
  add(cyl(0.2, 0.3, 1.6, 10), C('#d8d0c0'), 0, 1.1, -3, G); add(cyl(0.6, 0.2, 0.3, 14), C('#d8d0c0'), 0, 1.95, -3, G); add(sph(0.18, 10, 8), C('#d8d0c0'), 0, 2.25, -3, G);
  const stall = (sx, sz, ry, cols, fruit) => { const g = new THREE.Group(); g.position.set(sx, 0, sz); g.rotation.y = ry; G.add(g);
    add(box(2.4, 0.9, 1.0), M.wood, 0, 0.45, 0, g); for (const ex of [-1.15, 1.15]) for (const ez of [-0.45, 0.45]) add(box(0.08, 2.4, 0.08), M.woodDark, ex, 1.2, ez, g);
    for (let i = 0; i < 6; i++) add(box(0.42, 0.05, 1.5), C(cols[i % 2]), -1.05 + i * 0.42, 2.45, 0.15, g, { cast: false }).rotation.x = -0.25;
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) add(sph(0.08, 8, 6), C(fruit[i]), -0.8 + i * 0.75 + (k % 2) * 0.16, 0.96, -0.15 + Math.floor(k / 2) * 0.16, g, { cast: false }); return g; };
  stall(-5.2, -5.6, 0.25, ['#b5243a', '#f3ead6'], ['#d63a32', '#f2a03a', '#8fbf4a']); stall(5.2, -5.6, -0.25, ['#2f5f9a', '#f3ead6'], ['#f2c14e', '#7a4fa0', '#d63a32']);
  stall(-6.4, -1.2, 0.7, ['#3f8f4f', '#f3ead6'], ['#f2a03a', '#f2c14e', '#8fbf4a']);
  crateOf(G, 3.8, -3.6, '#d63a32'); crateOf(G, 4.6, -3.2, '#f2c14e'); mkBarrel(G, 7.4, -2.6); mkBarrel(G, -3.8, -7.2, 0.9); handCart(G, 7.2, 0.6, -0.6);
  mkBunting(G, V3(-8, 3.6, -8.6), V3(0, 3.2, -4.6), 10); mkBunting(G, V3(0, 3.2, -4.6), V3(8, 3.6, -8.6), 10);
  return sceneHandle('market', G, o);
};

// ===== 10. PRISON: stone cell block (three barred cells, cots, high windows), guard's desk, lantern =====
const setPrison = (x, z, o = {}) => {
  const G = grp(x, z), stoneM = texM(P.stone(131, 30, 8, 52, 96, 48), 4, 2, '#c8c0b4');
  mkRoom(G, { w: 12, d: 9, h: 4.2, floor: texM(P.stone(132, 30, 6, 46, 64, 64), 6, 4, '#b8b0a4'), wall: stoneM, skirt: C('#5a5a5a') });
  for (const cx of [-4, 0, 4]) { add(box(0.25, 4.2, 3.2), stoneM, cx - 2, 2.1, -2.9, G, { cast: false }); bars(G, cx - 1.75, cx + 1.75, -1.3, 4.1, 0.2);
    const cot = new THREE.Group(); cot.position.set(cx + 0.9, 0, -3.6); G.add(cot); add(box(1.8, 0.1, 0.8), M.wood, 0, 0.45, 0, cot); add(box(1.7, 0.08, 0.7), C('#8a8a7a'), 0, 0.53, 0, cot);
    for (const ex of [-0.8, 0.8]) add(box(0.08, 0.45, 0.7), M.woodDark, ex, 0.22, 0, cot);
    add(cyl(0.15, 0.12, 0.3, 10), M.ironLight, cx - 1.2, 0.15, -3.9, G); facadeWin(G, cx, 3.4, -4.38, 0.6, 0.45, { frame: C('#5a5a5a'), glass: '#9fc0e0' }); for (let bx = cx - 0.24; bx <= cx + 0.25; bx += 0.12) add(cyl(0.015, 0.015, 0.5, 5), M.iron, bx, 3.4, -4.3, G, { cast: false }); }
  add(box(12, 0.25, 0.25), stoneM, 0, 4.1, -1.3, G, { cast: false });
  mkTable(G, 3.6, 2.4, 1.4, 0.8, 0.78, M.woodDark); mkChair(G, 3.6, 3.2, Math.PI); mkCandle(G, 3.2, 0.82, 2.3); mkPapers(G, 3.9, 0.82, 2.4, 3, 13);
  add(new THREE.TorusGeometry(0.1, 0.015, 6, 14), M.brass, -5.7, 1.6, 1.0, G).rotation.y = Math.PI / 2; add(box(0.08, 0.1, 0.05), M.woodDark, -5.85, 1.72, 1.0, G);
  const lant = add(box(0.24, 0.32, 0.24), glow('#ffe0a0', '#ffb050', 1.4), -1, 3.0, 0.4, G, { cast: false }); add(cyl(0.008, 0.008, 1.0, 4), M.black, -1, 3.65, 0.4, G, { cast: false });
  anim((W, f) => { lant.rotation.z = 0.06 * Math.sin(f * 0.05); });
  mkBench(G, -3.2, 2.8, 1.8, 0);
  return sceneHandle('prison', G, o);
};

// ===== 11. MOUNTAIN: snowfield with peaks, a climbers' camp (dome tents), ice rocks, fixed rope up the slope, summit flag =====
const setMountain = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 11), snow = C('#f4f8fc');
  add(tbox(120, 0.2, 90, 4), texM(P.plaster(141, 210), 30, 22, '#f4f8fc'), 0, -0.1, -20, G, { cast: false });
  peak(G, -14, -38, 26, 14); peak(G, 6, -46, 34, 18); peak(G, 26, -40, 22, 12); peak(G, -34, -30, 16, 11);
  const slope = add(new THREE.ConeGeometry(13, 11, 9), snow, 4, 5.3, -18, G, { cast: false }); slope.rotation.y = 0.3;
  for (let k = 0; k < 10; k++) { const m = add(new THREE.DodecahedronGeometry(0.5 + r() * 0.9, 0), C(pick(r, ['#8a8a92', '#7a7a84', '#9a9aa4'])), -10 + r() * 20, 0.1, -3 - r() * 9, G); m.rotation.set(r() * 3, r() * 3, r() * 3); m.scale.y = 0.6; }
  for (const [tx, tz, col] of [[-3.6, -2.4, '#e0583a'], [-1.0, -3.6, '#f2c14e']]) { const d = add(sph(1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), C(col), tx, 0, tz, G); d.scale.set(1.2, 0.9, 1);
    add(new THREE.CircleGeometry(0.4, 12, 0, Math.PI), C('#3a2e22'), tx, 0.02, tz + 1.05, G, { cast: false }); }
  const pts = [V3(1.5, 0.8, -1.5), V3(3.2, 2.6, -8), V3(4, 6.5, -14), V3(4, 10.6, -18)]; tube(pts, 0.025, C('#d63a32'), G, 20);
  for (const p of pts.slice(0, 3)) add(cyl(0.03, 0.03, 1.0, 5), M.steelDark, p.x, p.y - 0.4, p.z, G);
  add(cyl(0.03, 0.03, 2, 5), M.steelDark, 4, 11.8, -18, G); add(new THREE.PlaneGeometry(0.9, 0.55), toon({ color: o.flag || '#d63a32', side: THREE.DoubleSide }), 4.46, 12.5, -18, G, { cast: false });
  mkCrate(G, 1.6, -1.2, 0.5); add(cyl(0.02, 0.03, 0.9, 5), M.steelDark, 2.2, 0.45, -0.6, G).rotation.z = 0.3;
  return sceneHandle('mountain', G, o);
};

// ===== 12. PRESS ROOM: newspaper works (big press, paper rolls, stacks, drying lines, type cases, desks) =====
const setPress = (x, z, o = {}) => {
  const G = grp(x, z), news = toon({ map: ctex(newsCanvas(o.paper || 'THE HERALD')) });
  mkRoom(G, { w: 14, d: 10, h: 5, floor: texM(P.planks(151), 6, 4, '#a88a6a'), wall: M.brick, skirt: M.woodDark });
  mkBeams(G, 14, 10, 5, 5);
  const PR = new THREE.Group(); PR.position.set(-3.2, 0, -2.6); G.add(PR);                                                                       // press
  for (const s of [-1, 1]) add(box(0.3, 2.6, 1.6), M.iron, s * 1.3, 1.3, 0, PR); add(box(2.9, 0.4, 1.6), M.iron, 0, 2.6, 0, PR);
  add(box(2.3, 0.3, 1.3), M.ironLight, 0, 1.6, 0, PR); add(box(2.6, 0.15, 1.4), M.woodDark, 0, 0.95, 0.2, PR);
  for (const ry of [0.6, 1.25]) { const rl = add(cyl(0.22, 0.22, 2.4, 14), C('#26262c'), 0, ry, 1.0, PR); rl.rotation.z = Math.PI / 2; }
  const wheel = add(new THREE.TorusGeometry(0.75, 0.06, 8, 24), M.iron, 1.5, 1.4, 0, PR); wheel.rotation.y = Math.PI / 2;
  anim((W, f) => { wheel.rotation.x = f * 0.05; });
  for (const [rx, rz] of [[0.4, -3.9], [1.4, -3.9]]) { const rl = add(cyl(0.45, 0.45, 1.2, 18), C('#f3ecd8'), rx, 0.45, rz, G); rl.rotation.x = Math.PI / 2; }
  for (const [sx, sz, n] of [[2.6, -1.6, 9], [3.2, -1.2, 6], [-0.6, 0.4, 7]]) for (let k = 0; k < n; k++) { const m = add(box(0.55, 0.04, 0.75), k === n - 1 ? news : M.cream, sx, 0.02 + k * 0.045, sz, G, { cast: false }); m.rotation.y = (k % 3) * 0.04; }
  for (const lz of [-0.5, 1.2]) { tube([V3(-6.8, 3.4, lz), V3(6.8, 3.4, lz)], 0.008, M.black, G, 2);
    for (let k = -6; k <= 6; k += 1.1) add(new THREE.PlaneGeometry(0.5, 0.68), toon({ map: news.map, side: THREE.DoubleSide }), k, 3.04, lz, G, { cast: false }); }
  const TC = new THREE.Group(); TC.position.set(5.2, 0, -4.6); G.add(TC); add(box(2.6, 1.9, 0.5), M.wood, 0, 0.95, 0, TC);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) add(box(0.36, 0.3, 0.05), M.woodDark, -1.05 + i * 0.42, 0.4 + k * 0.42, 0.26, TC, { cast: false });
  mkTable(G, 3.4, 1.6, 1.6, 0.8, 0.76, M.woodDark); mkChair(G, 3.4, 2.4, Math.PI); add(box(0.5, 0.18, 0.4), M.black, 3.3, 0.88, 1.55, G); add(box(0.46, 0.03, 0.12), C('#f3ecd8'), 3.3, 1.02, 1.4, G).rotation.x = -0.6;
  mkLamp(G, 3.9, 0.8, 1.4); mkHangLamp(G, -3.2, 5, -1.0, 1.4); mkHangLamp(G, 2.4, 5, 0.2, 1.4);
  for (const wx of [-4, 0, 4]) mkWindow(G, wx, 3.2, -4.88, 0, 1.4, 1.4, true);
  return sceneHandle('press', G, o);
};
// ---------- world: Thorp & Shannon's roulette computer (1961). A = Las Vegas casino (x 0), B = Shannon's basement lab through the right-wall doorway (x 14), C = museum today (x 200) ----------
const LX = 14, MX = 200;
const MR = { carpet: texM(P.plaster(25, 340), 6, 6, '#7a2f4a'), casinoWall: texM(P.plaster(26, 20), 4, 3, '#3a2a4a'), lab: texM(P.planks(57), 4, 2, '#a8846a'), labWall: texM(P.stone(58, 30, 8, 60, 96, 40), 4, 2, '#b8b0a0'),
  museum: texM(P.plaster(27, 10), 4, 3, '#f2f2ee'), felt: C('#2f7f4a') };
const wheelTex = () => { const [c, g] = mkCanvas(512, 512); g.translate(256, 256); for (let i = 0; i < 37; i++) { const a0 = i / 37 * Math.PI * 2, a1 = (i + 1) / 37 * Math.PI * 2;
  g.fillStyle = i === 0 ? '#3f8f4f' : i % 2 ? '#b5243a' : '#1f1a1c'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 250, a0, a1); g.fill(); }
  g.fillStyle = '#c8a02a'; g.beginPath(); g.arc(0, 0, 150, 0, 7); g.fill(); g.fillStyle = '#6a3f24'; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill();
  g.fillStyle = '#f2c14e'; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.fillRect(-8, -110, 16, 110); g.restore(); } return ctex(c); };
const WT = wheelTex();
const mkWheel = (G, x, y, z, r, name) => { const g = new THREE.Group(); g.position.set(x, y, z); G.add(g); add(cyl(r * 1.25, r * 1.3, 0.14, 32), M.woodDark, 0, 0, 0, g);
  const top = new THREE.Group(); top.position.y = 0.075; g.add(top); const d = add(new THREE.CircleGeometry(r, 40), toon({ map: WT }), 0, 0, 0, top, { cast: false }); d.rotation.x = -Math.PI / 2;
  add(cyl(0.04, 0.05, 0.12, 8), M.brass, 0, 0.06, 0, top); obj(name, top); const ball = add(sph(0.03, 10, 8), M.white, r * 1.1, 0.1, 0, g); obj(name + 'Ball', ball); return g; };

// ================= A: the casino =================
const A = grp(0, 0);
mkRoom(A, { w: 16, d: 12, h: 4.5, floor: MR.carpet, wall: MR.casinoWall, skirt: M.brass, noR: true, ceiling: C('#2a1f36') });
mkDoorWall(A, 8, 12, 4.5, 0.4, 2.2, MR.casinoWall);
sign([['LAS VEGAS · 1961', 1]], 3.6, 0.7, A, 0, 3.7, -5.85, 0, { bg: '#1f1a2c', fg: '#ff5aa8', border: '#7fd8ff' });
sign([['ROULETTE', 1]], 2.2, 0.5, A, 0, 2.85, -1.6, 0, { bg: '#b5243a', fg: '#f2c14e', border: '#f2c14e' }); add(cyl(0.01, 0.01, 1.5, 4), M.black, 0, 3.85, -1.6, A);   // hangs below the sight line to the wall sign
// roulette table
const TB = [0, -1.6]; add(box(3.0, 0.8, 1.4), M.woodDark, TB[0], 0.4, TB[1], A); add(box(2.9, 0.04, 1.3), MR.felt, TB[0], 0.82, TB[1], A);
{ const [c, g] = mkCanvas(512, 256); g.fillStyle = '#2f7f4a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#f4f0e8'; g.lineWidth = 3; for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) {
  g.fillStyle = (i + k) % 2 ? '#b5243a' : '#1f1a1c'; g.fillRect(40 + i * 38, 30 + k * 50, 36, 48); g.strokeRect(40 + i * 38, 30 + k * 50, 36, 48); g.fillStyle = '#f4f0e8'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText(1 + i * 3 + k, 58 + i * 38, 60 + k * 50); }
  const lay = add(new THREE.PlaneGeometry(1.8, 0.9), toon({ map: ctex(c) }), TB[0] + 0.5, 0.845, TB[1], A, { cast: false }); lay.rotation.x = -Math.PI / 2; }
mkWheel(A, TB[0] - 1.0, 0.9, TB[1], 0.38, 'wheel');
for (let i = 0; i < 8; i++) { const st = 2 + (i * 3) % 5; for (let k = 0; k < st; k++) add(cyl(0.035, 0.035, 0.012, 12), C(['#b5243a', '#3a6fd1', '#f2c14e', '#f4f0e8'][i % 4]), TB[0] + 0.1 + i * 0.16, 0.85 + k * 0.013, TB[1] + 0.5, A, { cast: false }); }
// the toe switch (under the table, at Shannon's foot) and the tiny earpiece wire glint
const toe = add(box(0.08, 0.03, 0.05), M.brass, -1.75, 0.02, -0.35, A); obj('toe', toe);
// slot machines along the left wall, chandeliers, bar
const slot = (x, z, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; A.add(g); add(box(0.7, 1.6, 0.6), C(col), 0, 0.8, 0, g); add(box(0.5, 0.3, 0.05), M.white, 0, 1.15, 0.31, g);
  for (const k of [-1, 0, 1]) add(box(0.12, 0.2, 0.02), C(['#b5243a', '#f2c14e', '#3f8f4f'][k + 1]), k * 0.15, 1.15, 0.34, g); add(cyl(0.02, 0.02, 0.4, 6), M.steel, 0.4, 1.2, 0, g); add(sph(0.05), M.red, 0.4, 1.42, 0, g); };
for (let i = 0; i < 6; i++) slot(-7.4, -4.5 + i * 1.2, ['#3a6fd1', '#b5243a', '#7a4fa0'][i % 3]);
for (const x of [-4, 0, 4]) { const ch = new THREE.Group(); ch.position.set(x, 3.9, -0.6); A.add(ch); add(cyl(0.02, 0.02, 0.6, 4), M.brass, 0, 0.3, 0, ch); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(sph(0.08), M.bulb, Math.cos(a) * 0.45, -0.1, Math.sin(a) * 0.45, ch, { cast: false }); } add(new THREE.TorusGeometry(0.45, 0.03, 6, 24), M.brass, 0, -0.1, 0, ch).rotation.x = Math.PI / 2; }
add(box(4.0, 1.1, 0.7), M.woodDark, 2.5, 0.55, -5.2, A); add(box(4.2, 0.06, 0.8), M.brass, 2.5, 1.12, -5.2, A); mkShelf(A, 2.5, 1.8, -5.85, 3.8, 0, 2, 13);
sign([['BAR', 1]], 0.8, 0.35, A, 2.5, 3.0, -5.84, 0, { bg: '#1f1a2c', fg: '#7fd8ff', border: '#ff5aa8' });
mkRug(A, 0, -1.4, 6, 4.4, '#1f1a2c', '#f2c14e'); mkPlant(A, 7.2, -5.2, 1.3); mkPlant(A, -7.2, 5.2, 1.2);

mkTable(A, -4.0, 2.4, 1.6, 1.0, 0.8, M.woodDark, MR.felt); for (let i = 0; i < 5; i++) add(new THREE.PlaneGeometry(0.1, 0.14), C('#f4f0e8'), -4.4 + i * 0.18, 0.83, 2.4, A, { cast: false }).rotation.x = -Math.PI / 2;
const y66 = obj('y66', sign([['TOLD NO ONE', 0.6], ['UNTIL 1966', 1]], 1.8, 0.75, A, 5.2, 2.2, 1.0, -0.6, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' })); y66.scale.setScalar(0.001);

// ================= B: Shannon's basement lab =================
const B = grp(LX, 0);
mkRoom(B, { w: 12, d: 12, h: 3.6, floor: MR.lab, wall: MR.labWall, skirt: M.woodDark, noL: true, ceiling: MR.lab }); mkBeams(B, 12, 12, 3.6, 5);
sign([["SHANNON'S BASEMENT", 1], ['WINCHESTER, MASS.', 0.5]], 2.6, 0.7, B, 0, 3.0, -5.85, 0, { bg: '#3a2418', fg: '#f2c14e', border: '#f2c14e' });
mkTable(B, 1.0, -3.6, 3.0, 1.0, 0.85, M.wood); mkTable(B, -2.6, -2.4, 1.8, 1.4, 0.85, M.woodDark, MR.felt);
mkWheel(B, -2.6, 0.95, -2.4, 0.42, 'wheel2');
// oscilloscope
const osc = new THREE.Group(); osc.position.set(2.0, 0.87, -3.8); B.add(osc); add(box(0.6, 0.45, 0.5), C('#5a6a7a'), 0, 0.225, 0, osc);
{ const [c, g] = mkCanvas(256, 200); g.fillStyle = '#0f2a1a'; g.fillRect(0, 0, 256, 200); g.strokeStyle = '#7fff9a'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x < 256; x++) g.lineTo(x, 100 + 50 * Math.sin(x * 0.08)); g.stroke();
  add(new THREE.PlaneGeometry(0.32, 0.25), new THREE.MeshBasicMaterial({ map: ctex(c) }), -0.08, 0.25, 0.255, osc, { cast: false }); }
// the computer: a cigarette-pack-sized box with 12 transistors, plus a pack for scale
const comp = new THREE.Group(); comp.position.set(0.5, 0.87, -3.5); B.add(comp); obj('comp', comp);
add(box(0.24, 0.05, 0.16), C('#3f6f4a'), 0, 0.025, 0, comp); for (let i = 0; i < 12; i++) { add(cyl(0.012, 0.012, 0.03, 8), M.black, -0.09 + (i % 6) * 0.036, 0.065, -0.035 + Math.floor(i / 6) * 0.07, comp); }
for (let i = 0; i < 4; i++) add(box(0.05, 0.008, 0.015), C(['#b5243a', '#f2c14e', '#3a6fd1', '#e0583a'][i]), 0.06 - i * 0.03, 0.055, 0.0, comp);
const pack = add(box(0.09, 0.14, 0.05), C('#f4f0e8'), 0.85, 0.94, -3.5, B); add(box(0.092, 0.05, 0.052), C('#b5243a'), 0.85, 0.98, -3.5, B);
const wire = add(cyl(0.005, 0.005, 1.2, 4), M.black, 0.3, 0.88, -3.2, B); wire.rotation.z = Math.PI / 2;
mkCandle(B, -0.2, 0.87, -3.9); add(cyl(0.05, 0.05, 0.1, 10), C('#e8c8a0'), 1.5, 0.92, -3.3, B); add(cyl(0.035, 0.035, 0.12, 10), C('#8a5a32'), 1.7, 0.93, -3.25, B);
const gumL = sign([['SPIRIT GUM', 1]], 0.35, 0.1, B, 1.7, 1.08, -3.22, 0, { bg: '#f4efe0', fg: '#2b211c', border: '#8a5a32' });
const paintL = sign([['PAINT', 1]], 0.25, 0.08, B, 1.5, 1.04, -3.24, 0, { bg: '#f4efe0', fg: '#2b211c', border: '#8a5a32' });
// chalkboard: entropy, bits, and the result bars
add(box(4.2, 2.0, 0.06), C('#2f4a3a'), -2.4, 2.0, -5.86, B); add(box(4.3, 0.08, 0.12), M.wood, -2.4, 0.98, -5.82, B);
sign([['H = −Σ p log p', 1]], 1.8, 0.45, B, -3.4, 2.6, -5.82, 0, { bg: '#2f4a3a', fg: '#f4f0e8', border: '#2f4a3a' });
sign([['0 1 1 0 1 0 0 1', 1]], 1.8, 0.35, B, -3.4, 2.05, -5.82, 0, { bg: '#2f4a3a', fg: '#f2c14e', border: '#2f4a3a' });
const bar = (name, x, col) => { const g = new THREE.Group(); g.position.set(x, 1.1, -5.8); B.add(g); add(box(0.45, 1, 0.05), C(col), 0, 0.5, 0, g); g.scale.y = 0.001; obj(name, g); };
bar('gainBar', -1.6, '#3f8f4f'); bar('edgeBar', -0.8, '#b5243a');
const l44 = obj('l44', sign([['+44%', 1]], 0.6, 0.3, B, -1.6, 2.75, -5.78, 0, { bg: '#3f8f4f', fg: '#ffffff', border: '#f4f0e8' })); l44.scale.setScalar(0.001);
const l5 = obj('l5', sign([['HOUSE ~5%', 1]], 0.8, 0.26, B, -0.8, 1.45, -5.78, 0, { bg: '#b5243a', fg: '#ffffff', border: '#f4f0e8' })); l5.scale.setScalar(0.001);
// blackjack cards spread on the felt
for (let i = 0; i < 5; i++) { const [c, g] = mkCanvas(128, 180); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 180); g.fillStyle = i % 2 ? '#b5243a' : '#1f1a1c'; g.font = 'bold 60px Georgia'; g.textAlign = 'center'; g.fillText(['A', 'K', '10', 'Q', 'J'][i], 64, 110);
  const cd = add(new THREE.PlaneGeometry(0.12, 0.17), toon({ map: ctex(c) }), -3.1 + i * 0.14, 0.97, -1.72, B, { cast: false }); cd.rotation.x = -Math.PI / 2; cd.rotation.z = (i - 2) * 0.12; }
const juggle = []; for (let i = 0; i < 3; i++) { juggle.push(obj('jb' + i, add(sph(0.06, 10, 8), C(['#b5243a', '#f2c14e', '#3a6fd1'][i]), 3.0, -5, 0, B))); }
mkShelf(B, 4.6, 1.5, -5.85, 2.2, 0, 3, 17); mkHangLamp(B, 1.0, 3.6, -3.0, 0.9); mkHangLamp(B, -2.6, 3.6, -2.2, 0.9); mkCrate(B, 5.2, 4.8, 0.7); mkBarrel(B, -5.2, 4.6);
const unicycle = new THREE.Group(); unicycle.position.set(5.0, 0, -1.6); B.add(unicycle); add(new THREE.TorusGeometry(0.3, 0.04, 8, 24), M.black, 0, 0.32, 0, unicycle); add(cyl(0.02, 0.02, 0.9, 6), M.steel, 0, 0.75, 0, unicycle); add(box(0.25, 0.05, 0.1), M.black, 0, 1.2, 0, unicycle);

// ================= C: museum today =================
const Cm = grp(MX, 0);
mkRoom(Cm, { w: 10, d: 9, h: 4, floor: M.parquet, wall: MR.museum, skirt: M.steelDark, ceiling: MR.museum });
sign([['FIRST WEARABLE', 0.8], ['COMPUTER · 1961', 1]], 2.6, 0.8, Cm, 0, 3.0, -4.38, 0, { bg: '#26304d', fg: '#7fd8ff', border: '#7fd8ff' });
add(box(1.0, 1.0, 0.8), M.white, 0, 0.5, -2.0, Cm); add(box(0.96, 0.6, 0.76), M.glass, 0, 1.3, -2.0, Cm, { cast: false });
const comp2 = new THREE.Group(); comp2.position.set(0, 1.0, -2.0); Cm.add(comp2); add(box(0.24, 0.05, 0.16), C('#3f6f4a'), 0, 0.025, 0, comp2);
for (let i = 0; i < 12; i++) add(cyl(0.012, 0.012, 0.03, 8), M.black, -0.09 + (i % 6) * 0.036, 0.065, -0.035 + Math.floor(i / 6) * 0.07, comp2);
add(box(0.35, 0.12, 0.02), C('#f4efe0'), 0, 1.06, -1.6, Cm);
mkFrame(Cm, -3.2, 2.2, -4.36, 0, 1.4, 1.0, (g, W, H) => { g.fillStyle = '#2f7f4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8a02a'; g.beginPath(); g.arc(W / 2, H / 2, H * 0.4, 0, 7); g.fill(); g.fillStyle = '#6a3f24'; g.beginPath(); g.arc(W / 2, H / 2, H * 0.25, 0, 7); g.fill(); }, '#26304d');
mkFrame(Cm, 3.2, 2.2, -4.36, 0, 1.2, 1.0, (g, W, H) => { g.fillStyle = '#f4efe0'; g.fillRect(0, 0, W, H); g.fillStyle = '#26304d'; g.font = `bold ${H * 0.22}px Georgia`; g.textAlign = 'center'; g.fillText('THORP', W / 2, H * 0.42); g.fillText('SHANNON', W / 2, H * 0.72); }, '#26304d');
mkRopePosts(Cm, [[-1.0, -1.0], [1.0, -1.0]]); mkPlant(Cm, 4.2, -3.6, 1.2); mkBench(Cm, 0, 2.2, 2);
﻿// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);    // contact shadow: dense core under the feet, long soft falloff
  r.addColorStop(0, 'rgba(20,14,30,0.78)'); r.addColorStop(0.28, 'rgba(20,14,30,0.5)'); r.addColorStop(0.6, 'rgba(20,14,30,0.16)'); r.addColorStop(1, 'rgba(20,14,30,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- atmosphere: a deterministic particle field that wraps around the camera (light preset: atmo, atmoAmt, atmoCol) ----------
// presets: dust (interiors), embers (fires, forges), snow, rain, haze (candle rooms, smoke). Never inked, never in the depth pass.
const ATMO = {
  dust:   { n: 7000, box: 7, size: 0.012, col: '#fff1d0', alpha: 0.6, drift: [0.03, 0.012, 0.02], wob: 0.06 },
  embers: { n: 1400, box: 9, size: 0.03, col: '#ffb050', alpha: 0.95, drift: [0.05, 0.35, 0.0], wob: 0.15, add: 1, flicker: 1 },
  snow:   { n: 7000, box: 16, size: 0.045, col: '#ffffff', alpha: 0.85, drift: [0.08, -0.55, 0.03], wob: 0.12 },
  rain:   { n: 9000, box: 14, size: 0.06, col: '#cfe0f0', alpha: 0.4, drift: [0.15, -7.0, 0.05], wob: 0, streak: 1 },
  haze:   { n: 900, box: 16, size: 3.2, col: null, alpha: 0.03, drift: [0.06, 0.015, 0.03], wob: 0.1, soft: 1 },   // col null = the fog colour
};
const atmoU = { t: { value: 0 }, camPos: { value: new THREE.Vector3() }, boxS: { value: 10 }, drift: { value: new THREE.Vector3() }, wob: { value: 0 }, size: { value: 0.02 },
  alpha: { value: 0 }, col: { value: new THREE.Color() }, pxScale: { value: 1000 }, streak: { value: 0 }, flicker: { value: 0 }, soft: { value: 0 } };
const atmoMat = new THREE.ShaderMaterial({ uniforms: atmoU, transparent: true, depthWrite: false, fog: false,
  vertexShader: `attribute float r; uniform float t, boxS, wob, size, alpha, pxScale, streak, flicker; uniform vec3 camPos, drift; varying float vA;
    void main(){ vec3 p = position * boxS + drift * t + wob * vec3(sin(t * .7 + r * 40.), sin(t * .9 + r * 23.), cos(t * .6 + r * 31.));
      p = mod(p - camPos + boxS * .5, boxS) - boxS * .5 + camPos;
      vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z; gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(size * pxScale / max(d, .05) * (streak > 0. ? 6. : 1.), 1., 512.);
      vA = alpha * smoothstep(.15, .7, d) * (1. - smoothstep(boxS * .3, boxS * .5, length(p - camPos)));
      if (flicker > 0.) vA *= .55 + .45 * sin(t * 9. + r * 60.); }`,
  fragmentShader: `uniform vec3 col; uniform float streak, soft; varying float vA;
    void main(){ vec2 q = gl_PointCoord - .5;
      float a = streak > 0. ? smoothstep(.06, 0., abs(q.x)) * smoothstep(.5, .15, abs(q.y)) : soft > 0. ? exp(-dot(q, q) * 7.) : smoothstep(.5, .25, length(q));
      if (a * vA < .003) discard; gl_FragColor = vec4(col, a * vA); }` });
const atmoGeo = {}; const atmo = new THREE.Points(new THREE.BufferGeometry(), atmoMat);
atmo.frustumCulled = false; atmo.userData.ndSkip = true; atmo.renderOrder = 3; atmo.visible = false; scene.add(atmo);
const geoFor = (name, n) => atmoGeo[name] ??= (() => { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), r = new Float32Array(n);
  let s = 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { pos[i * 3] = rnd(); pos[i * 3 + 1] = rnd(); pos[i * 3 + 2] = rnd(); r[i] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1)); return g; })();
function applyAtmo(L, f) {
  const k = L.atmo && ATMO[L.atmo], amt = L.atmoAmt ?? 1;
  atmo.visible = !!k && amt > 0.01; if (!atmo.visible) return;
  atmo.geometry = geoFor(L.atmo, k.n); atmoMat.blending = k.add ? THREE.AdditiveBlending : THREE.NormalBlending;
  atmoU.t.value = f / 30; atmoU.boxS.value = k.box; atmoU.drift.value.set(...k.drift); atmoU.wob.value = k.wob; atmoU.size.value = k.size * (L.atmoSize ?? 1);
  atmoU.alpha.value = k.alpha * amt; atmoU.col.value.set(L.atmoCol || k.col || L.fog); atmoU.streak.value = k.streak || 0; atmoU.flicker.value = k.flicker || 0; atmoU.soft.value = k.soft || 0;
}
function placeAtmo() { atmoU.camPos.value.copy(camera.position); atmoU.pxScale.value = H / (2 * Math.tan(rx(camera.fov) / 2)); }
function placeHeightFog(L) {
  inkU.hf.value = L.hfog ?? 0; if (!inkU.hf.value) return;
  inkU.hfCol.value.set(L.hfogCol || L.fog); inkU.hfBase.value = L.hfogBase ?? 0; inkU.hfTop.value = L.hfogTop ?? 1.6; inkU.hfStart.value = L.hfogStart ?? 3;
  inkU.camW.value.copy(camera.matrixWorld); const ty = Math.tan(rx(camera.fov) / 2); inkU.tanH.value.set(ty * camera.aspect, ty);
}

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
// ---------- glow: bloom on bright non-character pixels + sun shafts through the sky (light preset: bloom, bloomThr, shafts) ----------
const QW = W / 4, QH = H / 4, rtQ = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(QW, QH, { type: THREE.HalfFloatType }));
const qVS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const brightU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, thr: { value: 0.97 } };
const brightScene = fs(new THREE.ShaderMaterial({ uniforms: brightU, vertexShader: qVS,      // bright pass: cards (faces) and the sky never bloom
  fragmentShader: `uniform sampler2D col, nd; uniform float thr; varying vec2 vUv;
    void main(){ vec3 acc = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = (vec2(float(i - (i/2)*2), float(i/2)) - .5) * 2. / vec2(${W}., ${H}.);
      vec4 n = texture2D(nd, vUv + o); vec3 c = texture2D(col, vUv + o).rgb; bool card = dot(n.rgb, n.rgb) < .01 && n.a > 0.;
      float l = max(c.r, max(c.g, c.b)); if (!card && n.a > 0.) acc += c * smoothstep(thr, thr + .12, l); }
      gl_FragColor = vec4(acc / 4., 1.); }` }));
const blurU = { src: { value: null }, dir: { value: new THREE.Vector2() } };
const blurScene = fs(new THREE.ShaderMaterial({ uniforms: blurU, vertexShader: qVS,
  fragmentShader: `uniform sampler2D src; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 a = texture2D(src, vUv).rgb * .2270; float w[4]; w[0]=.1946; w[1]=.1216; w[2]=.0541; w[3]=.0162;
      for (int i = 0; i < 4; i++) { vec2 o = dir * float(i + 1) * 1.6; a += (texture2D(src, vUv + o).rgb + texture2D(src, vUv - o).rgb) * w[i]; }
      gl_FragColor = vec4(a, 1.); }` }));
const shaftU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, sun: { value: new THREE.Vector2() }, tint: { value: new THREE.Color() } };
const shaftScene = fs(new THREE.ShaderMaterial({ uniforms: shaftU, vertexShader: qVS,         // radial blur of the visible sky toward the sun
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 sun; uniform vec3 tint; varying vec2 vUv;
    void main(){ vec2 d = (sun - vUv) / 48.; vec2 uv = vUv; float decay = 1., acc = 0.;
      for (int i = 0; i < 48; i++) { uv += d; vec4 n = texture2D(nd, uv); float sky = n.a <= 0. ? 1. : 0.;
        vec3 c = texture2D(col, uv).rgb; float near = exp(-length((uv - sun) * vec2(.5625, 1.)) * 7.);   // only sky close to the sun casts rays
        acc += sky * near * max(c.r, max(c.g, c.b)) * decay; decay *= .965; }
      gl_FragColor = vec4(tint * acc / 48. * 3.2, 1.); }` }));
const sunScreen = new THREE.Vector3();
/** builds rtQ[0] = bloom + shafts for this camera; returns false when there is nothing to add */
function glowPass(L) {
  const bloom = L.bloom ?? 0, shafts = L.shafts ?? 0; inkU.glowK.value = 0; if (!bloom && !shafts) return false;
  renderer.setRenderTarget(rtQ[0]); renderer.setClearColor(0x000000, 1); renderer.clear();
  if (bloom) { brightU.thr.value = L.bloomThr ?? 0.97; renderer.render(brightScene, fsCam);
    for (const [src, dst, x, y] of [[0, 1, 1, 0], [1, 0, 0, 1], [0, 1, 2, 0], [1, 0, 0, 2]]) { blurU.src.value = rtQ[src].texture; blurU.dir.value.set(x / QW, y / QH); renderer.setRenderTarget(rtQ[dst]); renderer.render(blurScene, fsCam); } }
  inkU.bloomK.value = bloom;
  sunScreen.copy(skyU.sunDir.value).multiplyScalar(1000).add(camera.position).project(camera);
  const front = sunScreen.z < 1 && Math.abs(sunScreen.x) < 1.6 && Math.abs(sunScreen.y) < 1.6;
  inkU.shaftK.value = shafts && front ? shafts : 0;
  if (inkU.shaftK.value) { shaftU.sun.value.set(sunScreen.x * 0.5 + 0.5, sunScreen.y * 0.5 + 0.5); shaftU.tint.value.set(L.sun);
    renderer.setRenderTarget(rtQ[2]); renderer.render(shaftScene, fsCam); }
  inkU.glowK.value = 1; return true;
}
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 },
  wrap: { value: 0.3 }, wrapPx: { value: 5 },
  glow: { value: rtQ[0].texture }, shaft: { value: rtQ[2].texture }, glowK: { value: 0 }, bloomK: { value: 0 }, shaftK: { value: 0 },
  hf: { value: 0 }, hfCol: { value: new THREE.Color() }, hfBase: { value: 0 }, hfTop: { value: 2 }, hfStart: { value: 4 }, camW: { value: new THREE.Matrix4() }, tanH: { value: new THREE.Vector2(1, 1) } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  uniform float wrap, wrapPx;
  uniform sampler2D glow, shaft; uniform float glowK, bloomK, shaftK;
  uniform float hf, hfBase, hfTop, hfStart; uniform vec3 hfCol; uniform mat4 camW; uniform vec2 tanH;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    vec4 n0 = texture2D(nd, vUv);
    if (glowK > 0.) { bool card0 = dot(n0.rgb, n0.rgb) < .01 && n0.a > 0.;   // glow never lands on a face
      vec3 add_ = texture2D(glow, vUv).rgb * bloomK * 1.6 + texture2D(shaft, vUv).rgb * shaftK; if (!card0) c += add_; }
    if (wrap > 0. && dot(n0.rgb, n0.rgb) < .01 && n0.a > 0.) {    // light wrap: the set's colour bleeds a few px into a card's silhouette edge
      vec3 acc = vec3(0.); float k = 0.;
      for (int i = 0; i < 12; i++) { vec2 o = vec2(cos(float(i) * .5236), sin(float(i) * .5236)) * wrapPx / res; vec4 s = texture2D(nd, vUv + o);
        if (!(dot(s.rgb, s.rgb) < .01 && s.a > 0.) || s.a > n0.a + .5) { acc += texture2D(col, vUv + o * 1.8).rgb; k += 1.; } }
      if (k > 0.) c = mix(c, acc / k, wrap * k / 12.); }
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (hf > 0.) { vec4 g = texture2D(nd, vUv); float d0 = g.a;           // height fog: thick near the ground, thin with height and near the camera
      if (d0 > 0. && dot(g.rgb, g.rgb) >= .01) { vec3 wp = (camW * vec4(vec3((vUv * 2. - 1.) * tanH * d0, -d0), 1.)).xyz;
        float hk = 1. - smoothstep(hfBase, hfTop, wp.y); float dk = 1. - exp(-max(d0 - hfStart, 0.) * hf);
        c = mix(c, hfCol, clamp(hk * dk, 0., .92)); } }
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
  applyAtmo(L, f);
  inkU.wrap.value = L.wrap ?? 0.3;
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}
// ---------- per-frame world state ----------
function worldState(W, f) {
  waterU.t.value = f / 30;
  runAnims(W, f);   // W.obj, W.rings, W.puffs, W.bolts + anim() callbacks (engine/parts/35_sets.js)
}
function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1, br = a.breath || 0; c.mesh.scale.set(s * (1 + br) * (a.flip ? -1 : 1), s * (1 - br), s);   // breathing: squash about the feet, no redraw
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set('#ffffff'); c.mat.opacity = a.alpha ?? 1; // faces stay pure white: never tinted
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    const gy = a.ground ?? DECK, h = Math.max(0, a.y - gy);                  // contact shadow: tight and dark on the floor, fades and spreads as the actor lifts
    if (a.blob !== false && h < 0.8) { c.blob.visible = true; c.blob.position.set(a.x, gy + 0.02, a.z); const k = 1 + h * 0.8;
      c.blob.scale.set(0.8 * s * k, 0.42 * s * k, 1); c.blob.material.opacity = (a.alpha ?? 1) * (1 - h / 0.8); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (o.isPoints) { if (on) { o.userData.vis0 = o.visible; o.visible = false; } else if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } return; }   // air particles: never inked
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

// ---------- tempo: output frame F shows story frame F * TEMPO (video.json "tempo", 0.75 = everything 25% slower; the voice is stretched to match) ----------
const TEMPO = 1.0;
const camO = (F) => camAt(F * TEMPO);
/** world and actors at output time F, seen from camera state C (actors face the camera) */
const stage = (F, C) => { camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.updateMatrixWorld();
  const f = F * TEMPO, W_ = worldAt(f); worldState(W_, f); drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera); scene.updateMatrixWorld(); return W_; };

// ---------- motion blur: sub-frames across the shutter, world and actors move too (a tracked subject stays sharp) ----------
// story may export MOTION_BLUR = false | {px, max, shutter}. Readable text (sign(), text(mesh)) never smears more than 4 px.
const MBO = ST.MOTION_BLUR === false ? null : { px: 10, max: 12, shutter: 0.5, ...(ST.MOTION_BLUR || {}) };
const len3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const step = (F) => { const A = camO(F), B = camO(F + 1); return len3(A.pos, B.pos) + len3(A.look, B.look) / 2; };
const isCut = (F) => { const s = step(F); return s > 1.2 && s > 4 * Math.max(step(F - 1), step(F + 1)); };   // hard cut between F and F+1: one isolated jump
/** approximate on-screen motion (px at 1920 high) between two camera states */
const screenPx = (A, B) => { const dA = A.look.map((v, i) => v - A.pos[i]), dB = B.look.map((v, i) => v - B.pos[i]);
  const la = Math.hypot(...dA), lb = Math.hypot(...dB), cos = Math.min(1, Math.max(-1, dA.reduce((s, v, i) => s + v * dB[i], 0) / (la * lb)));
  const mv = B.pos.map((v, i) => v - A.pos[i]), fw = mv.reduce((s, v, i) => s + v * dA[i], 0) / la, perp = Math.hypot(...mv.map((v, i) => v - dA[i] / la * fw));
  const fovR = rx(A.fov), turn = Math.acos(cos) / fovR, slide = perp / Math.max(la, 0.5) / fovR + Math.abs(fw) / Math.max(la, 0.5) * 0.5, zoom = Math.abs(A.fov - B.fov) / A.fov / 2, roll = Math.abs(rx((A.roll || 0) - (B.roll || 0))) * 0.5;
  return (turn + slide + zoom + roll) * H; };
const tv = new THREE.Vector3(), tsph = new THREE.Sphere();
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
/** screen points (px) of the readable text on screen at output time t: [[x, y], ...] for texts at least 45 px tall */
const textPts = (t) => { stage(t, camO(t)); const out = [];
  for (const m of TEXTS) { if (!shown(m)) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    tsph.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); tv.copy(tsph.center).project(camera);
    if (tv.z > 1 || Math.abs(tv.x) > 1 || Math.abs(tv.y) > 1) { out.push(null); continue; }
    const d = camera.position.distanceTo(tsph.center), hpx = tsph.radius / (d * Math.tan(rx(camera.fov) / 2)) * H;
    out.push(hpx > 45 ? [tv.x * W / 2, tv.y * H / 2] : null); }
  return out; };
const subframes = (F) => { if (!MBO) return [F]; let sh = MBO.shutter; const h = sh / 2;
  if (isCut(F - 1) || isCut(F)) return [F];
  const px = screenPx(camO(F - h), camO(F + h)); if (px < MBO.px) return [F];
  const a = textPts(F - h), b = textPts(F + h); let tmax = 0;                    // how far readable text itself travels on screen
  a.forEach((p, i) => { if (p && b[i]) tmax = Math.max(tmax, Math.hypot(p[0] - b[i][0], p[1] - b[i][1])); });
  if (tmax > 4) sh *= 4 / tmax;
  const n = Math.min(MBO.max, Math.ceil(px * sh / MBO.shutter / MBO.px) + 1); if (n < 2) return [F];
  return Array.from({ length: n }, (_, k) => F + ((k + 0.5) / n - 0.5) * sh); };
const rtSub = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), rtAcc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const accU = { src: { value: rtSub.texture }, w: { value: 1 } };
const accScene = fs(new THREE.ShaderMaterial({ uniforms: accU, blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(src, vUv).rgb * w, 1.); }` }));
const outScene = fs(new THREE.ShaderMaterial({ uniforms: { src: { value: rtAcc.texture } }, toneMapped: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src; varying vec2 vUv; void main(){ gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); }` }));

/** one full pass (colour, normal-depth, ink, depth of field) from camera state C into target (null = screen) */
const pass = (C, L, D, target, shadows) => {
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look))); placeAtmo(); placeHeightFog(L);
  sky.position.copy(camera.position);
  renderer.shadowMap.autoUpdate = shadows; renderer.shadowMap.needsUpdate = shadows;
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  glowPass(L);
  inkU.px.value = 2.5; inkU.flash.value = C.flash || 0; inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(target); renderer.render(dofScene, fsCam);
};

window.renderFrame = (F) => {
  const f = F * TEMPO, S = shotAt(f), L = lightFor(S, f), C = camO(F), D = dofAt(f);
  applyLight(L, f);
  const ts = subframes(F); window.lastSubframes = ts.length;
  if (ts.length === 1) { stage(F, C); pass(C, L, D, null, true); return true; }
  const atmoVis = atmo.visible; if (ts.length >= 4) atmo.visible = false;   // tiny air particles would leave dotted trails in a whip
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear(); accU.w.value = 1 / ts.length;
  ts.forEach((t, k) => { const Ct = camO(t); stage(t, Ct); pass(Ct, L, D, rtSub, k === 0);
    renderer.setRenderTarget(rtAcc); renderer.autoClear = false; renderer.render(accScene, fsCam); renderer.autoClear = true; });
  renderer.setRenderTarget(null); renderer.render(outScene, fsCam); atmo.visible = atmoVis;
  return true;
};
window.TOTAL = Math.ceil(TOTAL / TEMPO); window.TEMPO = TEMPO;
window.ready = true;
// ---------- scene check: things passing through each other, heads hidden, the subject hidden (tools/scene_check.mjs drives it) ----------
// window.checkFrame(F) -> [{type, a, b, at}] for output frame F. Types:
//   clash   a prop passes through another (a moving object at F, or a small static prop anywhere on screen)
//   cut     a solid crosses an actor's head (a sail through a face)
//   hidden  more than 35% of an actor's head is covered by a solid in front of it while the head is in frame
//   subject the camera's look point (what the shot is about) is behind a solid
// Opt out: actor extra {check: false} (a deliberate peek), mesh.userData.noCheck (effects), story export CHECK_OK = ['shot id'] (a wipe past a wall).
const CK = { s: new THREE.Sphere(), rc: new THREE.Raycaster(), v: new THREE.Vector3(), d: new THREE.Vector3(), box: new THREE.Box3(), tmp: document.createElement('canvas') };
CK.tmp.width = 15; CK.tmp.height = 25; CK.g = CK.tmp.getContext('2d', { willReadFrequently: true });
const ownerOf = (m) => { let o = m; while (o.parent && o.parent !== world && o.parent !== scene && !o.parent.userData.set) o = o.parent; return o; };
const objName = (() => { const back = new Map(); return (m) => { if (!back.size) for (const [k, o] of Object.entries(OBJ)) back.set(o, k);
  for (let p = m; p; p = p.parent) if (back.has(p)) return back.get(p);
  const o = ownerOf(m); CK.box.setFromObject(o); const c = CK.box.getCenter(CK.v);
  return `${m.name || m.geometry.type.replace('Geometry', '').toLowerCase()}@${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)}`; }; })();
const cardSet = new Set();
/** solid, visible, opaque meshes: what can block or be passed through */
const solids = () => { cards.forEach((c) => { cardSet.add(c.mesh); cardSet.add(c.blob); }); const out = [];
  scene.traverseVisible((o) => { if (!o.isMesh || cardSet.has(o) || o.userData.ndSkip || o === sky || o.userData.sky || o.isInstancedMesh || o.userData.noCheck || o.material === waterMat) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); CK.s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
    if (CK.s.center.distanceTo(camera.position) - CK.s.radius > 40) return;
    const mt = Array.isArray(o.material) ? o.material[0] : o.material; if (mt.transparent && (mt.opacity ?? 1) < 0.6) return; if (mt.depthWrite === false) return;
    out.push(o); });
  return out; };
const withDoubleSide = (list, fn) => { const saved = new Map(); for (const m of list) for (const mt of [].concat(m.material)) if (!saved.has(mt)) { saved.set(mt, mt.side); mt.side = THREE.DoubleSide; }
  try { return fn(); } finally { for (const [mt, s] of saved) mt.side = s; } };
const bbOf = (m) => { const b = m.userData.ckBox || (m.userData.ckBox = new THREE.Box3()); return b.setFromObject(m); };
/** is point p inside closed mesh m by more than tol (odd crossings up and down, nearest wall farther than tol) */
const DIRS = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
const inside = (p, m, tol = 0.02) => { for (const [k, dv] of DIRS.entries()) { CK.rc.set(p, CK.d.set(...dv)); CK.rc.far = 50; const h = CK.rc.intersectObject(m, false);
  if ((k < 2 && h.length % 2 === 0) || (h.length && h[0].distance < tol) || (k < 2 && !h.length)) return false; } return true; };   // odd crossings up and down, every wall farther than tol
const vertsOf = (m, max = 40) => { const pos = m.geometry.attributes.position, n = pos.count, st = Math.max(1, Math.floor(n / max)), out = [];
  for (let i = 0; i < n; i += st) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)); return out; };
/** meshes of owner A that are inside some mesh of another owner: [{a, b, at}] */
// movers: at least 2 vertices more than 5 cm inside another owner's mesh; static props: their centre inside (parts glued on a surface are fine)
const clashOf = (meshes, S, centre = false) => { const hits = [];
  for (const m of meshes) { const oa = ownerOf(m), pts = centre ? [bbOf(m).getCenter(new THREE.Vector3())] : vertsOf(m), need = centre ? 1 : 2, tol = centre ? 0.02 : 0.05;
    for (const n of S) { if (n === m || ownerOf(n) === oa || !bbOf(n).intersectsBox(bbOf(m))) continue; let k = 0, at = null;
      if (centre) { const z = bbOf(n).getSize(CK.v); if (Math.max(z.x, z.y, z.z) < 0.6) continue; }   // two small parts of one piece of furniture: built that way
      for (const p of pts) if (bbOf(n).containsPoint(p) && inside(p, n, tol)) { k++; at = p; if (k >= need) break; }
      if (k >= need) { hits.push({ a: objName(m), b: objName(n), at: at.toArray().map((x) => +x.toFixed(2)) }); break; } } }
  return hits; };
let STATIC = null;   // small static props inside something else, found once
const staticClashes = (S) => { if (STATIC) return STATIC; const moving = new Set(); for (const o of Object.values(OBJ)) o.traverse((x) => moving.add(x));
  const small = S.filter((m) => !moving.has(m) && !ANIM_MOVED.has(ownerOf(m)) && (() => { const s = bbOf(m).getSize(CK.v); return Math.max(s.x, s.y, s.z) < 0.6; })());
  const seen = new Set(); STATIC = clashOf(small, S, true).filter((h) => !seen.has(h.a + h.b) && seen.add(h.a + h.b)); return STATIC; };
const ANIM_MOVED = new Set();
const onScreen = (p, margin = 0.95) => { CK.v.copy(p).project(camera); return CK.v.z < 1 && Math.abs(CK.v.x) < margin && Math.abs(CK.v.y) < margin; };
const clearView = (p, S, slack = 0.05) => { const d = camera.position.distanceTo(p); CK.rc.set(camera.position, CK.d.copy(p).sub(camera.position).normalize()); CK.rc.far = d - slack;
  const h = CK.rc.intersectObjects(S, false); return h.length ? h[0].object : null; };
/** head sample points of an actor card in world space: grid over the top 38% of the drawn silhouette */
const headPts = (c) => { if (c.ckKey !== c.key) { CK.g.clearRect(0, 0, 15, 25); CK.g.drawImage(c.c, 0, 0, 15, 25); const a = CK.g.getImageData(0, 0, 15, 25).data, pts = [];
    let top = 25, bot = 0; for (let y = 0; y < 25; y++) for (let x = 0; x < 15; x++) if (a[(y * 15 + x) * 4 + 3] > 128) { top = Math.min(top, y); bot = Math.max(bot, y); }
    const lim = top + (bot - top) * 0.38; for (let y = top; y <= lim; y++) for (let x = 0; x < 15; x++) if (a[(y * 15 + x) * 4 + 3] > 128) pts.push([x, y]);
    c.ckKey = c.key; c.ckPts = pts; }
  return c.ckPts.map(([x, y]) => ({ x, y, p: new THREE.Vector3(((x + 0.5) / 15 - 0.5) * CM * 0.6, CM * (1 - (y + 0.5) / 25) - CM * 0.025, 0).applyMatrix4(c.mesh.matrixWorld) })); };

window.checkFrame = (F) => {
  const f = F * TEMPO, C = camO(F); stage(F, C); camera.fov = C.fov; camera.updateProjectionMatrix();
  const S = solids(), out = [], W_ = worldAt(f);
  return withDoubleSide(S, () => {
    // 1. props through props: what moves this frame, plus small static props seen on screen
    const movers = []; for (const k of Object.keys(W_.obj || {})) { const o = OBJ[k]; if (o && shown(o)) o.traverse((x) => { if (x.isMesh && S.includes(x)) movers.push(x); }); }
    for (const h of clashOf(movers, S)) out.push({ type: 'clash', ...h });
    for (const h of staticClashes(S)) { const p = CK.v.fromArray(h.at).clone(); if (onScreen(p) && camera.position.distanceTo(p) < 9 && !clearView(p, S, 0.1)) out.push({ type: 'clash', ...h }); }
    // 2. actors: head cut by a solid, head hidden behind a solid
    const list = [...actorsAt(f, T), ...fxAt(f, T)];
    list.forEach((a, i) => { const c = cards[i]; if (!c || !c.mesh.visible || a.check === false || (a.alpha ?? 1) < 0.5) return;
      const who = a.key.split('{')[0], pts = headPts(c); if (pts.length < 4) return;
      const mid = pts[Math.floor(pts.length / 2)].p; if (!onScreen(mid, 0.92)) return;
      const hpx = (CM * (a.s || 1) * 0.3) / (camera.position.distanceTo(mid) * Math.tan(rx(camera.fov) / 2)) * H; if (hpx < 40) return;
      const grid = new Map(pts.map((q) => [q.x + ',' + q.y, q.p])); let cutBy = null, cutN = 0;
      for (const q of pts) for (const [dx, dy] of [[1, 0], [0, 1]]) { const r = grid.get((q.x + dx) + ',' + (q.y + dy)); if (!r) continue;
        const L = q.p.distanceTo(r); CK.rc.set(q.p, CK.d.copy(r).sub(q.p).normalize()); CK.rc.far = L; const h = CK.rc.intersectObjects(S, false);
        if (h.length) { cutN++; cutBy = h[0].object; } }
      if (cutN >= 2) out.push({ type: 'cut', a: who, b: objName(cutBy), at: mid.toArray().map((x) => +x.toFixed(2)) });
      let hid = 0, by = null; const step = Math.max(1, Math.floor(pts.length / 16)), n = Math.ceil(pts.length / step);
      for (let k = 0; k < pts.length; k += step) { const o = clearView(pts[k].p, S, 0.08); if (o) { hid++; by = o; } }
      if (hid / n > 0.35) out.push({ type: 'hidden', a: who, b: objName(by), at: mid.toArray().map((x) => +x.toFixed(2)), share: +(hid / n).toFixed(2) });
    });
    // 3. the subject: the camera's look point must be in sight (a wall or prop between camera and subject is wrong)
    const look = new THREE.Vector3(...C.look), d = camera.position.distanceTo(look); let blk = clearView(look, S, d * 0.3);
    if (blk && bbOf(blk).expandByScalar(0.05).containsPoint(look)) blk = null;   // looking at that very object
    if (blk && (ST.CHECK_OK || []).includes(shotAt(f).id)) blk = null;   // story.js: export const CHECK_OK = ['shot id', ...] for a deliberate wipe past a wall
    if (blk) out.push({ type: 'subject', a: shotAt(f).id, b: objName(blk), at: C.look.map((x) => +x.toFixed(2)) });
    return out;
  });
};
