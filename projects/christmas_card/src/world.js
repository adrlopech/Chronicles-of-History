// ---------- world: the first Christmas card (1843) ----------
setCourt(0, 0, { arms: 'P', wood: '#5a3a24' });             // Henry Cole's office, later the auction room
setStreet(60, 0, { seed: 41, names: ['POST OFFICE', 'STATIONER', 'TAILOR', 'GROCER', 'BOOKS', 'TEA'] });
setPress(120, 0, { paper: 'CHRISTMAS' });
setMarket(180, 0, { seed: 42 });
xmasTree(world, 4.8, -4.6, 2.2); xmasLights(world, [51, 3.6, -4.1], [69, 3.6, -4.1], 26); wreath(world, 58, 2.4, -4.15);
const cardTex = (() => { const [c, g] = mkCanvas(512, 320); g.fillStyle = '#f3e6c4'; g.fillRect(0, 0, 512, 320); g.strokeStyle = '#6a4128'; g.lineWidth = 8; g.strokeRect(6, 6, 500, 308);
  for (const [x, w] of [[14, 120], [378, 120]]) { g.fillStyle = '#d9c8a0'; g.fillRect(x, 20, w, 230); }
  g.fillStyle = '#c9b48a'; g.fillRect(146, 20, 220, 230); g.fillStyle = '#6a4128';
  for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(170 + k * 34, 140, 13, 0, 7); g.fill(); g.fillRect(162 + k * 34, 156, 16, 50); }
  for (const x of [40, 80, 410, 450]) { g.beginPath(); g.arc(x, 120, 11, 0, 7); g.fill(); g.fillRect(33 + 0 * x, 0, 0, 0); g.fillRect(x - 7, 133, 14, 40); }
  g.fillStyle = '#8a1a1a'; g.font = 'italic bold 22px Georgia'; g.textAlign = 'center'; g.fillText('A Merry Christmas and A Happy New Year to You', 256, 290); return ctex(c); })();
const card = new THREE.Group(); card.position.set(1.6, 1.6, 0.55); world.add(card);
add(new THREE.PlaneGeometry(1.4, 0.875), toon({ map: cardTex, side: THREE.DoubleSide }), 0, 0, 0, card, { cast: false }); obj('card', card);
const easel = new THREE.Group(); easel.position.set(-0.6, 0, -2.2); world.add(easel);
for (const s of [-1, 1]) add(cyl(0.03, 0.03, 2.0, 5), M.woodDark, s * 0.4, 1.0, 0, easel).rotation.z = s * 0.12;
add(new THREE.PlaneGeometry(1.2, 0.75), toon({ map: cardTex, side: THREE.DoubleSide }), 0, 1.6, 0.06, easel, { cast: false }); obj('easel', easel);
const letters = new THREE.Group(); letters.position.set(1.6, 0.82, 0.6); world.add(letters); const rl = P.rng(43);
for (let k = 0; k < 40; k++) { const m = add(box(0.24, 0.01, 0.16), C(k % 3 ? '#f3ead6' : '#e8dcc0'), (rl() - 0.5) * 1.6, k * 0.012, (rl() - 0.5) * 0.6, letters, { cast: false }); m.rotation.y = rl() * 3; }
obj('letters', letters);
