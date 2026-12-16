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
