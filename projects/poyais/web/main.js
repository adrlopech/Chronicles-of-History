import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import * as ST from './story.js';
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
// ---------- world: Poyais (1822). A = London land office (x 0), B = the "Poyais" beach (x 200), C = Paris office + today's auction room (x 400 / 410) ----------
const BX = 200, CX = 400;
const MP = { sand: texM(P.plaster(41, 60), 6, 6, '#f0dca0'), wallpaper: texM(P.plaster(12, 35), 4, 3, '#d8e6d0'), wallParis: texM(P.plaster(14, 25), 4, 3, '#f3d9d0'),
  white: texM(P.plaster(9, 20), 4, 3, '#f4f4f0'), gallery: texM(P.planks(44), 5, 5, '#d9c8b0') };
const drawMap = (g, W, H) => { // the fake Poyais map: green coast, river, the capital "St Joseph"
  g.fillStyle = '#e9dcb4'; g.fillRect(0, 0, W, H); g.fillStyle = '#7fc0d8'; g.fillRect(0, H * 0.62, W, H);
  g.fillStyle = '#6fae5a'; g.beginPath(); g.moveTo(0, H * 0.62); for (let x = 0; x <= W; x += W / 16) g.lineTo(x, H * (0.6 + 0.06 * Math.sin(x * 0.03))); g.lineTo(W, 0); g.lineTo(0, 0); g.fill();
  g.strokeStyle = '#3f86b8'; g.lineWidth = 8; g.beginPath(); g.moveTo(W * 0.2, 0); g.bezierCurveTo(W * 0.35, H * 0.25, W * 0.25, H * 0.45, W * 0.45, H * 0.62); g.stroke();
  g.fillStyle = '#c8a02a'; for (const [x, y] of [[0.62, 0.22], [0.7, 0.35], [0.55, 0.4]]) { g.beginPath(); g.arc(W * x, H * y, 10, 0, 7); g.fill(); }
  g.fillStyle = '#b5243a'; g.beginPath(); g.arc(W * 0.42, H * 0.5, 16, 0, 7); g.fill(); g.fillStyle = '#2b211c'; g.font = `bold ${H * 0.07}px Georgia`; g.textAlign = 'center';
  g.fillText('ST. JOSEPH', W * 0.42, H * 0.44); g.font = `bold ${H * 0.12}px Georgia`; g.fillText('POYAIS', W * 0.5, H * 0.16); g.strokeStyle = '#5a3a24'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); };
const drawNote = (g, W, H) => { g.fillStyle = '#f4ecd2'; g.fillRect(0, 0, W, H); g.strokeStyle = '#3f6f4a'; g.lineWidth = H * 0.06; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
  g.fillStyle = '#3f6f4a'; g.textAlign = 'center'; g.font = `bold ${H * 0.2}px Georgia`; g.fillText('BANK OF POYAIS', W / 2, H * 0.36); g.font = `bold ${H * 0.34}px Georgia`; g.fillText('ONE DOLLAR', W / 2, H * 0.76);
  g.beginPath(); g.arc(W * 0.14, H * 0.5, H * 0.16, 0, 7); g.stroke(); };
const drawPortrait = (g, W, H) => { g.fillStyle = '#5a4a6a'; g.fillRect(0, 0, W, H); g.fillStyle = '#2b2338'; g.beginPath(); g.ellipse(W / 2, H * 0.42, W * 0.22, H * 0.2, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(W / 2, H * 0.95, W * 0.4, H * 0.32, 0, 0, 7); g.fill(); g.fillStyle = '#f2c14e'; g.font = `bold ${H * 0.3}px Georgia`; g.textAlign = 'center'; g.fillText('?', W / 2, H * 0.52); };
const drawBattle = (g, W, H) => { g.fillStyle = '#9fc8e8'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8b07a'; g.fillRect(0, H * 0.7, W, H); g.fillStyle = '#f4efe6';
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(W * (0.2 + i * 0.13), H * (0.5 - (i % 2) * 0.1), H * 0.12, 0, 7); g.fill(); } g.fillStyle = '#b5243a'; g.fillRect(W * 0.3, H * 0.55, W * 0.08, H * 0.2); g.fillStyle = '#26304d'; g.fillRect(W * 0.62, H * 0.55, W * 0.08, H * 0.2); };
const banknote = (G, x, y, z, ry = 0, w = 0.36) => { const [c, g] = mkCanvas(512, 256); drawNote(g, 512, 256); const m = add(new THREE.PlaneGeometry(w, w / 2), toon({ map: ctex(c), side: THREE.DoubleSide }), x, y, z, G, { cast: false }); m.rotation.y = ry; return m; };

