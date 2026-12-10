// ---------- world: the Great Moon Hoax (1835). A = The Sun's office, New York (x 0), with a giant "telescope lens" in its back wall
// that looks onto B = the imagined Moon (z -40); C = the Cape of Good Hope (x 200), reached by cuts ----------
const MZ = -40, CX = 200;
const MM = { office: texM(P.plaster(19, 30), 4, 3, '#f0e2c8'), moon: texM(P.plaster(23, 120), 10, 10, '#a8c890'), cape: texM(P.plaster(24, 70), 10, 10, '#c8b878'), rockP: C('#8a7aa8') };
const paper = (lines, bg = '#f4efe0') => ({ bg, fg: '#2b211c', border: '#2b211c' });

// ================= A: The Sun's office =================
const A = grp(0, 0);
add(tbox(14, 0.1, 10, 1), M.parquet, 0, -0.05, 0, A, { cast: false });
const hole = [-1.7, 1.7, 0.4, 3.8]; // x0 x1 y0 y1 of the lens opening in the back wall
add(box(7 + hole[0], 4.6, 0.2), MM.office, (-7 + hole[0]) / 2, 2.3, -5, A); add(box(7 - hole[1], 4.6, 0.2), MM.office, (7 + hole[1]) / 2, 2.3, -5, A);
add(box(hole[1] - hole[0], hole[2], 0.2), MM.office, 0, hole[2] / 2, -5, A); add(box(hole[1] - hole[0], 4.6 - hole[3], 0.2), MM.office, 0, (4.6 + hole[3]) / 2, -5, A);
const lensRing = add(new THREE.TorusGeometry(1.75, 0.16, 10, 40), M.brass, 0, 2.1, -4.9, A); add(new THREE.TorusGeometry(1.95, 0.06, 8, 40), M.woodDark, 0, 2.1, -4.92, A);
for (const s of [-1, 1]) { add(box(0.2, 4.6, 10), MM.office, s * 7, 2.3, 0, A); }
add(box(14, 0.5, 0.1), M.woodDark, 0, 0.25, -4.88, A, { cast: false }); add(box(0.1, 0.5, 10), M.woodDark, -6.88, 0.25, 0, A, { cast: false }); add(box(0.1, 0.5, 10), M.woodDark, 6.88, 0.25, 0, A, { cast: false });
mkBeams(A, 14, 10, 4.6, 4);
sign([['THE SUN', 1], ['ONE CENT · NEW YORK 1835', 0.45]], 3.4, 0.9, A, 0, 4.15, -4.85, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
// giant telescope on a stand, aimed at the lens
const tel = new THREE.Group(); tel.position.set(-2.4, 1.3, -2.6); tel.rotation.set(0, 0.45, 0.32); A.add(tel);
const tubeM = add(cyl(0.22, 0.3, 3.4, 16), M.brass, 0, 0, 0, tel); tubeM.rotation.z = Math.PI / 2; add(cyl(0.31, 0.31, 0.12, 16), M.iron, -1.7, 0, 0, tel).rotation.z = Math.PI / 2; add(cyl(0.24, 0.24, 0.1, 16), M.iron, 1.7, 0, 0, tel).rotation.z = Math.PI / 2;
for (const s of [-1, 1]) add(box(0.06, 1.4, 0.06), M.woodDark, -2.4 + s * 0.3, 0.7, -2.6, A).rotation.z = s * 0.2;
// headline boards (story picks which one shows)
const HEAD = [[['GREAT', 0.6], ['ASTRONOMICAL', 0.8], ['DISCOVERIES', 0.8]], [['MEN WITH WINGS', 0.9], ['ON THE MOON!', 1]], [['IT WAS', 0.8], ['A HOAX', 1]]];
HEAD.forEach((l, i) => obj('head' + i, sign(l, 2.4, 1.5, A, -6.85, 2.5, -2.4, Math.PI / 2, paper())));
// the man-bat poster
mkFrame(A, -6.84, 2.6, 1.6, Math.PI / 2, 1.8, 2.2, (g, W, H) => { g.fillStyle = '#26304d'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(W * 0.75, H * 0.2, W * 0.12, 0, 7); g.fill();
  g.fillStyle = '#5a3a4a'; for (const [x, y, s] of [[0.3, 0.45, 1], [0.6, 0.62, 0.7]]) { g.beginPath(); g.moveTo(W * x, H * y); g.lineTo(W * (x - 0.25 * s), H * (y - 0.12 * s)); g.lineTo(W * (x - 0.18 * s), H * (y + 0.06 * s)); g.lineTo(W * x, H * (y + 0.03));
    g.lineTo(W * (x + 0.18 * s), H * (y + 0.06 * s)); g.lineTo(W * (x + 0.25 * s), H * (y - 0.12 * s)); g.fill(); g.fillStyle = '#f4f0e8'; g.beginPath(); g.arc(W * x, H * (y - 0.03 * s), W * 0.05 * s, 0, 7); g.fill(); g.fillStyle = '#5a3a4a'; }
  g.fillStyle = '#2f7f3f'; g.fillRect(0, H * 0.82, W, H); }, '#c8a02a');
// Herschel's portrait (painting) and his letter
mkFrame(A, 6.84, 2.6, -2.4, -Math.PI / 2, 1.3, 1.7, (g, W, H) => { g.fillStyle = '#6a7a5a'; g.fillRect(0, 0, W, H); g.fillStyle = '#2b211c'; g.beginPath(); g.ellipse(W / 2, H * 0.95, W * 0.4, H * 0.32, 0, 0, 7); g.fill();
  g.fillStyle = '#f4f0e8'; g.beginPath(); g.ellipse(W / 2, H * 0.42, W * 0.24, H * 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#3a2418'; g.beginPath(); g.ellipse(W / 2, H * 0.27, W * 0.25, H * 0.08, 0, 0, 7); g.fill(); }, '#c8a02a');
sign([['SIR JOHN HERSCHEL', 1]], 1.5, 0.3, A, 6.85, 1.55, -2.4, -Math.PI / 2, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
const letter = obj('letter', sign([['"PESTERED FROM', 0.7], ['ALL QUARTERS"', 0.7], ['— J. HERSCHEL', 0.5]], 1.7, 1.1, A, 6.85, 2.5, 0.6, -Math.PI / 2, paper('', '#f7f0dc'))); letter.scale.setScalar(0.001);
// printing press + flying sheets
const PR = [4.6, -3.4]; add(box(1.2, 1.0, 0.9), M.woodDark, PR[0], 0.5, PR[1], A); for (const s of [-1, 1]) add(box(0.12, 2.1, 0.12), M.iron, PR[0] + s * 0.55, 1.45, PR[1], A); add(box(1.25, 0.14, 0.3), M.iron, PR[0], 2.5, PR[1], A);
obj('platen', add(box(0.9, 0.12, 0.7), M.ironLight, PR[0], 1.45, PR[1], A)); add(box(0.8, 0.02, 0.6), M.cream, PR[0], 1.01, PR[1], A, { cast: false });
const sheet = () => { const [c, g] = mkCanvas(256, 340); g.fillStyle = '#f4efe0'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#2b211c'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.fillText('THE SUN', 128, 50); g.fillRect(16, 62, 224, 4);
  g.font = 'bold 26px Georgia'; g.fillText('MOON MEN!', 128, 104); g.fillStyle = '#5a3a4a'; g.beginPath(); g.moveTo(128, 150); g.lineTo(60, 130); g.lineTo(80, 180); g.lineTo(128, 170); g.lineTo(176, 180); g.lineTo(196, 130); g.fill();
  g.fillStyle = '#8a8a8a'; for (let k = 0; k < 6; k++) g.fillRect(24, 210 + k * 18, 208, 6); return ctex(c); };
const SHEET = sheet(); for (let i = 0; i < 10; i++) obj('sh' + i, add(new THREE.PlaneGeometry(0.42, 0.56), toon({ map: SHEET, side: THREE.DoubleSide }), PR[0], -10, PR[1], A, { cast: false }));
// stacks of rival papers + the sales chart
for (let i = 0; i < 4; i++) { const t = add(box(0.6, 0.5 + i * 0.15, 0.45), C(['#f4efe0', '#e8e0c8', '#f0e8d0', '#ece4cc'][i]), 2.2 + i * 0.7, 0.25 + i * 0.075, -4.3, A); }
const RIVALS = obj('rivals', sign([['THE MOON STORY', 0.8], ['— REPRINTED —', 0.6]], 2.4, 0.7, A, 3.2, 2.0, -4.85, 0, { bg: '#b5243a', fg: '#fff4d8', border: '#2b211c' })); RIVALS.scale.setScalar(0.001);
const chart = new THREE.Group(); chart.position.set(6.85, 0, 1.0); A.add(chart); add(box(0.05, 1.6, 1.6), C('#f4efe0'), 0, 3.0 - 0.8, 0.0, chart);
for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.position.set(-0.04, 1.5, -0.55 + i * 0.37); chart.add(b); add(box(0.04, 1, 0.26), C('#3f8f4f'), 0, 0.5, 0, b); b.scale.y = 0.001; obj('bar' + i, b); }
chart.visible = true; obj('chart', chart);
// Locke's desk
mkTable(A, -4.4, 1.4, 1.8, 0.9, 0.78, M.woodDark); mkPapers(A, -4.6, 0.8, 1.4, 8, 31); mkCandle(A, -3.8, 0.8, 1.2); mkChair(A, -4.4, 2.2, Math.PI, M.woodDark, M.velvet);
sign([['R. A. LOCKE · REPORTER', 1]], 1.6, 0.28, A, -4.4, 0.55, 1.88, 0, { bg: '#f4efe0', fg: '#2b211c', border: '#2b211c' });
mkHangLamp(A, 0, 4.6, 0, 1.0); mkHangLamp(A, -4, 4.6, 0, 1.0); mkHangLamp(A, 4, 4.6, 0, 1.0); mkCrate(A, 6.2, -4.2, 0.7); mkBarrel(A, 5.6, 4.2);
// today: a giant phone with scrolling headlines
const phone = new THREE.Group(); phone.position.set(0, 0, 0.6); A.add(phone); obj('phone', phone);
add(box(1.3, 2.5, 0.12), M.black, 0, 1.25 + 0.2, 0, phone); const scr = new THREE.Group(); scr.position.set(0, 1.45, 0.065); phone.add(scr);
const hcard = (t1, t2, col) => { const [c, g] = mkCanvas(512, 300); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 300); g.fillStyle = col; g.fillRect(0, 0, 512, 120); g.fillStyle = '#ffffff'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText(t1, 256, 78);
  g.fillStyle = '#2b211c'; g.font = 'bold 34px Arial'; g.fillText(t2, 256, 190); g.fillStyle = '#c8d4e4'; g.fillRect(40, 230, 432, 18); return ctex(c); };
const CARDS = [['SHOCKING!', 'You won\'t believe #3', '#b5243a'], ['BREAKING', 'Bat-men spotted?!', '#e0583a'], ['VIRAL', 'Scientists HATE this', '#7a4fa0'], ['EXPOSED', 'The truth they hide', '#3a6fd1'], ['SHOCKING!', 'Moon people REAL?', '#b5243a']];
CARDS.forEach(([a, b, c], i) => { const m = add(new THREE.PlaneGeometry(1.14, 0.66), toon({ map: hcard(a, b, c) }), 0, 0.75 - i * 0.72, 0, scr, { cast: false }); m.userData.y0 = 0.75 - i * 0.72; });
obj('scroll', scr);
const scrClip = add(box(1.3, 0.2, 0.14), M.black, 0, 2.75, 0, phone); add(box(1.3, 0.2, 0.14), M.black, 0, 0.15, 0, phone);

// ================= B: the Moon of the articles (behind the lens) =================
const B = grp(0, MZ);
mkGround(B, 60, 70, MM.moon); waterPlane(60, 20, 0, 0.04, MZ - 24, world);
for (let i = 0; i < 16; i++) { const r = P.rng(i + 600); mkTree(B, -18 + i * 2.4 + r() * 1.2, -6 - r() * 5, 1.2 + r() * 0.7, r() > 0.5 ? '#2f7f3f' : '#3f9f6a'); }
for (let i = 0; i < 8; i++) { const r = P.rng(i + 650); mkTree(B, -14 + i * 4 + r(), 3 + r() * 6, 1.0 + r() * 0.6, '#4fa06a'); }
for (const [x, z, s] of [[-12, -14, 4], [-5, -16, 5], [6, -15, 4.5], [13, -13, 3.6], [-16, 2, 2.4], [16, 4, 3]]) mkRock(B, x, z, s, '#8a7aa8');
const earth = add(sph(4, 24, 18), C('#4a8ad8'), 20, 26, MZ - 80, world, { cast: false }); add(sph(4.05, 24, 18), new THREE.MeshBasicMaterial({ color: '#7fc06a', transparent: true, opacity: 0.6 }), 20.4, 26.2, MZ - 79.8, world, { cast: false });
const DAYS = ['DAY 1 · FORESTS & SEAS', 'DAY 2 · HERDS', 'DAY 3 · A BLUE UNICORN', 'DAY 4 · MAN-BATS', 'DAY 6 · THE SAPPHIRE TEMPLE'];
DAYS.forEach((t, i) => { const s = obj('day' + i, sign([[t, 1]], 2.8, 0.5, B, [-1.5, 3.5, -3.0, 1.0, 5.5][i], 2.7, [-3.4, -1.0, 2.6, -4.6, -6.5][i], [0.1, -0.3, 0.4, 0, -0.2][i], { bg: '#f4efe0', fg: '#26304d', border: '#2b211c' })); s.scale.setScalar(0.001);
  add(cyl(0.05, 0.05, 2.5, 6), M.wood, [-1.5, 3.5, -3.0, 1.0, 5.5][i], 1.25, [-3.4, -1.0, 2.6, -4.6, -6.5][i] - 0.05, B); });
// sapphire temple
const TP = [5.5, -9.5]; add(cyl(2.6, 2.8, 0.4, 24), C('#d8e4f0'), TP[0], 0.2, TP[1], B);
for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(cyl(0.22, 0.22, 3.2, 10), new THREE.MeshToonMaterial({ color: '#3a6fd1', transparent: true, opacity: 0.85 }), TP[0] + Math.cos(a) * 2.2, 2.0, TP[1] + Math.sin(a) * 2.2, B); }
add(new THREE.ConeGeometry(2.9, 1.8, 24), C('#2f5fb8'), TP[0], 4.5, TP[1], B); add(sph(0.3, 12, 8), C('#f2c14e'), TP[0], 5.5, TP[1], B);

// ================= C: the Cape of Good Hope =================
const Cg = grp(CX, 0);
mkGround(Cg, 60, 40, MM.cape); waterPlane(120, 50, CX, -0.02, 30, world);
const mtn = add(new THREE.CylinderGeometry(9, 13, 7, 7), C('#8a8a7a'), 0, 3.5, -22, Cg); add(new THREE.CylinderGeometry(9.05, 9.05, 0.3, 7), C('#f4f0e8'), 0, 7.1, -22, Cg);
sign([['CAPE OF GOOD HOPE', 1], ['SOUTH AFRICA · 1835', 0.5]], 3.0, 0.8, Cg, -3.2, 2.0, -3.2, 0.3, { bg: '#3f6f4a', fg: '#f4f0e8', border: '#2b211c' }); add(cyl(0.06, 0.06, 2, 6), M.wood, -3.2, 1.0, -3.25, Cg);
sign([['NEW YORK →', 1], ['WEEKS BY SHIP', 0.55]], 1.6, 0.5, Cg, 3.4, 1.6, 1.2, -0.5, { bg: '#c08a52', fg: '#2b211c', border: '#5a3a24' }); add(cyl(0.05, 0.05, 1.6, 6), M.wood, 3.4, 0.8, 1.17, Cg);
mkHut(Cg, -6, -5, 1.2, 0.3); mkTree(Cg, -9, -2, 1.4, '#4f8f3f'); mkTree(Cg, 8, -4, 1.2, '#4f8f3f'); mkBush(Cg, 5, -2, 1.2); mkBush(Cg, -4, 1.5, 1.0); mkRock(Cg, 7, 2.5, 1.2);
// Herschel's big reflector on its wooden frame
const ref = new THREE.Group(); ref.position.set(0, 0, -2); Cg.add(ref);
for (const s of [-1, 1]) add(box(0.15, 4.2, 0.15), M.wood, s * 1.0, 2.1, -0.8, ref).rotation.x = -0.25; add(box(2.3, 0.15, 0.15), M.wood, 0, 4.0, -1.3, ref);
const rt = add(cyl(0.38, 0.38, 4.0, 16), M.woodLight, 0, 1.9, 0.0, ref); rt.rotation.x = -0.9; add(cyl(0.4, 0.4, 0.14, 16), M.brass, 0, 3.15, -1.55, ref).rotation.x = -0.9;
mkTable(Cg, 1.8, -0.6, 1.2, 0.7, 0.78, M.wood); mkPapers(Cg, 1.8, 0.8, -0.6, 5, 41); mkLamp(Cg, 2.2, 0.8, -0.8);
const ship = mkShip(world, CX + 6, 16, 0.9, 0.4, '#5a3a24', '#f3ead6', 2); obj('ship', ship);
const mail = obj('mail', sign([['LETTER', 1]], 0.5, 0.28, Cg, 1.8, 0.95, -0.7, 0, { bg: '#f7f0dc', fg: '#b5243a', border: '#2b211c' }));
anim((W, f) => { ship.rotation.z = 0.03 * Math.sin(f * 0.05); });
