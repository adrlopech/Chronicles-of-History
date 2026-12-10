// ---------- world: Clever Hans (1904). A = Berlin courtyard (x 0), B = Pfungst's test stable (x 100), C = today's lab (x 200) ----------
const BX = 100, CX = 200;
const MC = { cobble: texM(P.stone(37, 30, 10, 62, 64, 64), 12, 9, '#d8ccb4'), hay: texM(P.planks(45), 1, 1, '#e8c860'), straw: texM(P.planks(46), 6, 6, '#e6c878'),
  stable: texM(P.planks(47), 4, 2, '#c08a52'), lab: texM(P.plaster(15, 10), 4, 3, '#eef2f6') };
// a chalkboard face (canvas) used for the questions
const board = (G, name, lines, x, y, z, ry = 0, w = 1.5, h = 1.0) => { const s = obj(name, sign(lines, w, h, G, x, y, z, ry, { bg: '#2f4a3a', fg: '#f4f0e8', border: '#8a5a32' })); return s; };
const bars = (G, name, x, y, z, col) => { const g = new THREE.Group(); g.position.set(x, y, z); G.add(g); add(box(0.5, 1, 0.08), C(col), 0, 0.5, 0, g); g.scale.set(1, 0.001, 1); obj(name, g); return g; };

// ================= A: Berlin courtyard =================
const A = grp(0, 0);
mkGround(A, 44, 34, MC.cobble);
for (const [x, z, w, h, col, ry] of [[-9, -9, 8, 7, M.brick, 0], [0, -10, 9, 8, M.plaster, 0], [9, -9, 8, 7, M.brickDark, 0], [-13, -2, 8, 7, M.brick, Math.PI / 2], [13, -2, 8, 7, M.plaster, -Math.PI / 2]]) {
  const b = add(box(w, h, 1), col, x, h / 2, z, A); b.rotation.y = ry;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const lx = (i - 1) * w * 0.3, ly = 2.2 + k * 2.4, c = Math.cos(ry), s = Math.sin(ry);
    windowPane(1.0, 1.4, A, x + lx * c + 0.52 * s, ly, z - lx * s + 0.52 * c, ry, false, M.woodDark); } }
