// ---------- world: the Great Diamond Hoax (1871-72) ----------
// San Francisco street, the bank and Tiffany's (court), the "diamond field" in the Colorado hills (mountain, no snow), the train (station),
// and a New Mexico street at night with a coffin maker's door
setStreet(0, 0, { seed: 11, names: ['BANK OF CALIFORNIA', 'ASSAY OFFICE', 'SALOON', 'GENERAL STORE', 'TELEGRAPH', 'HOTEL'] });
setCourt(60, 0, { arms: '$', wood: '#5a3a24' });
setMountain(120, 0, { flag: '#3a6fd1' });
setStation(180, 0, { name: 'UNION PACIFIC', loco: '#3a2418', car: '#2f4a3a' });
setStreet(240, 0, { seed: 12, night: true, names: ['COFFINS', 'SALOON', 'DRY GOODS', 'BARBER'] });
// rough diamonds and rubies poured onto the counter
const gemsG = new THREE.Group(); gemsG.position.set(61.6, 0.82, 0.6); world.add(gemsG);
const diaM = toon({ color: '#eaf6ff', transparent: true, opacity: 0.92 }, { gloss: 0.95, wear: 0 }), rubyM = toon({ color: '#d63a32' }, { gloss: 0.9, wear: 0 });
const rg = P.rng(77); for (let k = 0; k < 26; k++) { const m = add(new THREE.OctahedronGeometry(0.03 + rg() * 0.025), k % 4 ? diaM : rubyM, (rg() - 0.5) * 0.5, 0.02, (rg() - 0.5) * 0.3, gemsG, { cast: false }); m.rotation.set(rg() * 3, rg() * 3, 0); }
const bag = add(sph(0.12, 12, 10), C('#8a5a32'), -0.35, 0.1, 0.1, gemsG); bag.scale.set(1, 0.8, 1);
obj('gems', gemsG);
// gems glinting in the dirt of the "field"
const fieldG = new THREE.Group(); fieldG.position.set(120, 0, -1.2); world.add(fieldG);
for (let k = 0; k < 18; k++) add(new THREE.OctahedronGeometry(0.035), k % 3 ? diaM : rubyM, (rg() - 0.5) * 2.4, 0.02, (rg() - 0.5) * 1.6, fieldG, { cast: false });
obj('field', fieldG);
// the coffin maker's work in New Mexico
const coffin = new THREE.Group(); coffin.position.set(241.6, 0.15, -2.2); world.add(coffin);
const cs = new THREE.Shape(); cs.moveTo(-0.25, -0.95); cs.lineTo(0.25, -0.95); cs.lineTo(0.34, 0.45); cs.lineTo(0.2, 0.95); cs.lineTo(-0.2, 0.95); cs.lineTo(-0.34, 0.45); cs.lineTo(-0.25, -0.95);
const cf = add(new THREE.ExtrudeGeometry(cs, { depth: 0.32, bevelEnabled: false }), M.wood, 0, 0, 0, coffin); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.32;
obj('coffin', coffin);