// ================= A: London land office =================
const A = grp(0, 0);
mkRoom(A, { w: 14, d: 10, h: 4.4, floor: M.parquet, wall: MP.wallpaper, skirt: M.woodDark });
add(box(14, 0.5, 0.12), M.woodDark, 0, 1.05, -4.88, A, { cast: false }); add(box(14, 0.16, 0.16), M.cream, 0, 4.2, -4.86, A, { cast: false });
mkFrame(A, -2.4, 2.45, -4.84, 0, 3.4, 2.3, drawMap, '#c8a02a');
mkFrame(A, -6.84, 2.4, -2.2, Math.PI / 2, 1.3, 1.6, drawPortrait, '#c8a02a');
mkFrame(A, 6.84, 2.4, -2.6, -Math.PI / 2, 1.9, 1.2, drawBattle, '#8a5a32');
mkWindow(A, 3.6, 2.5, -4.9, 0, 1.6, 2.0, true); mkCurtains(A, 3.6, 3.65, -4.82, 2.3, 3.1, '#3f6f4a');
sign([['POYAIS LAND OFFICE', 1], ['LONDON', 0.55]], 3.4, 0.8, A, -2.4, 4.0 - 0.15, -4.8, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
const title = obj('title', sign([['CAZIQUE OF POYAIS', 1]], 2.6, 0.5, A, 1.0, 3.55, -4.78, 0, { bg: '#b5243a', fg: '#fff4d8', border: '#f2c14e' })); title.scale.setScalar(0.001);
const bondSign = obj('bondSign', sign([['POYAIS BONDS', 1], ['£200,000', 1.2]], 1.5, 0.9, A, -4.8, 2.2, -3.0, 0.5, { bg: '#f3ead6', fg: '#3f6f4a', border: '#3f6f4a' })); bondSign.scale.setScalar(0.001);
// desk with globe, papers, the guidebook, banknotes
mkTable(A, 0, -2.7, 2.4, 1.1, 0.8, M.woodDark, M.green);
mkPapers(A, -0.4, 0.84, -2.6, 6); mkCandle(A, 0.95, 0.84, -2.9); mkCandle(A, -1.0, 0.84, -2.95);
const globe = add(sph(0.2, 18, 14), texM(P.plaster(5, 90), 1, 1, '#7fc0d8'), -0.75, 1.07, -2.75, A); add(cyl(0.03, 0.08, 0.06, 8), M.brass, -0.75, 0.85, -2.75, A);
anim((W, f) => { globe.rotation.y = f * 0.03; });
const book = new THREE.Group(); book.position.set(0.35, 0.845, -2.45); A.add(book); obj('book', book);
for (const s of [-1, 1]) { const [c, g] = mkCanvas(256, 340); g.fillStyle = '#f7efd8'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#5a3a24'; g.font = 'bold 26px Georgia'; g.textAlign = 'center';
  if (s < 0) { g.fillText('SKETCH OF', 128, 60); g.fillText('POYAIS', 128, 100); g.font = '18px Georgia'; for (let i = 0; i < 8; i++) g.fillRect(30, 140 + i * 22, 196 - (i % 3) * 30, 4); }
  else { drawMap(g, 256, 340); } const pg = add(new THREE.PlaneGeometry(0.26, 0.34), toon({ map: ctex(c) }), s * 0.135, 0.006, 0, book, { cast: false }); pg.rotation.x = -Math.PI / 2; pg.rotation.y = s * 0.08; }
add(box(0.56, 0.02, 0.36), C('#3f6f4a'), 0, -0.004, 0, book);
const notesOnDesk = []; for (let i = 0; i < 4; i++) notesOnDesk.push(banknote(A, 0.6 + i * 0.05, 0.85 + i * 0.004, -2.95, 0.2 * i).rotateX(-Math.PI / 2));
// flag on a pole (raised by the story)
add(cyl(0.035, 0.04, 3.4, 8), M.brass, 5.4, 1.7, -4.2, A); add(sph(0.06), M.brass, 5.4, 3.43, -4.2, A);
const flagG = new THREE.Group(); flagG.position.set(5.4, 1.0, -4.2); A.add(flagG); obj('flag', flagG);
const flagGeo = new THREE.PlaneGeometry(1.1, 0.7, 10, 4); const [fc, fg] = mkCanvas(256, 160);
fg.fillStyle = '#3f8f4f'; fg.fillRect(0, 0, 256, 160); fg.fillStyle = '#f7f4ee'; fg.fillRect(0, 62, 256, 36); fg.fillRect(110, 0, 36, 160); fg.fillStyle = '#f2c14e'; fg.beginPath(); fg.arc(128, 80, 26, 0, 7); fg.fill();
const flag = add(flagGeo, toon({ map: ctex(fc), side: THREE.DoubleSide }), 0.58, 0, 0, flagG, { cast: false });
anim((W, f) => { const p = flagGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.55; p.setZ(i, 0.06 * x * Math.sin(f * 0.25 - x * 5)); } p.needsUpdate = true; });
// printing press: a frame and a platen that stamps (story drives 'platen')
const PRESS = [5.2, -2.2]; add(box(0.9, 0.9, 0.7), M.woodDark, PRESS[0], 0.45, PRESS[1], A); for (const s of [-1, 1]) add(box(0.1, 1.9, 0.1), M.iron, PRESS[0] + s * 0.42, 1.35, PRESS[1], A);
add(box(0.95, 0.12, 0.2), M.iron, PRESS[0], 2.3, PRESS[1], A); add(cyl(0.03, 0.03, 0.9, 6), M.brass, PRESS[0], 2.0, PRESS[1], A);
const platen = obj('platen', add(box(0.7, 0.1, 0.55), M.ironLight, PRESS[0], 1.35, PRESS[1], A));
add(box(0.6, 0.02, 0.45), M.cream, PRESS[0], 0.91, PRESS[1], A, { cast: false });
const flyNotes = []; for (let i = 0; i < 8; i++) flyNotes.push(obj('note' + i, banknote(A, PRESS[0], -10, PRESS[1], 0, 0.3)));
// money: crates and stacks that grow (story drives 'cash')
const cash = new THREE.Group(); cash.position.set(-4.6, 0, -3.2); A.add(cash); obj('cash', cash);
for (let i = 0; i < 9; i++) { const x = (i % 3) * 0.42 - 0.42, z = Math.floor(i / 3) * 0.32 - 0.3; for (let k = 0; k < 2 + (i % 3); k++) add(box(0.36, 0.1, 0.18), C(k % 2 ? '#8fbf6a' : '#6fae5a'), x, 0.05 + k * 0.1, z, cash); }
mkCrate(A, -5.8, -4.1, 0.7); mkCrate(A, -5.7, -3.3, 0.55, 0, 0.3); mkBarrel(A, -6.2, -1.4);
mkRopePosts(A, [[2.4, -2.2], [3.5, -1.5], [4.6, -0.8], [5.7, -0.1]]); mkRopePosts(A, [[2.2, -0.6], [3.3, 0.1], [4.4, 0.8], [5.4, 1.5]]);
mkRug(A, 0, -1.6, 5, 3.2, '#7a2f3a', '#f2c14e'); mkChair(A, 0, -3.6, 0, M.woodDark, M.velvet);
mkDoor(A, -6.86, 1.8, Math.PI / 2, '#6a3f24', 1.2, 2.5); mkHangLamp(A, 0, 4.4, -1.5, 1.0); mkHangLamp(A, -4, 4.4, -1.5, 1.0); mkHangLamp(A, 4, 4.4, -1.5, 1.0);
mkShelf(A, -5.4, 1.4, -4.78, 2.2, 0, 2, 3); mkPlant(A, 6.2, -4.2, 1.3); mkPlant(A, -6.2, 4.0, 1.1);

