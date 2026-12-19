// ---------- world: Rudolph (1939) ----------
setStreet(0, 0, { seed: 22, names: ['MONTGOMERY WARD', 'TOYS', 'BAKERY', 'GIFTS', 'DINER', 'SHOES'] });
setCourt(60, 0, { arms: 'W', wood: '#5a3a24' });            // the store's office
setPress(120, 0, { paper: 'RUDOLPH' });
setMountain(180, 0, { flag: '#c8242c' });
setStreet(240, 0, { seed: 23, night: true, names: ['HOME', 'BOOKS', 'CAFE', 'TAILOR'] });
xmasTree(world, 4.2, -3.2, 2.8, 0.15); xmasLights(world, [-9, 3.6, -4.1], [9, 3.6, -4.1], 30); wreath(world, -2, 2.4, -4.15);
xmasTree(world, 64.8, -4.6, 2.4); giftPile(world, 64.4, -3.9, 4);
wreath(world, 238, 2.4, -4.15); xmasTree(world, 244.2, -3.2, 2.4, 0.15);
// the reindeer on the snow: Rudolph and two others
const rud = reindeer(world, 179.5, 1.5, 1.0, true); obj('rudolph', rud);
for (const [x, z] of [[177.4, 0.2], [177.2, 2.6]]) reindeer(world, x, z, 0.95, false);
// a sleigh behind them
const sl = new THREE.Group(); sl.position.set(174.6, 0, 1.5); world.add(sl); add(box(1.6, 0.6, 1.0), XM.red, 0, 0.6, 0, sl); add(box(0.4, 1.0, 1.0), XM.red, -0.7, 0.9, 0, sl);
for (const s of [-1, 1]) add(box(2.0, 0.06, 0.06), XM.gold, 0.1, 0.15, s * 0.45, sl); giftPile(world, 174.4, 1.5, 3, 0.9);