sign([['BERLIN · 1904', 1]], 2.6, 0.55, A, 0, 4.2, -9.45, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
sign([['DER KLUGE HANS', 1], ['THE CLEVER HORSE', 0.5]], 2.2, 0.7, A, -5.2, 2.5, -3.6, 0.3, { bg: '#f3ead6', fg: '#b5243a', border: '#2b211c' });
// newspaper kiosk
const K0 = [-5.2, -3.4]; add(cyl(0.6, 0.6, 2.2, 14), C('#3f6f4a'), K0[0], 1.1, K0[1] - 0.6, A); add(cyl(0.75, 0.2, 0.5, 14), C('#26304d'), K0[0], 2.45, K0[1] - 0.6, A);
const papers = obj('papers', new THREE.Group()); A.add(papers);
for (let i = 0; i < 5; i++) { const [c, g] = mkCanvas(256, 340); g.fillStyle = '#f4efe0'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#2b211c'; g.font = 'bold 30px Georgia'; g.textAlign = 'center';
  g.fillText('BERLINER', 128, 44); g.fillRect(16, 56, 224, 4); g.font = 'bold 40px Georgia'; g.fillText('DER KLUGE', 128, 110); g.fillText('HANS!', 128, 156);
  g.fillStyle = '#7a4a2a'; g.beginPath(); g.ellipse(128, 240, 70, 46, 0, 0, 7); g.fill(); for (let k = 0; k < 4; k++) { g.fillStyle = '#8a8a8a'; g.fillRect(24, 290 + k * 10, 208, 4); }
  const m = add(new THREE.PlaneGeometry(0.42, 0.56), toon({ map: ctex(c), side: THREE.DoubleSide }), K0[0] - 0.8 + i * 0.4, 1.2 + (i % 2) * 0.15, K0[1] + 0.05, papers, { cast: false }); m.rotation.y = 0.3; }
// arena: fence behind, rope posts, the chalkboard on an easel
mkFence(A, -6, 6, -4.4); mkRopePosts(A, [[-4.5, -3.4], [-1.5, -3.6], [1.5, -3.6], [4.5, -3.4]]);
const EASEL = [2.9, -2.0]; for (const s of [-1, 1]) add(box(0.06, 2.2, 0.06), M.wood, EASEL[0] + s * 0.55, 1.1, EASEL[1] - 0.1, A).rotation.z = s * 0.08;
const BQ = [['3 + 2 = ?', 1]], BOARDS = [BQ, [['12 ÷ 4 = ?', 1]], [['WHAT TIME?', 0.8], ['3:15', 1]], [['SPELL IT', 0.7], ['H · A · N · S', 1]]];
BOARDS.forEach((l, i) => board(A, 'board' + i, l, EASEL[0], 1.55, EASEL[1], -0.25));
add(box(1.3, 0.05, 0.15), M.wood, EASEL[0], 1.0, EASEL[1] + 0.02, A).rotation.y = -0.25;
// the commission's table and report
mkTable(A, -3.4, 0.6, 2.2, 0.9, 0.78, M.woodDark, C('#26304d')); mkPapers(A, -3.6, 0.8, 0.5, 6, 11); mkChair(A, -3.4, 1.4, Math.PI, M.woodDark, M.velvet);
const report = obj('report', sign([['SEPTEMBER 1904', 0.6], ['NO TRICK', 1]], 1.7, 0.8, A, -3.4, 1.9, 0.0, 0.2, { bg: '#f4efe0', fg: '#b5243a', border: '#b5243a' })); report.scale.setScalar(0.001);
const qmark = obj('qmark', sign([['?', 1]], 0.5, 0.5, A, -3.4, 2.4, 0.4, 0, { bg: '#f2c14e', fg: '#2b211c', border: '#2b211c' })); qmark.scale.setScalar(0.001);
mkBunting(A, V3(-7, 3.6, -4.6), V3(7, 3.6, -4.6), 16); mkTree(A, -8.5, -5.5, 1.4); mkTree(A, 8.5, -5.5, 1.3); mkBarrel(A, 6.2, -3.8); mkBench(A, 5.6, 0.8, 1.8, -0.4); mkCrate(A, -7.2, -3.8, 0.7);
const hay = (G, x, z, s = 1, y = 0) => add(box(1.1 * s, 0.55 * s, 0.7 * s), MC.hay, x, y + 0.275 * s, z, G);
hay(A, 6.3, -2.6); hay(A, 6.0, -2.0, 0.9, 0.55);

// ================= B: the test stable =================
const B = grp(BX, 0);
mkRoom(B, { w: 12, d: 9, h: 4.4, floor: MC.straw, wall: MC.stable, skirt: M.woodDark }); mkBeams(B, 12, 9, 4.4, 5);
sign([['THE TEST', 1], ['WHO KNOWS THE ANSWER?', 0.5]], 2.6, 0.8, B, -2.8, 3.6, -4.38, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
// results chart: questioner knows / doesn't know
add(box(2.6, 2.0, 0.06), C('#f4efe0'), -2.8, 1.9, -4.4, B); add(box(2.4, 0.03, 0.08), C('#2b211c'), -2.8, 1.0, -4.34, B);
bars(B, 'bar1', -3.4, 1.0, -4.33, '#3f8f4f'); bars(B, 'bar2', -2.2, 1.0, -4.33, '#b5243a');
const lbl1 = obj('lbl1', sign([['89%', 1]], 0.6, 0.3, B, -3.4, 2.65, -4.3, 0, { bg: '#3f8f4f', fg: '#ffffff', border: '#2b211c' })); lbl1.scale.setScalar(0.001);
const lbl2 = obj('lbl2', sign([['6%', 1]], 0.6, 0.3, B, -2.2, 1.45, -4.3, 0, { bg: '#b5243a', fg: '#ffffff', border: '#2b211c' })); lbl2.scale.setScalar(0.001);
sign([['KNOWS', 1]], 0.7, 0.2, B, -3.4, 0.85, -4.32, 0, { bg: '#f4efe0', fg: '#2b211c', border: '#f4efe0' }); sign([["DOESN'T", 1]], 0.7, 0.2, B, -2.2, 0.85, -4.32, 0, { bg: '#f4efe0', fg: '#2b211c', border: '#f4efe0' });
const warm = obj('warm', sign([['WARMER!', 1]], 1.4, 0.45, B, 3.6, 2.6, -1.5, -0.4, { bg: '#e0583a', fg: '#fff4d8', border: '#2b211c' })); warm.scale.setScalar(0.001);
const cold = obj('cold', sign([['COLDER…', 1]], 1.4, 0.45, B, 3.6, 2.6, -1.5, -0.4, { bg: '#3a6fd1', fg: '#f4f0e8', border: '#2b211c' })); cold.scale.setScalar(0.001);
const best = obj('best', sign([['BEST PLAYER', 0.7], ['IN EUROPE', 1]], 1.8, 0.7, B, 0.2, 3.0, -2.6, 0, { bg: '#f2c14e', fg: '#26304d', border: '#26304d' })); best.scale.setScalar(0.001);
for (const [x, z, s, y] of [[-5.2, -3.8, 1, 0], [-4.2, -3.9, 1, 0], [-4.7, -3.8, 0.9, 0.55], [5.0, -3.6, 1, 0], [5.1, 2.8, 1, 0], [4.6, 3.3, 0.9, 0.55]]) hay(B, x, z, s, y);
for (const x of [-5.9, 5.9]) { add(box(0.1, 1.3, 3.6), M.woodDark, x - Math.sign(x) * 0.0, 0.65, 0.5, B); }
mkFence(B, 1.2, 5.6, -2.8); mkBarrel(B, 5.3, -0.6); mkHangLamp(B, 0, 4.4, -1, 1.2); mkHangLamp(B, -3, 4.4, -1, 1.2); mkLamp(B, 4.2, 0.0, -3.9);
mkWindow(B, 2.6, 2.6, -4.4, 0, 1.4, 1.2); mkDoor(B, -5.96, 1.4, Math.PI / 2, '#6a3f24', 1.4, 2.6);
const tapRing = obj('tapRing', new THREE.Group()); B.add(tapRing);

// ================= C: today's lab =================
const Cg = grp(CX, 0);
mkRoom(Cg, { w: 11, d: 8, h: 3.8, floor: M.labFloor, wall: MC.lab, skirt: M.steelDark });
sign([['BLIND TEST', 1], ['NO FACES ALLOWED', 0.5]], 2.6, 0.7, Cg, -2.2, 3.1, -3.88, 0, { bg: '#26304d', fg: '#7fd8ff', border: '#7fd8ff' });
// the screen between questioner and subject
add(box(0.08, 2.4, 3.6), C('#5a6a8a'), 0.2, 1.2, -1.0, Cg); add(box(0.12, 0.08, 3.7), M.steel, 0.2, 2.42, -1.0, Cg); for (const z of [-2.8, 0.8]) add(box(0.5, 0.06, 0.5), M.steel, 0.2, 0.03, z, Cg);
mkTable(Cg, -2.2, -2.4, 2.4, 1.0, 0.8, M.white); mkTable(Cg, 3.0, -2.6, 1.8, 0.9, 0.8, M.white);
// laptop with an "AI" chat
const lap = new THREE.Group(); lap.position.set(-1.8, 0.82, -2.4); Cg.add(lap); add(box(0.6, 0.03, 0.4), M.steelDark, 0, 0.015, 0, lap);
{ const [c, g] = mkCanvas(512, 320); g.fillStyle = '#10182a'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#7fd8ff'; g.font = 'bold 64px Arial'; g.textAlign = 'center'; g.fillText('AI', 256, 110);
  g.fillStyle = '#2f5f9a'; g.fillRect(40, 150, 300, 44); g.fillStyle = '#3f8f4f'; g.fillRect(170, 220, 300, 44); g.fillStyle = '#f4f0e8'; g.font = '28px Arial'; g.textAlign = 'left'; g.fillText('3 + 2 = ?', 56, 182); g.fillText('5', 190, 252);
  const scr = add(new THREE.PlaneGeometry(0.58, 0.36), toon({ map: ctex(c) }), 0, 0.2, -0.19, lap, { cast: false }); scr.rotation.x = -0.25; }
mkShelf(Cg, 3.8, 1.6, -3.85, 2.2, 0, 2, 5); mkPlant(Cg, -4.8, -3.2, 1.2); mkLamp(Cg, 3.4, 0.82, -2.8, '#7fd8ff'); mkPapers(Cg, -2.8, 0.82, -2.3, 5, 12);
const carrot = add(cyl(0.05, 0.01, 0.3, 8), C('#e0783a'), 3.0, 0.88, -2.4, Cg); carrot.rotation.z = Math.PI / 2;
mkFrame(Cg, 4.6, 2.3, -3.86, 0, 1.2, 0.9, (g, W, H) => { g.fillStyle = '#f4efe0'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a4a2a'; g.beginPath(); g.ellipse(W / 2, H * 0.55, W * 0.3, H * 0.22, 0, 0, 7); g.fill();
  g.fillStyle = '#2b211c'; g.font = `bold ${H * 0.14}px Georgia`; g.textAlign = 'center'; g.fillText('HANS · 1904', W / 2, H * 0.2); }, '#26304d');
