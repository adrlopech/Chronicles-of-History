// ---------- world: Alves Reis and the Bank of Portugal notes (1924-25) ----------
// Waterlow's print works (press), the Bank and the courts (court), Lisbon / Porto street, London station, prison
setPress(0, 0, { paper: 'O SÉCULO' });
setCourt(60, 0, { arms: 'P', wood: '#4a2c1a' });
setStreet(120, 0, { seed: 6, names: ['BANCO', 'CAMBIO', 'PADARIA', 'CAFÉ', 'ALFAIATE', 'JORNAIS'] });
setStation(180, 0, { name: 'LONDON', loco: '#2f3a5a', car: '#5a2a24' });
setPrison(240, 0, {});
const noteTex = (() => { const [c, g] = mkCanvas(512, 256); g.fillStyle = '#d8e6d0'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#2f5a3a'; g.lineWidth = 10; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = '#9ab89a'; g.beginPath(); g.arc(256, 135, 48, 0, 7); g.fill();
  g.fillStyle = '#2f5a3a'; g.font = 'bold 64px Georgia'; g.textAlign = 'center'; g.fillText('500', 110, 150); g.fillText('500', 402, 150); g.font = 'bold 30px Georgia'; g.fillText('ESCUDOS', 256, 70);
  g.font = 'bold 26px Georgia'; g.fillStyle = '#b5243a'; g.fillText('Nº 1C 01458', 256, 222); return ctex(c); })();
const noteM = toon({ map: noteTex, side: THREE.DoubleSide });
// the growing pile of notes at the press
const pile = new THREE.Group(); pile.position.set(-1.0, 0, 1.2); world.add(pile);
for (let k = 0; k < 14; k++) { const m = add(box(0.6, 0.06, 0.3), noteM, (k % 3) * 0.05, 0.03 + k * 0.06, (k % 2) * 0.04, pile); m.rotation.y = (k % 4) * 0.05; }
obj('pile', pile);
// two twin notes on the bank's table, and a big pair that pops up when the inspectors find them
for (const [n, dx] of [['twinA', -0.35], ['twinB', 0.35]]) { const t = new THREE.Group(); t.position.set(61.6 + dx, 0.83, 0.55); world.add(t);
  add(new THREE.PlaneGeometry(0.6, 0.3), noteM, 0, 0.002, 0, t, { cast: false }).rotation.x = -Math.PI / 2; obj(n, t); }
const bigTwin = new THREE.Group(); bigTwin.position.set(60, 3.0, 0.5); world.add(bigTwin);
for (const dy of [0.45, -0.45]) add(new THREE.PlaneGeometry(1.6, 0.8), noteM, 0, dy, 0, bigTwin, { cast: false });
obj('bigTwin', bigTwin);
