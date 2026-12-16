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
