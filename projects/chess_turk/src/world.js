// ---------- world: The Turk (1770-1854). A = palace hall (x 0), D = today's office through the right-wall doorway (x 14), B = inside the cabinet, cut-away (x 100) ----------
const BX = 100, DX = 14;
const MT = { hallWall: texM(P.plaster(17, 210), 4, 3, '#e4ecf2'), wood: texM(P.planks(52), 2, 1, '#6a3f24'), inner: texM(P.planks(53), 3, 2, '#5a3a24'), office: texM(P.plaster(18, 20), 4, 3, '#f2f2ee') };
const checker = (n = 8) => { const [c, g] = mkCanvas(256, 256); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { g.fillStyle = (i + k) % 2 ? '#3a2418' : '#f0dcb4'; g.fillRect(i * 32, k * 32, 32, 32); } return c; };
const gear = (G, x, y, z, r, rx = 0, ry = 0, col = '#c8a02a') => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0); G.add(g);
  add(cyl(r, r, 0.06, 20), C(col), 0, 0, 0, g).rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(box(r * 0.22, r * 0.22, 0.06), C(col), Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, 0, g).rotation.z = a; }
  add(cyl(r * 0.2, r * 0.2, 0.1, 10), M.iron, 0, 0, 0, g).rotation.x = Math.PI / 2; return g; };
const gears = []; const spin = (g, sp) => { gears.push([g, sp]); return g; };
anim((W, f) => gears.forEach(([g, sp]) => { g.children.forEach(() => 0); g.rotation.z = f * sp; }));

