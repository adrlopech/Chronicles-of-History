// ---------- world: The Captain of Köpenick (1906) ----------
// Berlin street, a prison, a shooting range (camp), Köpenick station, city hall (court), the Kaiser's hall (throne) reused as the wax museum
setStreet(0, 0, { seed: 3, names: ['TRÖDLER', 'UNIFORMEN', 'BÄCKEREI', 'SCHUHE', 'APOTHEKE', 'ZEITUNG'] });
setPrison(60, 0, {});
setCamp(120, 0, { flag: '#1c1a1e', flag2: '#f3ead6' });   // the Prussian black and white
setStation(180, 0, { name: 'KÖPENICK', loco: '#1c1a1e', car: '#2f4a3a' });
setCourt(240, 0, { arms: 'K', wood: '#5a3a24' });
setThrone(300, 0, { banner: ['#1c1a1e', '#e5c158'], carpet: '#2f4a7a', arms: 'W' });
// city treasury: an iron cash box on the counsel table
const cashbox = new THREE.Group(); cashbox.position.set(241.2, 0.82, 0.55); world.add(cashbox); obj('cashbox', cashbox);
add(box(0.5, 0.3, 0.34), M.iron, 0, 0.15, 0, cashbox); add(box(0.52, 0.06, 0.36), M.brass, 0, 0.31, 0, cashbox); add(box(0.08, 0.1, 0.02), M.brass, 0, 0.18, 0.18, cashbox);
// wax museum plinth in the hall
add(box(1.4, 0.5, 1.4), C('#e8dcc4'), 300, 0.25, 1.0, world); sign([['THE CAPTAIN', 1], ['OF KÖPENICK', 0.7]], 1.3, 0.4, world, 300, 0.25, 1.72, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
add(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), M.brass, 298.9, 0.45, 2.1, world); add(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), M.brass, 301.1, 0.45, 2.1, world);
