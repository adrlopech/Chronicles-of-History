import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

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

// ---------- materials (Tesla 1898) ----------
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
// ---------- world: three sets, all our own (1898 exhibition hall, Tesla's New York lab, a modern living room) ----------
const LAB_X = 60, HOME_X = 120;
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
const sign = (lines, w, h, parent, x, y, z, ry = 0, o = {}) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const face = toon({ map: ctex(signCanvas(lines, { ...o, w: 1024, h: Math.round(1024 * h / w) })) }), edge = o.edgeMat || M.woodDark;
  add(box(w, h, 0.06), [edge, edge, edge, edge, face, edge], 0, 0, 0, g);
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
// ---------- world: this video's sets (engine helpers are in engine/parts/30_lib.js) ----------
const DECK = 0; // floor height used by the card shadow blobs
// ================= SET 1: Electrical Exhibition hall, New York 1898 =================
const HALL = new THREE.Group(); world.add(HALL);
{ const fl = add(new THREE.PlaneGeometry(44, 34), M.parquet, 0, 0, 1.5, HALL, { cast: false }); fl.rotation.x = -Math.PI / 2; }
add(tbox(44, 12, 0.4, 3), M.plaster, 0, 6, -14.2, HALL, { cast: false });
add(tbox(44, 12, 0.4, 3), M.plaster, 0, 6, 17.2, HALL, { cast: false });
for (const s of [-1, 1]) add(tbox(0.4, 12, 32, 3), M.plaster, s * 22, 6, 1.5, HALL, { cast: false });
// wainscot + cornice
add(box(44, 1.3, 0.12), M.woodDark, 0, 0.65, -13.95, HALL, { cast: false }); for (const s of [-1, 1]) add(box(0.12, 1.3, 32), M.woodDark, s * 21.75, 0.65, 1.5, HALL, { cast: false });
add(box(44, 0.3, 0.4), M.cream, 0, 9.3, -13.9, HALL, { cast: false });
// tall windows on the back wall
for (const x of [-16, -8, 8, 16]) windowPane(3, 5, HALL, x, 5.2, -13.95, 0, true);
// iron columns with brass capitals
for (const x of [-12, 12]) for (const z of [-10, -4, 2, 8]) { add(cyl(0.22, 0.26, 9.4, 14), M.iron, x, 4.7, z, HALL); add(box(0.7, 0.3, 0.7), M.brass, x, 9.4, z, HALL); add(box(0.8, 0.35, 0.8), M.ironLight, x, 0.17, z, HALL); }
// roof trusses + skylight (no shadows from the roof)
for (let z = -12; z <= 14; z += 4) {
  add(tbox(44, 0.3, 0.3, 2), M.iron, 0, 9.7, z, HALL, { cast: false });
  for (const s of [-1, 1]) { const r = add(tbox(23, 0.25, 0.25, 2), M.iron, s * 11, 11.2, z, HALL, { cast: false }); r.rotation.z = -s * Math.atan2(3, 22); }
  for (let i = -4; i <= 4; i++) if (i) { const v = add(box(0.12, 3 - Math.abs(i) * 0.6, 0.12), M.ironLight, i * 4.5, 9.7 + (3 - Math.abs(i) * 0.6) / 2, z, HALL, { cast: false }); }
}
for (const s of [-1, 1]) { const rf = add(new THREE.PlaneGeometry(23, 32), M.cream, s * 11, 11.25, 1.5, HALL, { cast: false }); rf.rotation.set(-Math.PI / 2, s * Math.atan2(3, 22), 0); rf.material = M.cream; rf.material.side = THREE.DoubleSide; }
{ const sk = add(new THREE.PlaneGeometry(5, 30), new THREE.MeshBasicMaterial({ color: '#dff3ff', side: THREE.DoubleSide }), 0, 12.6, 1.5, HALL, { cast: false }); sk.rotation.x = Math.PI / 2; }
// main banner
sign([['ELECTRICAL EXHIBITION', 1], ['NEW YORK  ·  1898', 0.6]], 13, 2.6, HALL, 0, 7.6, -13.9, 0, { bg: '#7a1f2b', border: '#e5c158' });
// bunting along the back wall and across the hall
const BUNT = [M.red, M.white, M.blue, M.yellow];
const bunting = (a, b, sag, n) => { const pts = sagPts(a, b, sag, 12), cur = new THREE.CatmullRomCurve3(pts); tube(pts, 0.01, M.black, HALL, 30);
  const tri = new THREE.Shape(); tri.moveTo(-0.17, 0); tri.lineTo(0.17, 0); tri.lineTo(0, -0.38); tri.closePath(); const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.01, bevelEnabled: false });
  for (let i = 1; i < n; i++) { const p = cur.getPoint(i / n), f = add(tg, BUNT[i % 4], p.x, p.y, p.z, HALL, { cast: false }); f.lookAt(p.x + (b.z - a.z), p.y, p.z - (b.x - a.x)); } };
