// ---------- world: Gemini 6A and "Jingle Bells" (December 1965) ----------
setCourt(0, 0, { arms: 'N', wood: '#3a3e44' });             // Mission Control, later the museum hall
setDesert(60, 0, {});                                         // the launch pad
const SPC = spaceSet(120, 0); SPC.position.y += 1000;   // high above the desert, so no ground shows in space
// consoles in Mission Control
for (const [x, z] of [[-2.2, 0.45], [1.3, 0.55]]) { const s = add(box(0.6, 0.38, 0.05), glow('#7dffb0', '#2a8a5a', 0.6), x, 1.2, z, world, { cast: false }); s.rotation.x = -0.3; }
xmasTree(world, 4.8, -4.6, 2.2);
// the launch pad
rocket(world, 58, -6, 16); add(box(8, 0.4, 8), C('#9a948a'), 58, 0.2, -6, world);
const flameG = new THREE.Group(); flameG.position.set(58, 0, -6); world.add(flameG); add(new THREE.ConeGeometry(0.9, 3.5, 12), glow('#ffd27a', '#ff7a1a', 2.2), 0, -1.85, 0, flameG, { cast: false }).rotation.x = Math.PI; obj('flame', flameG);
// space: Gemini 6 and Gemini 7, and something red far away
capsule(world, 120, 1000, -2, 'g6'); capsule(world, 124, 1000.2, -2.4, 'g7');
const ufo = add(sph(0.25, 12, 10), glow('#ff4a3a', '#ff2010', 2.2), 112, 1006, -30, world, { cast: false }); obj('ufo', ufo);
// the museum case: a harmonica and bells
const caseG = new THREE.Group(); caseG.position.set(0, 0.82, 0.6); world.add(caseG); obj('museum', caseG);
add(box(1.2, 0.5, 0.6), toon({ color: '#cfe8f8', transparent: true, opacity: 0.3 }, { gloss: 0.95 }), 0, 0.25, 0, caseG, { cast: false });
add(box(0.25, 0.05, 0.08), toon({ color: '#c0c4c8' }, { gloss: 0.8, metal: 1 }), -0.2, 0.05, 0, caseG); for (let k = 0; k < 4; k++) add(sph(0.05, 8, 6), XM.gold, 0.15 + k * 0.08, 0.05, 0.05 * (k % 2), caseG);
