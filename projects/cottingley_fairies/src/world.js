// ---------- world: the Cottingley fairies (1917-1983). A = the garden and the beck at Cottingley (x 0), B = Conan Doyle's London study, 1920 (x 100) ----------
const BX = 100;
const MF = { grass: texM(P.plaster(61, 95), 10, 10, '#8fc06a'), study: texM(P.plaster(62, 25), 4, 3, '#e8d8c0'), stone: texM(P.stone(63, 35, 10, 70, 96, 48), 3, 2, '#d8ccb4') };
// a paper fairy cut-out (the real trick): drawn on card, with a hatpin behind it
const fairyCanvas = (seed) => { const r = P.rng(seed), [c, g] = mkCanvas(256, 320); g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 256, 320);
  const dress = ['#f4a6c8', '#a8d8f0', '#f2d06a', '#c8a8f0'][seed % 4];
  g.fillStyle = 'rgba(230,240,255,0.85)'; g.strokeStyle = '#2b211c'; g.lineWidth = 5;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 62, 120, 56, 82, s * 0.5, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = dress; g.beginPath(); g.moveTo(128, 120); g.lineTo(70, 260); g.lineTo(186, 260); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(112, 258); g.lineTo(104, 305); g.moveTo(144, 258); g.lineTo(152, 305); g.moveTo(110, 150); g.lineTo(70, 100 + r() * 30); g.moveTo(146, 150); g.lineTo(190, 100 + r() * 30); g.stroke();
  g.fillStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.arc(128, 86, 40, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#6b4226'; g.beginPath(); g.arc(128, 70, 40, Math.PI, 0); g.fill();
  g.fillStyle = '#2b211c'; g.beginPath(); g.arc(116, 90, 5, 0, 7); g.arc(140, 90, 5, 0, 7); g.fill(); return ctex(c); };
const fairy = (G, name, x, y, z, seed, s = 0.28) => { const g = new THREE.Group(); g.position.set(x, y, z); G.add(g);
  add(new THREE.PlaneGeometry(s, s * 1.25), new THREE.MeshToonMaterial({ map: fairyCanvas(seed), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), 0, 0, 0, g, { cast: false });
  add(cyl(0.004, 0.004, 0.5, 4), M.steel, 0, -0.3, -0.02, g); add(sph(0.014, 8, 6), C('#b5243a'), 0, 0.0, -0.025, g); obj(name, g); return g; };

// ================= A: Cottingley garden and beck =================
const A = grp(0, 0);
mkGround(A, 44, 34, MF.grass);
add(box(24, 0.06, 1.8), C('#6a5a3a'), 0, -0.02, -2.4, A, { cast: false }); waterPlane(24, 1.6, 0, 0.03, -2.4, A);
for (let i = 0; i < 22; i++) { const r = P.rng(i + 700); mkRock(A, -11 + i + r() * 0.6, -1.5 - (i % 2) * 1.8 + r() * 0.2, 0.3 + r() * 0.35, '#9a948a'); }
for (let i = 0; i < 14; i++) { const r = P.rng(i + 760); mkBush(A, -10 + i * 1.5 + r(), -4.2 - r() * 1.2, 0.8 + r() * 0.6, r() > 0.5 ? '#3f8f4f' : '#5aa04a'); }
for (let i = 0; i < 8; i++) { const r = P.rng(i + 790); mkTree(A, -12 + i * 3.4 + r() * 1.2, -7 - r() * 3, 1.3 + r() * 0.5, '#3f8f4f'); }
// little waterfall
add(box(1.2, 0.5, 0.4), MF.stone, -3.2, 0.25, -3.1, A); const fall = add(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.75 }), -3.2, 0.25, -2.88, A, { cast: false }); fall.material.userData = {};
// the house up the garden, fence, sign
const house = new THREE.Group(); house.position.set(5.5, 0, 6.5); house.rotation.y = Math.PI * 0.85; A.add(house);
add(box(5, 3.2, 4), MF.stone, 0, 1.6, 0, house); const roof = add(new THREE.ConeGeometry(4.0, 1.8, 4), C('#5a4a4a'), 0, 4.1, 0, house); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.75);
add(box(0.9, 1.9, 0.08), C('#3f6f4a'), 0, 0.95, 2.02, house); for (const s of [-1, 1]) add(box(0.8, 0.8, 0.06), M.glass, s * 1.6, 1.9, 2.02, house);
mkFence(A, -8, 8, 3.8); sign([['COTTINGLEY', 1], ['YORKSHIRE · 1917', 0.5]], 2.2, 0.7, A, -3.6, 1.6, -0.4, 0.3, { bg: '#3f6f4a', fg: '#f4f0e8', border: '#2b211c' }); add(cyl(0.05, 0.05, 1.6, 6), M.wood, -3.6, 0.8, -0.43, A);
// the camera on its tripod
const cam = new THREE.Group(); cam.position.set(2.3, 0, 1.3); cam.rotation.y = 0.6; A.add(cam); obj('camera', cam);
for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(cyl(0.015, 0.02, 1.25, 5), M.wood, Math.cos(a) * 0.18, 0.6, Math.sin(a) * 0.18, cam).rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); }
add(box(0.28, 0.22, 0.24), M.black, 0, 1.3, 0, cam); add(cyl(0.06, 0.07, 0.1, 12), M.brass, 0, 1.3, -0.16, cam).rotation.x = Math.PI / 2;
const flash = obj('flash', add(sph(0.08, 10, 8), M.bulb, 0, 1.3, -0.24, cam, { cast: false })); flash.scale.setScalar(0.001);
// fairies dancing in front of Frances (story moves them), plus the "Sherlock" book on the bench
const FP = [[0.25, 1.35, -0.55], [0.55, 1.6, -0.5], [1.05, 1.5, -0.55], [1.25, 1.15, -0.5]];
FP.forEach(([x, y, z], i) => fairy(A, 'fy' + i, x, y, z, i + 1));
mkBench(A, -1.8, 1.8, 1.8, 0.2); sign([['SHERLOCK HOLMES', 0.8], ['A. CONAN DOYLE', 0.5]], 0.5, 0.36, A, -1.6, 0.6, 1.75, -1.3, { bg: '#7a2f3a', fg: '#f2c14e', border: '#2b211c' });
// 1983: a table with the children's book, scissors and hatpins
mkTable(A, -1.6, 0.2, 1.4, 0.8, 0.78, M.woodLight, C('#f4f0e8'));
const book = new THREE.Group(); book.position.set(-1.6, 0.81, 0.2); A.add(book); obj('gift', book);
{ const [c, g] = mkCanvas(512, 320); g.fillStyle = '#f7f0dc'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#2b211c'; g.fillRect(254, 0, 4, 320); g.font = 'bold 26px Georgia'; g.textAlign = 'center';
  g.fillText("PRINCESS MARY'S", 128, 40); g.fillText('GIFT BOOK · 1914', 128, 72); for (let k = 0; k < 6; k++) { g.fillStyle = '#8a8a8a'; g.fillRect(30, 110 + k * 26, 196, 6); }
  g.fillStyle = '#f4a6c8'; g.beginPath(); g.moveTo(384, 120); g.lineTo(344, 260); g.lineTo(424, 260); g.fill(); g.fillStyle = 'rgba(180,210,255,0.9)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(384 + s * 44, 130, 36, 56, s * 0.5, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(384, 96, 28, 0, 7); g.fill(); g.strokeStyle = '#2b211c'; g.lineWidth = 3; g.stroke();
  const pg = add(new THREE.PlaneGeometry(0.56, 0.35), toon({ map: ctex(c) }), 0, 0.02, 0, book, { cast: false }); pg.rotation.x = -Math.PI / 2; }