// ================= B: the beach where "St Joseph" should be =================
const B = grp(BX, 0);
add(tbox(70, 0.2, 28, 3), MP.sand, 0, -0.1, -6, B, { cast: false }); waterPlane(140, 70, BX, -0.02, 37, world);   // beach ends at z = 8: the ships sail on water, not sand
add(tbox(70, 0.2, 6, 3), MP.sand, 0, -0.06, 4.2, B, { cast: false }).rotation.x = 0.03;
for (let i = 0; i < 26; i++) { const r = P.rng(i + 5); mkPalmTree(B, -26 + i * 2.1 + r() * 1.4, -6.5 - r() * 7, 0.9 + r() * 0.5, (r() - 0.5) * 0.5); }
for (let i = 0; i < 18; i++) { const r = P.rng(i + 50); mkBush(B, -22 + i * 2.6 + r(), -5.6 - r() * 2, 0.9 + r() * 0.7, r() > 0.5 ? '#3f8f4f' : '#5aa04a'); }
for (let i = 0; i < 10; i++) { const r = P.rng(i + 80); mkTree(B, -24 + i * 5 + r() * 2, -11 - r() * 3, 1.3 + r() * 0.5, '#2f7f3f'); }
mkRock(B, 6, 1.2, 1.4); mkRock(B, -7, 0.6, 1.0); mkRock(B, 9, -1.5, 0.8);
sign([['ST. JOSEPH  →', 1]], 1.3, 0.34, B, 1.6, 1.55, -3.2, -0.3, { bg: '#c08a52', fg: '#2b211c', border: '#5a3a24' }); add(cyl(0.05, 0.05, 1.6, 6), M.wood, 1.6, 0.8, -3.23, B);
sign([['WELCOME TO', 0.6], ['POYAIS', 1]], 1.4, 0.6, B, -3.4, 1.7, -2.6, 0.25, { bg: '#f3ead6', fg: '#3f6f4a', border: '#3f6f4a' }); add(cyl(0.05, 0.05, 1.6, 6), M.wood, -3.4, 0.8, -2.63, B);
for (const [x, z, s] of [[-1.2, 0.2, 0.6], [-0.6, 0.6, 0.5], [0.3, 0.0, 0.65], [2.6, 0.8, 0.55]]) mkCrate(B, x, z, s, 0, x);
mkBarrel(B, 3.3, 0.3); mkBarrel(B, -2.0, 1.0, 0.9);
const camp = [mkHut(B, -6, -3.6, 0.9, 0.3), mkHut(B, 6.5, -3.8, 0.85, -0.3)];
for (const [x, z] of [[-4.6, -1.4], [5.0, -1.6], [0.8, -1.2]]) { add(cyl(0.02, 0.02, 1.4, 4), M.wood, x, 0.7, z, B); mkCandle(B, x, 1.4, z); }
const ship1 = obj('ship1', mkShip(world, BX + 2, 16, 1, Math.PI * 0.05, '#5a3a24', '#f3ead6', 2));
sign([['HONDURAS PACKET', 1]], 1.6, 0.3, ship1, -3.05, 0.25, 0, -Math.PI / 2, { bg: '#1f1a1c', fg: '#f2c14e', border: '#f2c14e' });
const ship2 = obj('ship2', mkShip(world, BX + 30, 22, 1, Math.PI, '#3f3a4a', '#e9dcc0', 2));
anim((W, f) => { for (const s of [ship1, ship2]) { s.rotation.z = 0.03 * Math.sin(f * 0.05 + s.position.x); s.position.y = 0.05 * Math.sin(f * 0.07 + s.position.x) - 0.05; } });
// rain (story turns it on with W.rain = 0..1) and a mosquito swarm (W.bugs = [x,y,z] centre)
const rainG = new THREE.Group(); world.add(rainG); const rainMat = new THREE.MeshBasicMaterial({ color: '#cfe4f2', transparent: true, opacity: 0.7 }); rainMat.userData = {};
const drops = Array.from({ length: 220 }, (_, i) => { const r = P.rng(i + 300); const m = add(box(0.012, 0.32, 0.012), rainMat, BX - 14 + r() * 28, r() * 8, -6 + r() * 14, rainG, { cast: false }); m.userData.y0 = r() * 8; return m; });
const bugMat = mat('#2b2f3d'); const bugs = Array.from({ length: 30 }, () => add(sph(0.025, 6, 4), bugMat, 0, -50, 0, world, { cast: false }));
anim((W, f) => { rainG.visible = (W.rain || 0) > 0; rainMat.opacity = 0.7 * (W.rain || 0); drops.forEach((d, i) => { d.position.y = ((d.userData.y0 - f * 0.45) % 8 + 8) % 8; });
  bugs.forEach((b, i) => { if (!W.bugs) { b.visible = false; return; } b.visible = true; const t = f * 0.21 + i * 1.7; b.position.set(W.bugs[0] + 0.5 * Math.sin(t) * Math.cos(i), W.bugs[1] + 0.3 * Math.sin(t * 1.7 + i), W.bugs[2] + 0.5 * Math.cos(t * 1.3 + i)); }); });