bunting(V3(-21, 9, -13.7), V3(21, 9, -13.7), 0.9, 40);
for (const z of [-4, 2, 8]) { bulbString(V3(-12, 8.4, z), V3(12, 8.4, z), 1.4, 22, HALL); bunting(V3(-12, 9.0, z + 0.6), V3(12, 9.0, z + 0.6), 1.0, 30); }
for (const s of [-1, 1]) bulbString(V3(s * 12, 8.4, -10), V3(s * 12, 8.4, 8), 0.8, 16, HALL);
// the pool (tank) with tiled rim, water, brass posts and velvet ropes
const POOL = { x: 0, z: 0, w: 10, d: 6, y: 0.55 };
for (const [w, d, x, z] of [[11, 0.5, 0, -3.25], [11, 0.5, 0, 3.25], [0.5, 6, -5.25, 0], [0.5, 6, 5.25, 0]]) { add(tbox(w, 0.7, d, 1), M.tile, x, 0.35, z, HALL); add(box(w + 0.1, 0.08, d + 0.1), M.tileTop, x, 0.74, z, HALL); }
add(box(10, 0.1, 6), M.tile, 0, 0.05, 0, HALL, { cast: false });
waterPlane(10, 6, 0, POOL.y, 0, HALL);
const posts = []; for (let x = -6.6; x <= 6.61; x += 2.2) posts.push(V3(x, 0, -4.4)); for (const s of [-1, 1]) for (let z = -2.2; z <= 2.21; z += 2.2) posts.push(V3(s * 6.6, 0, z));
for (const p of posts) { add(cyl(0.05, 0.05, 1.0, 10), M.brass, p.x, 0.5, p.z, HALL); add(sph(0.08, 10, 8), M.brass, p.x, 1.05, p.z, HALL); add(cyl(0.16, 0.18, 0.06, 12), M.brass, p.x, 0.03, p.z, HALL); }
const ropeRuns = [[0, 6], [7, 9], [10, 12]];
for (let i = 0; i < 6; i++) tube(sagPts(V3(posts[i].x, 0.98, posts[i].z), V3(posts[i + 1].x, 0.98, posts[i + 1].z), 0.22), 0.035, M.velvet, HALL);
for (const s of [0, 3]) for (let i = 7 + s; i < 9 + s; i++) tube(sagPts(V3(posts[i].x, 0.98, posts[i].z), V3(posts[i + 1].x, 0.98, posts[i + 1].z), 0.22), 0.035, M.velvet, HALL);
tube(sagPts(V3(posts[0].x, 0.98, posts[0].z), V3(posts[7].x, 0.98, posts[7].z), 0.2), 0.035, M.velvet, HALL);
tube(sagPts(V3(posts[6].x, 0.98, posts[6].z), V3(posts[10].x, 0.98, posts[10].z), 0.2), 0.035, M.velvet, HALL);
// signs at the pool
{ const g = sign([['TESLA\'S', 0.8], ['TELEAUTOMATON', 1], ['ASK IT ANYTHING!', 0.6]], 2.0, 1.25, HALL, -6.2, 2.05, -3.2, 0.45, { bg: '#1f3a5a' });
  add(cyl(0.04, 0.04, 1.5, 8), M.woodDark, -6.2, 0.75, -3.25, HALL); }