add(box(0.6, 0.02, 0.38), C('#7a2f3a'), 0, 0.002, 0, book);
const pins = obj('pins', new THREE.Group()); A.add(pins); for (let i = 0; i < 4; i++) { add(cyl(0.004, 0.004, 0.3, 4), M.steel, -1.1 + i * 0.05, 0.82, 0.4, pins).rotation.z = Math.PI / 2; add(sph(0.014, 8, 6), C('#b5243a'), -0.95 + i * 0.05, 0.82, 0.4, pins); }
fairy(A, 'cutout', -1.25, 1.15, 0.25, 3, 0.34);
const y83 = obj('y83', sign([['1983', 1]], 1.1, 0.5, A, 0.6, 2.6, -0.6, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' })); y83.scale.setScalar(0.001);
// the fifth photo, framed and glowing (final)
const fifth = new THREE.Group(); fifth.position.set(0.4, 1.7, -0.4); A.add(fifth); obj('fifth', fifth);
mkFrame(fifth, 0, 0, 0, 0, 1.0, 0.75, (g, W, H) => { g.fillStyle = '#8a7a5a'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(240,235,220,0.55)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(W * (0.2 + i * 0.08), H * (0.4 + 0.2 * Math.sin(i)), W * 0.08, H * 0.25, 0.3 * i, 0, 7); g.fill(); }
  g.fillStyle = '#4a3a2a'; g.font = `bold ${H * 0.09}px Georgia`; g.textAlign = 'center'; g.fillText('THE FIFTH PHOTO · 1920', W / 2, H * 0.94); }, '#c8a02a');
fifth.scale.setScalar(0.001);

// ================= B: Conan Doyle's study, London 1920 =================
const B = grp(BX, 0);
mkRoom(B, { w: 12, d: 10, h: 4, floor: M.parquet, wall: MF.study, skirt: M.woodDark, ceiling: MF.study });
sign([['LONDON · 1920', 1]], 2.4, 0.5, B, 0, 3.5, -4.88, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
mkShelf(B, -3.6, 1.2, -4.86, 3.0, 0, 3, 23); 
add(box(1.8, 1.2, 0.5), MF.stone, 0, 0.6, -4.7, B); add(box(1.0, 0.6, 0.1), C('#2b211c'), 0, 0.45, -4.44, B); mkCandle(B, -0.6, 1.2, -4.6); mkCandle(B, 0.6, 1.2, -4.6);
const fireG = new THREE.Group(); fireG.position.set(0, 0.3, -4.45); B.add(fireG); const fl = []; for (let i = 0; i < 5; i++) fl.push(add(new THREE.ConeGeometry(0.08, 0.3, 6), C(i % 2 ? '#f08a2a' : '#f2c14e'), -0.2 + i * 0.1, 0.1, 0, fireG, { cast: false }));
anim((W, f) => fl.forEach((m, i) => { const k = 0.8 + 0.3 * Math.sin(f * 0.5 + i * 1.7); m.scale.set(1, k, 1); }));
mkFrame(B, -5.85, 2.4, -1.5, Math.PI / 2, 1.2, 1.5, (g, W, H) => { g.fillStyle = '#d8c8a0'; g.fillRect(0, 0, W, H); g.fillStyle = '#2b211c'; g.beginPath(); g.ellipse(W / 2, H * 0.48, W * 0.2, H * 0.17, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(W * 0.22, H * 0.36); g.lineTo(W * 0.78, H * 0.36); g.lineTo(W * 0.66, H * 0.26); g.lineTo(W * 0.34, H * 0.26); g.fill(); g.fillRect(W * 0.62, H * 0.56, W * 0.22, H * 0.05); g.beginPath(); g.ellipse(W / 2, H * 0.98, W * 0.35, H * 0.3, 0, 0, 7); g.fill();
  g.font = `bold ${H * 0.07}px Georgia`; g.textAlign = 'center'; g.fillText('SHERLOCK HOLMES', W / 2, H * 0.12); }, '#8a5a32');
mkTable(B, -0.8, -2.2, 2.2, 1.0, 0.8, M.woodDark, C('#3f6f4a')); mkPapers(B, -1.2, 0.82, -2.2, 6, 51); mkLamp(B, -1.6, 0.82, -2.5); mkChair(B, -0.8, -3.0, 0, M.woodDark, M.velvet);
const strand = new THREE.Group(); strand.position.set(-0.3, 1.5, -2.0); B.add(strand); obj('strand', strand);
{ const [c, g] = mkCanvas(360, 480); g.fillStyle = '#3a6fb8'; g.fillRect(0, 0, 360, 480); g.fillStyle = '#f4f0e8'; g.fillRect(20, 20, 320, 70); g.fillStyle = '#2b211c'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.fillText('THE STRAND', 180, 70);
  g.fillStyle = '#f2c14e'; g.font = 'bold 30px Georgia'; g.fillText('MAGAZINE', 180, 130); g.fillStyle = '#f4f0e8'; g.font = 'bold 34px Georgia'; g.fillText('FAIRIES', 180, 330); g.fillText('PHOTOGRAPHED', 180, 372); g.font = '24px Georgia'; g.fillText('DECEMBER 1920', 180, 430);
  g.fillStyle = 'rgba(230,240,255,0.9)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(180 + s * 40, 210, 34, 50, s * 0.5, 0, 7); g.fill(); } g.fillStyle = '#ffffff'; g.beginPath(); g.arc(180, 190, 24, 0, 7); g.fill();
  add(new THREE.PlaneGeometry(0.9, 1.2), toon({ map: ctex(c), side: THREE.DoubleSide }), 0, 0, 0, strand, { cast: false }); }
strand.scale.setScalar(0.001);
// the photo expert's bench: glass plates, a magnifier, the photos pinned up
mkTable(B, 3.0, -1.4, 1.8, 0.9, 0.8, M.woodLight); for (let i = 0; i < 4; i++) add(box(0.2, 0.01, 0.15), M.glassG, 2.5 + i * 0.3, 0.82, -1.4, B, { cast: false });
add(box(3.0, 1.6, 0.05), C('#c8a880'), 3.0, 2.2, -4.85, B);
for (let i = 0; i < 5; i++) { const ph = new THREE.Group(); ph.position.set(1.9 + i * 0.55, 2.2 + (i % 2) * 0.25, -4.8); B.add(ph); obj('ph' + i, ph);
  add(box(0.42, 0.32, 0.02), C('#f4efe0'), 0, 0, 0, ph); add(box(0.36, 0.26, 0.01), C('#6a6a5a'), 0, 0, 0.012, ph); fairy(ph, 'phf' + i, 0.05, 0, 0.02, i + 2, 0.12); ph.scale.setScalar(0.001); }
sign([['NO SIGN OF FAKING', 1]], 1.6, 0.32, B, 3.0, 1.15, -0.9, 0, { bg: '#f4efe0', fg: '#3f6f4a', border: '#3f6f4a' });
mkRug(B, 0, -0.4, 5, 3.4, '#7a2f3a', '#f2c14e'); mkPlant(B, 5.3, 4.2, 1.2); mkHangLamp(B, 0, 4, -1.4, 0.8);
