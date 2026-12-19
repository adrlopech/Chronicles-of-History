// ---------- world: the Cardiff Giant (1868-70) ----------
// Newell's farm (camp field), the fair where the giant is shown (market), a church hall and the courtroom (court), the Iowa quarry (desert dig), the Chicago workshop (press)
setCamp(0, 0, { flag: '#3a6fd1', farm: true });
setMarket(60, 0, { seed: 4 });
setCourt(120, 0, { arms: 'NY', wood: '#5a3a24' });
setDesert(180, 0, {});
setPress(240, 0, { paper: 'SYRACUSE DAILY' });
const GYP = (c) => toon({ color: c }, { wear: 1.3, gloss: 0.05 });
/** a 3 m stone man lying on his back (feet toward +x) */
const mkGiant = (name, x, y, z, col = '#cfc4b0', ry = 0, buried = false) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; world.add(g); const m = GYP(col);
  add(box(1.25, 0.42, 0.78), m, 0, 0.21, 0, g); add(sph(0.3, 14, 10), m, -0.95, 0.24, 0, g); add(box(0.2, 0.2, 0.3), m, -0.62, 0.2, 0, g);   // torso, head, neck
  for (const s of [-1, 1]) { add(box(1.2, 0.3, 0.3), m, 1.2, 0.16, s * 0.2, g); add(box(0.2, 0.36, 0.26), m, 1.86, 0.25, s * 0.2, g);           // legs, feet
    add(box(0.95, 0.22, 0.22), m, 0.05, 0.14, s * 0.52, g); }                                                                                      // arms at the sides
  add(box(0.28, 0.08, 0.2), m, -1.18, 0.3, 0, g); if (buried) g.traverse((o) => { o.userData.noCheck = true; }); obj(name, g); return g; };   // buried: lies in the earth on purpose
// the farm: the pit where the giant lies, and the well diggers' heap
add(box(3.6, 0.04, 1.6), C('#3a2e22'), -1.0, 0.005, -1.0, world, { cast: false });
mkGiant('giant', -1.0, -0.45, -1.0, '#cfc4b0', 0, true);
for (let k = 0; k < 5; k++) add(sph(0.5, 10, 7), C('#8a6a4a'), 1.4 + (k % 2) * 0.5, -0.1, -1.8 + k * 0.4, world, { cast: false }).scale.y = 0.4;
// the fair: the giant on show under a canopy, and Barnum's plaster copy
add(box(3.8, 0.3, 1.6), M.woodDark, 63.6, 0.15, 0.6, world); mkGiant('show', 63.4, 0.37, 0.6);
mkRopePosts(world, [[61.4, 1.7], [63.6, 1.9], [65.8, 1.7]]);
add(box(3.8, 0.3, 1.6), M.woodDark, 56.0, 0.15, 1.6, world); mkGiant('copy', 55.8, 0.37, 1.6, '#f4f0e6');
// the quarry block in Iowa and the half-carved block in Chicago, with quilts on the workshop walls
const block = add(box(3.2, 0.95, 1.05), GYP('#d8d0c0'), 180.4, 0.48, -0.4, world); obj('block', block);
add(box(3.4, 0.5, 1.2), M.plank, 240, 0.25, 1.5, world); mkGiant('carve', 240, 0.5, 1.5);
// (no quilts: flat panels read as stickers on the brick)