sign([['NO ROPES', 1], ['NO WIRES', 1]], 1.0, 0.56, HALL, 1.6, 0.38, 3.52, 0, { bg: '#f3ead6', fg: '#2e211d', border: '#7a1f2b' });
// palms + exhibit booths around the hall
for (const [x, z] of [[-7.8, -5.6], [7.8, -5.6], [-7.8, 4.6], [7.8, 4.6], [-17, 6], [17, 6]]) palm(x, z, HALL, 1.1);
const dynamo = new THREE.Group(); dynamo.position.set(-15.5, 0, -7.5); HALL.add(dynamo);
add(tbox(3, 0.6, 1.6, 1), M.iron, 0, 0.3, 0, dynamo); { const c = add(cyl(0.75, 0.75, 1.8, 24), M.copper, -0.3, 1.35, 0, dynamo); c.rotation.z = Math.PI / 2; }
for (const x of [-1.15, 0.55]) { const r = add(new THREE.TorusGeometry(0.78, 0.06, 8, 32), M.brass, x, 1.35, 0, dynamo); r.rotation.y = Math.PI / 2; }
const flywheel = new THREE.Group(); flywheel.position.set(1.15, 1.35, 0); dynamo.add(flywheel);
{ const w = add(new THREE.TorusGeometry(0.95, 0.1, 8, 36), M.black, 0, 0, 0, flywheel); w.rotation.y = Math.PI / 2; for (let i = 0; i < 6; i++) { const sp = add(box(0.06, 1.85, 0.08), M.red, 0, 0, 0, flywheel); sp.rotation.x = i * Math.PI / 6; } }
sign([['DYNAMO', 1], ['500 HORSEPOWER OF HUM', 0.55]], 2.6, 0.9, HALL, -15.5, 3.1, -7.9, 0.3, { bg: '#2b2f3d' });
const lampTower = new THREE.Group(); lampTower.position.set(15.5, 0, -7.5); HALL.add(lampTower);
for (let i = 0; i < 5; i++) { const w = 2.6 - i * 0.48; add(tbox(w, 0.5, w, 1), i % 2 ? M.cream : M.velvet, 0, 0.25 + i * 0.5, 0, lampTower); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add(sph(0.08, 8, 6), bulbMats[(k + i) % 3], Math.cos(a) * w * 0.5, 0.55 + i * 0.5, Math.sin(a) * w * 0.5, lampTower, { cast: false }); } }
add(sph(0.35, 16, 12), bulbMats[0], 0, 3.05, 0, lampTower, { cast: false });
for (const [x, z, col] of [[-16, 1, M.teal], [16, 1, M.purple], [-16, 11, M.blue], [16, 11, M.red]]) { // little exhibitor counters with gadgets
  add(tbox(3.2, 1.0, 1.0, 1), M.woodLight, x, 0.5, z, HALL); add(box(3.3, 0.5, 1.02), col, x, 0.25, z, HALL);
  for (let i = 0; i < 3; i++) { add(cyl(0.1, 0.14, 0.5, 10), M.glass, x - 1 + i, 1.25, z, HALL); add(sph(0.09, 10, 8), bulbMats[i], x - 1 + i, 1.55, z, HALL, { cast: false }); }
}

// ---------- the boat (Tesla's 4-foot steel radio boat) ----------
const boat = new THREE.Group(); scene.add(boat);
{ const sh = new THREE.Shape(); sh.moveTo(-0.61, -0.2); sh.lineTo(0.32, -0.2); sh.quadraticCurveTo(0.58, -0.12, 0.62, 0); sh.quadraticCurveTo(0.58, 0.12, 0.32, 0.2); sh.lineTo(-0.61, 0.2); sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); hull.rotateX(-Math.PI / 2);
  add(hull, M.steel, 0, 0, 0, boat);
  const deck = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }); deck.rotateX(-Math.PI / 2); const dk = add(deck, M.steelDark, 0, 0.21, 0, boat); dk.scale.set(0.92, 1, 0.85);
  add(box(1.0, 0.03, 0.42), M.brass, -0.12, 0.12, 0, boat);
  add(box(0.32, 0.12, 0.24), M.steelDark, -0.3, 0.29, 0, boat); add(box(0.34, 0.03, 0.26), M.brass, -0.3, 0.36, 0, boat);
  add(cyl(0.012, 0.012, 0.42, 6), M.black, -0.05, 0.43, 0, boat);
  add(cyl(0.006, 0.006, 0.6, 6), M.brass, 0.25, 0.5, 0, boat); add(sph(0.025, 8, 6), M.brass, 0.25, 0.81, 0, boat);
  add(box(0.06, 0.16, 0.02), M.steelDark, -0.62, 0.02, 0, boat);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) add(sph(0.012, 6, 4), M.ironLight, -0.5 + i * 0.13, 0.15, s * 0.205, boat, { cast: false });
}
const lampA = add(sph(0.045, 12, 8), M.lampRed, -0.05, 0.66, 0.06, boat), lampB = add(sph(0.045, 12, 8), M.lampGreen, -0.05, 0.66, -0.06, boat);
const lampOff = toon({ color: '#5a5a5a' });
const ripples = []; for (let i = 0; i < 10; i++) { const r = add(new THREE.TorusGeometry(1, 0.035, 6, 32), toon({ color: '#ffffff', transparent: true, opacity: 0.8 }), 0, 0, 0, scene, { cast: false }); r.rotation.x = Math.PI / 2; r.visible = false; ripples.push(r); }
const foam = []; for (let i = 0; i < 8; i++) { const f = add(sph(0.05, 8, 6), M.white, 0, 0, 0, scene, { cast: false }); f.visible = false; foam.push(f); }
const waves = []; for (let i = 0; i < 9; i++) { const w = add(new THREE.TorusGeometry(1, 0.05, 6, 40), M.wave, 0, 0, 0, scene, { cast: false }); w.visible = false; waves.push(w); }
// 3D yardstick labelled "4 FT" (the size gag)
const ruler = new THREE.Group(); scene.add(ruler); ruler.visible = false;
{ const [c, g] = mkCanvas(1024, 96); g.fillStyle = '#f2c14e'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#2e211d';
  for (let i = 0; i <= 48; i++) g.fillRect(i * 1024 / 48 - 2, 0, 4, i % 12 === 0 ? 60 : i % 3 === 0 ? 36 : 20);
  g.font = 'bold 64px Georgia'; g.textAlign = 'center'; g.fillText('4 FT', 512, 84);
  const fm = toon({ map: ctex(c) }); add(box(1.22, 0.1, 0.02), [M.woodLight, M.woodLight, M.woodLight, M.woodLight, fm, M.woodLight], 0, 0, 0, ruler); }