// ================= C: Paris office (x 400) and, through the doorway, today's auction room (x 410) =================
const Cg = grp(CX, 0);
mkRoom(Cg, { w: 10, d: 8, h: 4, floor: M.parquet, wall: MP.wallParis, noR: true });
mkDoorWall(Cg, 5, 8, 4, 0.6, 1.8, MP.wallParis);
mkFrame(Cg, -1.6, 2.4, -3.84, 0, 3.0, 2.0, drawMap, '#c8a02a');
sign([['TERRES DE POYAIS', 1], ['PARIS', 0.55]], 3.0, 0.75, Cg, -1.6, 3.75, -3.8, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
mkTable(Cg, -1.4, -2.2, 2.2, 1.0, 0.8, M.wood, C('#26304d')); mkPapers(Cg, -1.6, 0.84, -2.1, 7, 9); mkCandle(Cg, -0.6, 0.84, -2.4);
mkWindow(Cg, 2.6, 2.5, -3.9, 0, 1.4, 2.0, true); mkCurtains(Cg, 2.6, 3.6, -3.82, 2.0, 3.0, '#b5243a'); mkHangLamp(Cg, -1.4, 4, -1.8, 0.9);
mkRopePosts(Cg, [[0.4, -1.2], [1.5, -0.2], [2.6, 0.8]]); mkRug(Cg, -1.2, -1.2, 4.4, 2.8, '#26304d', '#f2c14e'); mkPlant(Cg, -4.3, -3.4, 1.2);
const D = grp(CX + 10, 0);
mkRoom(D, { w: 10, d: 8, h: 4, floor: MP.gallery, wall: MP.white, noL: true });
sign([['AUCTION TODAY', 1], ['LOT 1822', 0.6]], 2.4, 0.8, D, 0.4, 3.3, -3.86, 0, { bg: '#f4f4f0', fg: '#26304d', border: '#b5243a' });
// glass display case with a real-looking Poyais dollar
add(box(1.2, 1.0, 0.8), M.white, 0.6, 0.5, -1.4, D); const caseGlass = add(box(1.16, 0.5, 0.76), M.glass, 0.6, 1.25, -1.4, D, { cast: false });
banknote(D, 0.6, 1.02, -1.4, 0, 0.5).rotation.x = -Math.PI / 2 + 0.25;
for (const x of [-2.6, -1.8, -1.0]) mkChair(D, x, 1.6, Math.PI, M.black, M.velvet);
mkFrame(D, -3.4, 2.2, -3.86, 0, 1.2, 0.8, drawNote, '#26304d'); mkFrame(D, 3.4, 2.2, -3.86, 0, 1.4, 1.0, drawBattle, '#26304d');
mkHangLamp(D, 0.6, 4, -1.4, 0.6); mkPlant(D, 4.2, -3.3, 1.3);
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
const TEMPO = 0.84375;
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
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear(); accU.w.value = 1 / ts.length;
  ts.forEach((t, k) => { const Ct = camO(t); stage(t, Ct); pass(Ct, L, D, rtSub, k === 0);
    renderer.setRenderTarget(rtAcc); renderer.autoClear = false; renderer.render(accScene, fsCam); renderer.autoClear = true; });
  renderer.setRenderTarget(null); renderer.render(outScene, fsCam);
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
