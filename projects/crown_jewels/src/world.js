// ---------- world: Thomas Blood and the Crown Jewels (1671) ----------
// the Tower (castle), the Jewel House (prison: the regalia sit behind the bars of a cell), Whitehall (throne)
setCastle(0, 0, { banner: ['#9a1f2a', '#e6c25a'] });
setPrison(60, 0, {});
setThrone(120, 0, { banner: ['#9a1f2a', '#e6c25a'], carpet: '#7a1f2a', arms: 'C' });
const GOLD = toon({ color: '#e0b040' }, { gloss: 0.75, metal: 1, wear: 0.4 }), RUBY = glow('#d63a32', '#a01a12', 0.6), VEL = C('#6a1a2a');
// the jewel table inside the middle cell
mkTable(world, 60.2, -3.0, 1.6, 0.8, 0.8, M.woodDark, VEL);
const mkCrown = (name, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  add(cyl(0.16, 0.18, 0.12, 20), GOLD, 0, 0.06, 0, g); add(sph(0.15, 16, 10), C('#7a1f2a'), 0, 0.16, 0, g).scale.y = 0.7;
  for (let k = 0; k < 4; k++) { const arc = add(new THREE.TorusGeometry(0.16, 0.018, 6, 16, Math.PI), GOLD, 0, 0.1, 0, g); arc.rotation.set(0, k * Math.PI / 2, 0); }
  add(sph(0.035, 10, 8), GOLD, 0, 0.29, 0, g); add(box(0.015, 0.08, 0.015), GOLD, 0, 0.34, 0, g);
  for (let k = 0; k < 6; k++) add(sph(0.02, 8, 6), RUBY, Math.cos(k) * 0.17, 0.06, Math.sin(k) * 0.17, g, { cast: false });
  obj(name, g); return g; };
mkCrown('crown', 60.0, 0.87, -3.0); mkCrown('crown2', 0.6, 0.02, -1.0);
const orb = new THREE.Group(); orb.position.set(60.55, 0.95, -3.0); world.add(orb);
add(sph(0.08, 16, 12), GOLD, 0, 0, 0, orb); add(box(0.02, 0.1, 0.02), GOLD, 0, 0.11, 0, orb); add(box(0.06, 0.02, 0.02), GOLD, 0, 0.12, 0, orb); obj('orb', orb);
for (const [n, dx] of [['sceptreA', -0.2], ['sceptreB', 0.2]]) { const s = new THREE.Group(); s.position.set(59.65 + dx, 0.89, -2.85); world.add(s);
  add(cyl(0.015, 0.015, 0.4, 8), GOLD, 0, 0, 0, s).rotation.z = Math.PI / 2; if (dx > 0) add(sph(0.04, 10, 8), RUBY, 0.2, 0, 0, s); obj(n, s); }