// ================= SET 2: Tesla's lab, New York =================
const LAB = new THREE.Group(); LAB.position.set(LAB_X, 0, 0); world.add(LAB);
{ const fl = add(new THREE.PlaneGeometry(14, 10), M.labFloor, 0, 0, 0, LAB, { cast: false }); fl.rotation.x = -Math.PI / 2; }
add(tbox(14, 5.5, 0.3, 2), M.brick, 0, 2.75, -5.15, LAB, { cast: false }); add(tbox(14, 5.5, 0.3, 2), M.brick, 0, 2.75, 5.15, LAB, { cast: false });
for (const s of [-1, 1]) add(tbox(0.3, 5.5, 10, 2), M.brick, s * 7.15, 2.75, 0, LAB, { cast: false });
{ const c = add(new THREE.PlaneGeometry(14, 10), toon({ color: '#6a4a32', side: THREE.DoubleSide }), 0, 5.5, 0, LAB, { cast: false }); c.rotation.x = Math.PI / 2; }
for (let x = -6; x <= 6; x += 2) add(box(0.25, 0.3, 10), M.woodDark, x, 5.35, 0, LAB, { cast: false });
add(box(14, 0.3, 0.1), M.woodDark, 0, 0.15, -4.98, LAB, { cast: false });
windowPane(2.4, 2.2, LAB, 2.6, 2.9, -4.98, 0, true);
// pipes along the wall
tube([V3(-7, 4.6, -4.9), V3(0, 4.6, -4.9), V3(7, 4.6, -4.9)], 0.06, M.copper, LAB, 8); tube([V3(6.9, 4.6, -4.9), V3(6.9, 0.2, -4.9)], 0.06, M.copper, LAB, 4);
// workbench
add(box(5, 0.09, 1.1), M.woodLight, -3, 0.95, -4.3, LAB); for (const x of [-5.4, -0.6]) for (const z of [-4.75, -3.85]) add(box(0.1, 0.92, 0.1), M.woodDark, x, 0.46, z, LAB);
add(box(4.8, 0.06, 1.0), M.woodDark, -3, 0.3, -4.3, LAB);
// the transmitter on the bench (3D)
const box3 = new THREE.Group(); box3.position.set(-2.4, 1.0, -4.15); LAB.add(box3);
add(box(0.46, 0.26, 0.32), M.wood, 0, 0.13, 0, box3); add(box(0.5, 0.04, 0.36), M.woodLight, 0, 0.27, 0, box3);
const levers = []; for (const x of [-0.1, 0.08]) { const lv = new THREE.Group(); lv.position.set(x, 0.29, 0.02); box3.add(lv); add(cyl(0.012, 0.012, 0.2, 6), M.brass, 0, 0.1, 0, lv); add(sph(0.03, 8, 6), M.red, 0, 0.21, 0, lv); levers.push(lv); }
add(cyl(0.006, 0.006, 0.55, 6), M.brass, 0.19, 0.55, -0.1, box3); add(sph(0.022, 8, 6), M.brass, 0.19, 0.83, -0.1, box3);
add(box(0.2, 0.12, 0.01), M.cream, -0.08, 0.13, 0.165, box3);
// bench clutter: jars, coil spool, notebooks, lamp, tools
for (let i = 0; i < 4; i++) { add(cyl(0.08, 0.08, 0.26 + (i % 2) * 0.1, 12), [M.glass, M.glassG][i % 2], -5 + i * 0.28, 1.12 + (i % 2) * 0.05, -4.45, LAB); }
{ const sp = add(new THREE.TorusGeometry(0.12, 0.06, 8, 20), M.copper, -3.6, 1.06, -4.0, LAB); sp.rotation.x = Math.PI / 2; }
for (let i = 0; i < 3; i++) add(box(0.32, 0.04, 0.24), [M.red, M.blue, M.cream][i], -1.2, 1.02 + i * 0.045, -4.05, LAB);
add(box(0.36, 0.04, 0.08), M.ironLight, -4.2, 1.02, -3.95, LAB);
{ add(cyl(0.12, 0.14, 0.04, 12), M.black, -0.9, 1.01, -4.55, LAB); const arm = add(cyl(0.015, 0.015, 0.6, 6), M.black, -0.9, 1.3, -4.5, LAB); arm.rotation.x = 0.4;
  const sh = add(new THREE.ConeGeometry(0.14, 0.16, 14, 1, true), M.green, -0.9, 1.58, -4.33, LAB); sh.rotation.x = 0.9; add(sph(0.05, 8, 6), M.bulb, -0.9, 1.53, -4.3, LAB, { cast: false }); }