// ================= A: the palace hall =================
const A = grp(0, 0);
mkRoom(A, { w: 16, d: 12, h: 5.5, floor: M.parquet, wall: MT.hallWall, skirt: M.woodDark, noR: true });
mkDoorWall(A, 8, 12, 5.5, 0.4, 2.2, MT.hallWall);
for (const x of [-6, -3, 3, 6]) mkColumn(A, x, -5.4, 5.5, 0.26, M.white);
for (const x of [-4.5, 0, 4.5]) mkHangLamp(A, x, 5.5, -1.5, 1.2);
mkCurtains(A, -4.5, 4.4, -5.9, 2.2, 3.6, '#b5243a'); mkCurtains(A, 4.5, 4.4, -5.9, 2.2, 3.6, '#b5243a');
mkWindow(A, -4.5, 2.6, -5.95, 0, 1.6, 2.4); mkWindow(A, 4.5, 2.6, -5.95, 0, 1.6, 2.4);
mkRug(A, 0, -1.0, 6, 5, '#b5243a', '#f2c14e');
const CITIES = [['VIENNA · 1770'], ['PARIS · 1783'], ['SCHÖNBRUNN · 1809'], ['PHILADELPHIA · 1854']];
CITIES.forEach(([t], i) => obj('city' + i, sign([[t, 1]], 3.6, 0.6, A, 0, 4.5, -5.85, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' })));
mkFrame(A, -7.9, 2.8, -2.5, Math.PI / 2, 1.6, 2.0, (g, W, H) => { g.fillStyle = '#5a6a8a'; g.fillRect(0, 0, W, H); g.fillStyle = '#f4f0e8'; g.beginPath(); g.ellipse(W / 2, H * 0.38, W * 0.2, H * 0.16, 0, 0, 7); g.fill(); g.fillStyle = '#b5243a'; g.fillRect(W * 0.25, H * 0.55, W * 0.5, H * 0.45); }, '#c8a02a');
// throne on a dais
add(box(2.4, 0.25, 1.8), C('#7a2f3a'), -4.6, 0.125, -3.6, A); const th = new THREE.Group(); th.position.set(-4.6, 0.25, -3.9); A.add(th);
add(box(0.9, 0.5, 0.7), C('#c8a02a'), 0, 0.25, 0, th); add(box(0.9, 1.4, 0.12), C('#c8a02a'), 0, 0.95, -0.32, th); add(box(0.7, 1.1, 0.04), M.velvet, 0, 0.95, -0.25, th);
// the cabinet with the chessboard
const TC = [0, 0, -1.6]; const cab = new THREE.Group(); cab.position.set(...TC); A.add(cab);
add(box(1.7, 0.95, 0.6), MT.wood, 0, 0.55, -0.15, cab); for (const s of [-1, 1]) add(box(0.04, 0.95, 0.32), MT.wood, s * 0.83, 0.55, 0.3, cab); add(box(1.7, 0.04, 0.32), MT.wood, 0, 0.1, 0.3, cab); for (const s of [-1, 1]) for (const z of [-1, 1]) add(cyl(0.05, 0.05, 0.12, 8), M.brass, s * 0.78, 0.04, z * 0.38, cab);
add(box(1.74, 0.04, 0.94), M.brass, 0, 1.04, 0, cab); add(box(1.74, 0.04, 0.94), M.brass, 0, 0.08, 0, cab);
const board = add(new THREE.PlaneGeometry(0.64, 0.64), toon({ map: ctex(checker()) }), 0, 1.065, 0.05, cab, { cast: false }); board.rotation.x = -Math.PI / 2;
const sq = (i, k) => [-0.28 + i * 0.08, 1.07, 0.05 - 0.28 + k * 0.08];
const piece = (G, white, kind = 0) => { const g = new THREE.Group(); const m = C(white ? '#f7f0e0' : '#2b211c'); add(cyl(0.025, 0.03, 0.02, 10), m, 0, 0.01, 0, g);
  add(cyl(0.012, 0.02, kind ? 0.08 : 0.05, 8), m, 0, kind ? 0.06 : 0.045, 0, g); add(sph(kind ? 0.024 : 0.02, 8, 6), m, 0, kind ? 0.11 : 0.08, 0, g); G.add(g); return g; };
const PIECES = [[0, 1, 1], [2, 1, 1], [3, 0, 1, 1], [4, 0, 1, 1], [5, 1, 1], [7, 1, 1], [1, 6, 0], [3, 6, 0], [4, 7, 0, 1], [3, 7, 0, 1], [6, 6, 0], [5, 5, 0]];
PIECES.forEach(([i, k, w, kind], n) => { const p = piece(cab, w, kind); p.position.set(...sq(i, k)); obj('pc' + n, p); });
// front doors (hinged groups) and the gears behind them
const door = (name, x, w, hinge) => { const g = new THREE.Group(); g.position.set(x + hinge * w / 2, 0.55, 0.46); cab.add(g);
  add(box(w, 0.82, 0.03), MT.wood, -hinge * w / 2, 0, 0, g); add(box(w * 0.8, 0.62, 0.01), C('#8a5a32'), -hinge * w / 2, 0, 0.02, g); add(sph(0.025), M.brass, -hinge * (w - 0.06), 0, 0.03, g); obj(name, g); return g; };
door('doorL', -0.62, 0.44, -1); door('doorM', -0.2, 0.4, 1); door('doorR', 0.42, 0.78, 1);
add(box(1.6, 0.85, 0.02), C('#2b211c'), 0, 0.55, 0.16, cab);
for (const [x, y, r, sp] of [[-0.55, 0.62, 0.16, 0.05], [-0.3, 0.45, 0.11, -0.07], [-0.12, 0.7, 0.13, 0.06], [0.2, 0.55, 0.18, -0.04], [0.5, 0.7, 0.12, 0.08], [0.62, 0.4, 0.1, -0.09]]) spin(gear(cab, x, y, 0.24, r), sp);
// chair for the opponent and a side table
mkChair(A, 1.9, -0.6, -Math.PI / 2, M.woodDark, M.velvet); mkTable(A, 2.8, -0.6, 0.8, 0.8, 0.8, M.woodDark, C('#26304d')); mkCandle(A, 2.8, 0.82, -0.6);
// Poe's desk and essay
mkTable(A, 5.2, 1.2, 1.4, 0.8, 0.78, M.woodDark); mkPapers(A, 5.0, 0.8, 1.2, 6, 21); mkCandle(A, 5.6, 0.8, 1.0); mkChair(A, 5.2, 1.9, Math.PI, M.woodDark, M.velvet);
const essay = obj('essay', sign([["MAELZEL'S", 0.7], ['CHESS-PLAYER', 1], ['E. A. POE · 1836', 0.5]], 1.4, 0.9, A, 5.2, 2.2, 0.9, -0.3, { bg: '#f4efe0', fg: '#2b211c', border: '#2b211c' })); essay.scale.setScalar(0.001);
mkRopePosts(A, [[-2.6, 0.6], [-1.0, 1.0], [1.0, 1.0], [2.6, 0.6]]); mkPlant(A, -7.2, 5.2, 1.3); mkPlant(A, 7.2, -5.2, 1.3); mkBench(A, -6.4, 1.0, 2, Math.PI / 2);
// fire (1854): flames grow around the cabinet
const fire = new THREE.Group(); A.add(fire); obj('fire', fire); const flames = [];
for (let i = 0; i < 16; i++) { const r = P.rng(i + 400); const fl = add(new THREE.ConeGeometry(0.22 + r() * 0.2, 0.8 + r() * 0.9, 7), C(i % 3 ? '#f08a2a' : '#f2c14e'), TC[0] - 2.4 + r() * 4.8, 0.4, TC[2] - 1.4 + r() * 2.4, fire, { cast: false }); fl.userData.ph = r() * 7; flames.push(fl); }
anim((W, f) => { fire.visible = (W.fire || 0) > 0; flames.forEach((fl) => { const k = (W.fire || 0) * (0.8 + 0.3 * Math.sin(f * 0.4 + fl.userData.ph)); fl.scale.set(k, k * (1 + 0.2 * Math.sin(f * 0.6 + fl.userData.ph)), k); fl.position.y = 0.4 * k; }); });

// ================= D: today's office =================
const D = grp(DX, 0);
mkRoom(D, { w: 12, d: 12, h: 3.6, floor: M.labFloor, wall: MT.office, skirt: M.steelDark, noL: true });
sign([['MECHANICAL TURK', 1], ['HUMAN INTELLIGENCE TASKS', 0.45]], 3.6, 0.9, D, 0.5, 2.8, -5.9, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
const screenTex = (txt) => { const [c, g] = mkCanvas(512, 320); g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#26304d'; g.fillRect(0, 0, 512, 56); g.fillStyle = '#f2c14e'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('MECHANICAL TURK', 256, 40);
  g.fillStyle = '#2b211c'; g.font = '30px Arial'; g.fillText(txt, 256, 140); for (let i = 0; i < 3; i++) { g.fillStyle = '#c8d4e4'; g.fillRect(60, 180 + i * 40, 392, 24); } return ctex(c); };
const TASKS = ['Is this a cat?', 'Type this word', 'Tag the photo', 'Rate this answer'];
for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = -3 + i * 3, z = -3.2 + r * 3.2; mkTable(D, x, z, 2.0, 0.9, 0.78, M.white); mkChair(D, x, z + 0.8, Math.PI, M.black, C('#3a6fd1'));
  const mon = add(box(0.7, 0.45, 0.04), M.black, x, 1.1, z - 0.2, D); add(new THREE.PlaneGeometry(0.64, 0.4), toon({ map: screenTex(TASKS[(i + r * 3) % 4]) }), x, 1.1, z - 0.175, D, { cast: false }); add(box(0.06, 0.3, 0.06), M.black, x, 0.93, z - 0.22, D); }
mkPlant(D, 5.2, -5.2, 1.2); mkPlant(D, 5.2, 5.2, 1.2); mkShelf(D, 3.5, 1.6, -5.85, 2.2, 0, 2, 9);

// ================= B: inside the cabinet (cut-away, oversized) =================
const B = grp(BX, 0);
mkRoom(B, { w: 7, d: 4.4, h: 3.4, floor: MT.inner, wall: MT.inner, skirt: M.woodDark, ceiling: MT.inner });
// the underside of the board: hanging magnet discs on strings
for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const mg = new THREE.Group(); mg.position.set(-1.4 + i * 0.56, 3.38, -1.6 + k * 0.56); B.add(mg); add(cyl(0.004, 0.004, 0.4, 4), M.black, 0, -0.2, 0, mg);
  add(cyl(0.07, 0.07, 0.04, 12), M.ironLight, 0, -0.42, 0, mg); obj(`mag${i}_${k}`, mg); }
add(box(3.6, 0.04, 2.4), C('#f0dcb4'), 0.0, 3.38, -0.8, B, { cast: false });
for (const [x, y, z, r, sp] of [[-3.0, 1.8, -1.4, 0.7, 0.03], [-3.0, 0.9, -0.2, 0.45, -0.05], [-3.0, 2.3, 0.6, 0.35, 0.07], [-3.0, 1.1, 1.3, 0.5, -0.04]]) spin(gear(B, x + 0.4, y, z, r, 0, Math.PI / 2), sp);
// sliding seat on a rail
add(box(4.0, 0.08, 0.12), M.iron, 0.3, 0.3, 0.2, B); add(box(4.0, 0.08, 0.12), M.iron, 0.3, 0.3, -0.6, B);
const seat = new THREE.Group(); seat.position.set(0.6, 0, -0.2); B.add(seat); add(box(0.8, 0.45, 0.8), C('#8a5a32'), 0, 0.5, 0, seat); add(box(0.8, 0.7, 0.08), C('#8a5a32'), 0, 1.0, -0.38, seat); obj('seat', seat);
// candle, levers (the pantograph) and a pegboard
mkCandle(B, 1.6, 0.9, -1.0); add(box(0.3, 0.9, 0.3), C('#6a3f24'), 1.6, 0.45, -1.0, B);
const lev = new THREE.Group(); lev.position.set(0.6, 2.0, -1.2); B.add(lev); add(box(0.06, 1.6, 0.06), M.brass, 0, 0, 0, lev); add(box(0.9, 0.06, 0.06), M.brass, 0.45, 0.78, 0, lev); add(sph(0.08), M.brass, 0, -0.8, 0, lev); obj('lever', lev);
const peg = sign([['♟ ♞ ♝', 1]], 0.8, 0.5, B, 2.4, 1.9, -2.15, 0, { bg: '#3a2418', fg: '#f0dcb4', border: '#c8a02a' });
const doorLight = add(box(0.06, 1.6, 1.2), new THREE.MeshBasicMaterial({ color: '#ffe4a8', transparent: true, opacity: 0.0 }), 3.4, 1.2, 0.2, B, { cast: false }); doorLight.material.userData = {}; obj('doorLight', doorLight);
anim((W, f) => { doorLight.material.opacity = 0.85 * (W.doorOpen || 0); doorLight.visible = (W.doorOpen || 0) > 0.01; });
