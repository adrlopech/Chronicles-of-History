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
  fl.scale.y = 1.6; anim((W, f) => { fl.scale.set(1 + 0.15 * Math.sin(f * 0.7 + x * 9), 1.5 + 0.3 * Math.sin(f * 0.9 + z * 7), 1); });
  G.updateMatrixWorld(true); if (typeof fireLight === 'function') fireLight(G.localToWorld(V3(x, y + 0.22, z)).toArray(), '#ffb060', 0.22, 2.6); return fl; };   // a candle lights the table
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
const kPuffs = Array.from({ length: 14 }, () => { const m = add(new THREE.IcosahedronGeometry(1, 1), kPuffMat, 0, -50, 0, world, { cast: false }); m.visible = false; m.userData.noCheck = true; return m; });
const kBoltMat = new THREE.MeshBasicMaterial({ color: '#e8f6ff' }); kBoltMat.userData = {};
const kBoltG = new THREE.Group(); world.add(kBoltG);
const runAnims = (W, f) => {
  for (const [k, m] of Object.entries(OBJ)) { const d = W.obj && W.obj[k], h = m.userData.home;
    if (!d) { m.visible = true; m.position.copy(h.p); m.rotation.copy(h.r); m.scale.copy(h.s); continue; }
    m.visible = d.vis ?? true; m.position.set(d.x ?? h.p.x, d.y ?? h.p.y, d.z ?? h.p.z); m.rotation.set(d.rx ?? h.r.x, d.ry ?? h.r.y, d.rz ?? h.r.z);
    if (d.s != null) m.scale.setScalar(d.s); else m.scale.copy(h.s); if (d.sx != null) m.scale.x = d.sx; if (d.sy != null) m.scale.y = d.sy; if (d.sz != null) m.scale.z = d.sz; }
  kRings.forEach((r, i) => { const d = W.rings && W.rings[i]; r.visible = !!d; if (d) { r.position.set(d.x, d.y, d.z); r.scale.setScalar(d.s); if (d.tx != null) r.quaternion.copy(camera.quaternion); else r.rotation.set(Math.PI / 2, 0, 0); } });   // emphasis rings always face the lens: true circles, never ovals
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