// shelf with bottles and books above the bench
add(box(4.6, 0.06, 0.4), M.woodDark, -3, 2.2, -4.8, LAB);
{ const r = P.rng(8); for (let i = 0; i < 14; i++) { const x = -5.1 + i * 0.32; if (i % 3 === 0) add(cyl(0.06, 0.07, 0.28, 10), [M.glassG, M.glass, M.lampRed][i % 3 === 0 ? (i / 3) % 3 | 0 : 0], x, 2.37, -4.8, LAB); else add(box(0.1, 0.3 + r() * 0.12, 0.26), [M.red, M.blue, M.teal, M.yellow, M.purple][i % 5], x, 2.38, -4.8, LAB); } }
// chalkboard on the left wall
{ const [c, g] = mkCanvas(1024, 640); g.fillStyle = '#26382e'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = '#eef3ea'; g.fillStyle = '#eef3ea'; g.lineWidth = 6;
  g.strokeRect(70, 300, 160, 110); g.beginPath(); g.moveTo(200, 300); g.lineTo(200, 150); g.stroke();
  for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 260; x < 720; x += 4) g.lineTo(x, 220 + k * 50 + Math.sin(x * 0.06) * 18); g.stroke(); }
  g.beginPath(); g.moveTo(700, 200); g.lineTo(740, 245); g.lineTo(700, 290); g.stroke();
  g.beginPath(); g.moveTo(780, 420); g.lineTo(980, 420); g.lineTo(940, 470); g.lineTo(800, 470); g.closePath(); g.stroke();
  g.font = 'bold 70px Georgia'; g.textAlign = 'center'; g.fillText('RADIO WAVES', 512, 110); g.font = '44px Georgia'; g.fillText('box', 150, 470); g.fillText('boat', 880, 540); g.fillText('no wires!', 512, 600);
  const b = add(box(0.06, 2.0, 3.2), [toon({ map: ctex(c) }), M.woodDark, M.woodDark, M.woodDark, M.woodDark, M.woodDark], -6.95, 2.6, -1.2, LAB); b.rotation.y = 0; }
