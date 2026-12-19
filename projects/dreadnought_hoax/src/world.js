// ---------- world: the Dreadnought hoax (1910) ----------
// HMS Dreadnought (ship), a London street, the telegraph office and later the newsroom (press), the Admiralty (court)
setShipDeck(0, 0, { hull: '#3a3e44', sail: '#e8e4da', flag: '#c8102e' });
setStreet(60, 0, { seed: 8, names: ['TELEGRAPH', 'TAILOR', 'THEATRE', 'TOBACCO', 'NEWS', 'HATTER'] });
setPress(120, 0, { paper: 'DAILY MIRROR' });
setCourt(180, 0, { arms: 'A', wood: '#3a2e22' });
// 1915: a German submarine that meets the Dreadnought's bow
const sub = new THREE.Group(); sub.position.set(-30, -0.6, 9); world.add(sub);
const subM = toon({ color: '#3a4046' }, { gloss: 0.4, metal: 0.6, rust: 0.4 });
add(cyl(0.7, 0.7, 9, 18), subM, 0, 0, 0, sub).rotation.z = Math.PI / 2; add(sph(0.7, 16, 12), subM, 4.5, 0, 0, sub); add(new THREE.ConeGeometry(0.7, 1.6, 18), subM, -5.3, 0, 0, sub).rotation.z = Math.PI / 2;
add(box(1.6, 1.2, 0.6), subM, 0.6, 0.9, 0, sub); add(cyl(0.05, 0.05, 1.2, 6), M.steelDark, 0.9, 2.0, 0, sub);
obj('sub', sub);
