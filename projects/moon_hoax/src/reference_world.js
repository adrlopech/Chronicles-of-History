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