// Tesla coil
const coil = new THREE.Group(); coil.position.set(4.6, 0, -2.6); LAB.add(coil);
add(box(1.0, 0.5, 1.0), M.woodDark, 0, 0.25, 0, coil); for (let i = 0; i < 4; i++) { const t = add(new THREE.TorusGeometry(0.42 + i * 0.05, 0.02, 6, 32), M.copper, 0, 0.6 + i * 0.03, 0, coil); t.rotation.x = Math.PI / 2; }
{ const [c, g] = mkCanvas(64, 512); g.fillStyle = '#f0e2c0'; g.fillRect(0, 0, 64, 512); g.fillStyle = '#c8703a'; for (let y = 0; y < 512; y += 6) g.fillRect(0, y, 64, 3); add(cyl(0.17, 0.17, 1.6, 20), toon({ map: ctex(c) }), 0, 1.3, 0, coil); }
{ const t = add(new THREE.TorusGeometry(0.34, 0.14, 12, 32), M.steel, 0, 2.2, 0, coil); t.rotation.x = Math.PI / 2; }
const sparkG = new THREE.Group(); scene.add(sparkG);
// test tank in the lab
const TANK = { x: LAB_X + 0.6, z: 0.9, w: 2.6, d: 1.4, y: 0.48 };
for (const [w, d, x, z] of [[2.9, 0.15, 0, -0.775], [2.9, 0.15, 0, 0.775], [0.15, 1.4, -1.375, 0], [0.15, 1.4, 1.375, 0]]) add(tbox(w, 0.6, d, 1), M.woodDark, 0.6 + x, 0.3, 0.9 + z, LAB);
add(box(2.6, 0.06, 1.4), M.steelDark, 0.6, 0.03, 0.9, LAB, { cast: false });
waterPlane(2.6, 1.4, 0.6, TANK.y, 0.9, LAB);
// patent office easel + the approval stamp board
{ const g = sign([['U.S. PATENT OFFICE', 1], ['INSPECTION TODAY', 0.6]], 1.3, 0.8, LAB, 3.3, 1.6, 1.9, -0.5, { bg: '#2b2f3d' }); for (const dx of [-0.4, 0.4]) { const l = add(box(0.05, 1.6, 0.05), M.woodDark, 3.3 + dx * 0.88, 0.8, 1.9 + dx * 0.48, LAB); } }
const stamp = sign([['PATENT No. 613,809', 0.8], ['APPROVED', 1]], 1.7, 0.9, LAB, 0.6, 1.9, 1.2, 0, { bg: '#f3ead6', fg: '#b5243a', border: '#b5243a' }); stamp.visible = false;
// hanging bulbs, crates, a barrel and floor cables
for (const [x, z] of [[-4, -1], [-0.5, 1.5], [3, -1.5], [5.5, 2]]) { add(cyl(0.008, 0.008, 1.6, 4), M.black, x, 4.7, z, LAB, { cast: false }); add(sph(0.09, 10, 8), bulbMats[(x | 0) % 3 < 0 ? 0 : (x | 0) % 3], x, 3.85, z, LAB, { cast: false }); add(new THREE.ConeGeometry(0.16, 0.12, 12, 1, true), M.green, x, 3.97, z, LAB, { cast: false }); }
for (const [x, z, s] of [[-6.2, 3.8, 1], [-5.3, 4.1, 0.8], [6.1, 4, 0.9]]) add(tbox(0.8 * s, 0.8 * s, 0.8 * s, 0.8), M.plank, x, 0.4 * s, z, LAB);
add(cyl(0.35, 0.35, 0.9, 16), M.wood, 6.2, 0.45, 2.8, LAB);
tube([V3(-2.3, 1.0, -4.32), V3(-2.3, 0.5, -4.85), V3(-2.0, 0.03, -4.92), V3(3.6, 0.03, -4.92), V3(4.3, 0.05, -3.3)], 0.03, M.black, LAB, 24);

// ================= SET 3: a living room today =================
const HOME = new THREE.Group(); HOME.position.set(HOME_X, 0, 0); world.add(HOME);
{ const fl = add(new THREE.PlaneGeometry(10, 8), M.homeFloor, 0, 0, 0, HOME, { cast: false }); fl.rotation.x = -Math.PI / 2; }
add(tbox(10, 3.2, 0.2, 2), M.plasterB, 0, 1.6, -4.1, HOME, { cast: false }); add(tbox(10, 3.2, 0.2, 2), M.plasterB, 0, 1.6, 4.1, HOME, { cast: false });
for (const s of [-1, 1]) add(tbox(0.2, 3.2, 8, 2), M.plasterB, s * 5.1, 1.6, 0, HOME, { cast: false });
{ const c = add(new THREE.PlaneGeometry(10, 8), toon({ color: '#ffffff', side: THREE.DoubleSide }), 0, 3.2, 0, HOME, { cast: false }); c.rotation.x = Math.PI / 2; }
add(box(10, 0.12, 0.04), M.white, 0, 0.06, -3.99, HOME, { cast: false }); for (const s of [-1, 1]) add(box(0.04, 0.12, 8), M.white, s * 4.99, 0.06, 0, HOME, { cast: false });
windowPane(1.8, 1.4, HOME, 2.6, 1.8, -3.99, 0, false, M.white);
for (const dx of [-1.25, 1.25]) add(box(0.45, 2.2, 0.08), M.red, 2.6 + dx, 1.9, -3.9, HOME);
// couch (gap underneath for the lost toys)
const couch = new THREE.Group(); couch.position.set(0, 0, -3.2); HOME.add(couch);
add(tbox(2.8, 0.31, 1.0, 1), M.couchDark, 0, 0.295, 0, couch); for (const x of [-1.25, 1.25]) for (const z of [-0.4, 0.4]) add(cyl(0.04, 0.03, 0.14, 8), M.woodDark, x, 0.07, z, couch);
for (const x of [-0.65, 0.65]) add(tbox(1.25, 0.16, 0.9, 1), M.couch, x, 0.53, 0.05, couch);
add(tbox(2.8, 0.62, 0.26, 1), M.couch, 0, 0.76, -0.4, couch); for (const s of [-1, 1]) add(tbox(0.24, 0.55, 1.0, 1), M.couchDark, s * 1.42, 0.6, 0, couch);
add(box(0.42, 0.36, 0.14), M.yellow, -0.95, 0.78, -0.2, couch).rotation.z = 0.2;
// coffee table, rug, lamp, plant, shelf
add(box(1.4, 0.06, 0.7), M.woodLight, 0, 0.42, -1.75, HOME); for (const x of [-0.62, 0.62]) for (const z of [-0.28, 0.28]) add(box(0.05, 0.4, 0.05), M.woodDark, x, 0.2, -1.75 + z, HOME);
add(cyl(0.05, 0.045, 0.1, 10), M.white, 0.3, 0.5, -1.7, HOME); add(box(0.3, 0.02, 0.22), M.blue, -0.3, 0.46, -1.8, HOME);
{ const [c, g] = mkCanvas(512, 384); g.fillStyle = '#e8b04a'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#c4452c'; for (let y = 24; y < 384; y += 64) g.fillRect(0, y, 512, 18); g.fillStyle = '#2f9a8f'; for (let x = 40; x < 512; x += 96) for (let y = 56; y < 384; y += 128) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
  const rg = add(new THREE.PlaneGeometry(4, 3), toon({ map: ctex(c) }), 0, 0.006, -1.4, HOME, { cast: false }); rg.rotation.x = -Math.PI / 2; }
