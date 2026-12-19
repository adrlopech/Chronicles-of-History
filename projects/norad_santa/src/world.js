// ---------- world: NORAD tracks Santa (1955) ----------
setStreet(0, 0, { seed: 21, night: true, names: ['SEARS', 'TOYS', 'DINER', 'HARDWARE', 'GIFTS', 'BAKERY'] });
setCourt(60, 0, { arms: 'C', wood: '#3a3e44' });            // CONAD command center
setPress(120, 0, { paper: 'GAZETTE' });
xmasTree(world, 4.2, -3.2, 2.8, 0.15); wreath(world, -2, 2.4, -4.15); xmasLights(world, [-9, 3.6, -4.1], [9, 3.6, -4.1], 30);
trackingBoard(world, 60, 4.5, -5.7, 5.2, 2.2);
xmasTree(world, 64.8, -4.6, 2.4); giftPile(world, 64.4, -3.9, 4);
for (const [x, z] of [[61.4, 0.55], [58.2, 0.65]]) { add(box(0.24, 0.1, 0.18), C('#1f1a1c'), x, 0.85, z, world); add(box(0.2, 0.05, 0.06), C('#1f1a1c'), x, 0.94, z, world); }
