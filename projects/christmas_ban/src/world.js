// ---------- world: England bans Christmas (1647) ----------
setCourt(0, 0, { arms: 'P', wood: '#3a2e22' });            // Parliament
setMarket(60, 0, { seed: 51 });
setStreet(120, 0, { seed: 52, names: ['INN', 'BAKER', 'CHANDLER', 'SMITH', 'TAILOR', 'CORDWAINER'] });   // Canterbury
setCastle(180, 0, { banner: ['#c8242c', '#e6c25a'] });     // Canterbury's walls and gate
setShipDeck(240, 0, {});
setStreet(300, 0, { seed: 53, night: true, names: ['MEETING HOUSE', 'COOPER', 'SMITH', 'MILLER'] });   // Boston
setThrone(360, 0, { banner: ['#c8242c', '#e6c25a'], carpet: '#7a1f2a', arms: 'C' });
for (const x of [116, 119, 123.2, 126]) wreath(world, x, 2.4, -4.15);
xmasTree(world, 124.6, -3.2, 2.6, 0.15); xmasLights(world, [111, 3.6, -4.1], [129, 3.6, -4.1], 28);
xmasTree(world, 364.4, -4.0, 2.6); giftPile(world, 363.8, -3.2, 4);