add(cyl(0.02, 0.02, 1.6, 6), M.black, -4.2, 0.8, -3.4, HOME); { const sh = add(new THREE.ConeGeometry(0.28, 0.3, 16, 1, true), glow('#fff3c4', '#ffd27a', 0.8), -4.2, 1.7, -3.4, HOME, { cast: false }); }
add(cyl(0.22, 0.16, 0.4, 12), M.cream, -4.3, 0.2, 1.8, HOME); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, l = add(sph(0.3, 10, 6), M.green, -4.3 + Math.cos(a) * 0.2, 0.75 + (i % 2) * 0.15, 1.8 + Math.sin(a) * 0.2, HOME); l.scale.set(0.5, 1, 0.25); l.rotation.y = a; }
add(box(0.4, 2.0, 1.6), M.woodDark, -4.85, 1.0, -0.6, HOME); for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) add(box(0.26, 0.32, 0.12), [M.red, M.blue, M.yellow, M.teal, M.purple][(i + k) % 5], -4.75, 0.3 + k * 0.48, -1.25 + i * 0.2, HOME);
// TV on the right wall, facing the couch
add(box(0.5, 0.55, 1.6), M.woodDark, 4.7, 0.275, -1.0, HOME); add(box(0.08, 0.8, 1.4), M.black, 4.8, 1.2, -1.0, HOME);
const tvTex = [0, 1, 2].map((k) => { const [c, g] = mkCanvas(512, 300); const bg = ['#4fb3e8', '#f2c14e', '#7fd36a'][k]; g.fillStyle = bg; g.fillRect(0, 0, 512, 300);
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(150 + k * 90, 150, 70, 0, 7); g.fill(); g.fillStyle = '#2e211d'; g.beginPath(); g.arc(130 + k * 90, 135, 10, 0, 7); g.arc(172 + k * 90, 135, 10, 0, 7); g.fill();
  g.font = 'bold 54px Georgia'; g.fillText(['CH 3', 'CH 7', 'CH 12'][k], 330, 270); return ctex(c); });
const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.72), new THREE.MeshBasicMaterial({ map: tvTex[0], fog: false })); tvScreen.position.set(HOME_X + 4.755, 1.2, -1.0); tvScreen.rotation.y = -Math.PI / 2; scene.add(tvScreen);
// lost things under the couch + the toy boat callback
const r9 = P.rng(9); for (let i = 0; i < 7; i++) { const d = add(sph(0.05 + r9() * 0.05, 8, 6), M.dust, -1.0 + r9() * 2.0, 0.04, -3.2 + (r9() - 0.5) * 0.7, HOME, { cast: false }); d.scale.y = 0.6; }
add(cyl(0.04, 0.04, 0.01, 14), M.brass, 0.5, 0.006, -3.0, HOME, { cast: false }); { const so = add(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), M.red, -0.6, 0.035, -3.35, HOME, { cast: false }); so.rotation.z = Math.PI / 2; so.rotation.y = 0.6; }
const toyBoat = boat.clone(); toyBoat.scale.setScalar(0.16); toyBoat.position.set(HOME_X + 0.42, 0.01, -3.42); toyBoat.rotation.y = 0.7; scene.add(toyBoat);
// toy car + drone
const car = new THREE.Group(); scene.add(car);
add(box(0.26, 0.06, 0.13), M.red, 0, 0.05, 0, car); add(box(0.12, 0.05, 0.11), M.yellow, -0.02, 0.105, 0, car); add(box(0.02, 0.02, 0.12), M.white, 0.13, 0.05, 0, car);
const wheels = []; for (const x of [-0.085, 0.085]) for (const z of [-0.07, 0.07]) { const w = add(cyl(0.032, 0.032, 0.025, 12), M.black, x, 0.032, z, car); w.rotation.x = Math.PI / 2; wheels.push(w); }
const drone = new THREE.Group(); scene.add(drone);
add(box(0.18, 0.05, 0.18), M.black, 0, 0, 0, drone); const rotors = [];
for (const [x, z] of [[0.17, 0.17], [-0.17, 0.17], [0.17, -0.17], [-0.17, -0.17]]) { const a = add(box(0.2, 0.02, 0.03), M.steelDark, x / 2, 0, z / 2, drone); a.rotation.y = Math.atan2(-z, x); add(cyl(0.02, 0.02, 0.05, 8), M.black, x, 0.03, z, drone);
  const rr = new THREE.Group(); rr.position.set(x, 0.06, z); drone.add(rr); add(box(0.2, 0.006, 0.025), M.ironLight, 0, 0, 0, rr); rotors.push(rr); }
add(sph(0.02, 8, 6), M.lampRed, 0.09, 0, 0, drone, { cast: false });
const droneWave = waves; // the drone and car reuse the radio rings for their signal
// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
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

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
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
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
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
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

// ---------- per-frame world state (everything below is driven by worldAt in story.js) ----------
const sparkMat = M.spark, sparkGeoPool = [];
function setSparks(list) {
  while (sparkG.children.length) { const m = sparkG.children.pop(); m.geometry.dispose(); }
  for (const pts of list) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'catmullrom', 0), pts.length * 3, 0.018, 5, false), sparkMat); m.castShadow = false; sparkG.add(m); }
}
function worldState(W, f) {
  waterU.t.value = f / 30;
  // boat
  boat.visible = !!W.boat;
  if (W.boat) { const b = W.boat; boat.position.set(b.x, b.y, b.z); boat.rotation.set(b.pitch || 0, b.yaw, b.roll || 0); lampA.material = b.lamps ? M.lampRed : lampOff; lampB.material = b.lamps2 ?? b.lamps ? M.lampGreen : lampOff; }
  ripples.forEach((r, i) => { const d = W.ripples && W.ripples[i]; r.visible = !!d; if (d) { r.position.set(d.x, d.y, d.z); r.scale.set(d.s, d.s, d.s); r.material.opacity = d.a; } });
  foam.forEach((m, i) => { const d = W.foam && W.foam[i]; m.visible = !!d; if (d) { m.position.set(d.x, d.y, d.z); m.scale.setScalar(d.s); } });
  waves.forEach((w, i) => { const d = W.waves && W.waves[i]; w.visible = !!d; if (d) { w.position.set(d.x, d.y, d.z); w.scale.setScalar(d.s); w.lookAt(d.tx, d.ty, d.tz); } });
  M.wave.opacity = 0.85;
  ruler.visible = !!W.ruler; if (W.ruler) { ruler.position.set(W.ruler.x, W.ruler.y, W.ruler.z); ruler.rotation.set(0, W.ruler.yaw, 0); }
  // living environment
  flywheel.rotation.x = f * 0.22;
  bulbMats.forEach((m, i) => { m.emissiveIntensity = 0.75 + 0.25 * Math.sin(f * 0.37 + i * 2.1) * Math.sin(f * 0.11 + i); });
  levers[1].rotation.z = W.lever ? -0.7 : 0;
  setSparks(W.sparks || []);
  stamp.visible = W.stamp > 0; if (W.stamp > 0) { const k = W.stamp; stamp.scale.setScalar(k); stamp.rotation.set(0, 0, (1 - Math.min(1, k)) * 0.6); }
  // home
  car.visible = !!W.car; if (W.car) { car.position.set(W.car.x, 0, W.car.z); car.rotation.y = W.car.yaw; wheels.forEach((w) => (w.rotation.y = f * 0.9)); }
  drone.visible = !!W.drone; if (W.drone) { drone.position.set(W.drone.x, W.drone.y, W.drone.z); drone.rotation.set(W.drone.tilt || 0, W.drone.yaw, W.drone.bank || 0); rotors.forEach((r, i) => (r.rotation.y = f * 1.7 + i)); }
  tvScreen.material.map = tvTex[W.channel || 0];
}
function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set('#ffffff'); c.mat.opacity = a.alpha ?? 1; // faces stay pure white: never tinted
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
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

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = C.flash || 0; inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
