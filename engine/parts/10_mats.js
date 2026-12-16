
// ---------- shared materials (projects add their own to M in src/world.js) ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts, lk) => { const m = lookify(new THREE.MeshToonMaterial({ gradientMap: grad, ...opts })); if (lk) m.userData.lk = lk; return m; };   // lk: {gloss, metal, wear}
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const glow = (color, emissive, k = 1) => toon({ color, emissive, emissiveIntensity: k });
const M = {
  parquet: texM(P.planks(21), 10, 10, '#f0d2a8'), labFloor: texM(P.planks(23), 5, 5, '#c8a888'), homeFloor: texM(P.planks(27), 4, 4, '#f6dcb6'),
  plank: texM(P.planks(1), 1, 3), beam: texM(P.beam(2), 1, 2),
  tile: texM(P.stone(31, 205, 18, 86, 64, 64), 4, 1), tileTop: toon({ color: '#e9ecef' }),
  brick: texM(P.stone(33, 12, 48, 48, 96, 40), 4, 2), brickDark: texM(P.stone(35, 10, 40, 38, 96, 40), 3, 1),
  plaster: texM(P.plaster(8, 42), 4, 3, '#fff1d8'), plasterB: texM(P.plaster(18, 200), 3, 2, '#d9f0ec'),
  iron: toon({ color: '#3f4b5c' }), ironLight: toon({ color: '#6f7f92' }), brass: toon({ color: '#d9a845' }), copper: toon({ color: '#c8703a' }),
  wood: toon({ color: '#8a5a32' }), woodDark: toon({ color: '#5a3a24' }), woodLight: toon({ color: '#c08a52' }),
  velvet: toon({ color: '#b5243a' }), green: toon({ color: '#3f8f4f' }), cream: toon({ color: '#f3ead6' }), white: toon({ color: '#f7f7f4' }),
  steel: toon({ color: '#7d8c9c' }), steelDark: toon({ color: '#4d5a68' }), black: toon({ color: '#26262c' }),
  glass: toon({ color: '#bfe6f2', transparent: true, opacity: 0.55 }), glassG: toon({ color: '#8fd49a', transparent: true, opacity: 0.7 }),
  bulb: glow('#fff6d8', '#ffcf6a', 0.9), bulbOff: toon({ color: '#d8d2c0' }), lampRed: glow('#ff6a5a', '#ff3a2a', 1.2), lampGreen: glow('#8dffa0', '#3aff6a', 1.2),
  spark: new THREE.MeshBasicMaterial({ color: '#e8f6ff' }), wave: new THREE.MeshBasicMaterial({ color: '#7fe6ff', transparent: true, opacity: 0.85 }),
  red: toon({ color: '#d63a32' }), blue: toon({ color: '#3a6fd1' }), yellow: toon({ color: '#f2c14e' }), teal: toon({ color: '#2f9a8f' }), purple: toon({ color: '#7a4fa0' }),
  couch: toon({ color: '#4f7fb8' }), couchDark: toon({ color: '#3d6596' }), rug: null, dust: toon({ color: '#b9b4ac' }),
};
M.spark.userData = {}; M.wave.userData = {};
// how each shared material takes light: varnish, polished or oxidised metal, glass
for (const [k, lk] of Object.entries({ brass: { gloss: 0.65, metal: 1, wear: 0.5 }, copper: { gloss: 0.5, metal: 1, wear: 0.7 }, iron: { gloss: 0.3, metal: 0.7, wear: 1.3, rust: 0.45 }, ironLight: { gloss: 0.35, metal: 0.8 },
  steel: { gloss: 0.6, metal: 1, wear: 0.6 }, steelDark: { gloss: 0.45, metal: 1 }, glass: { gloss: 0.95, wear: 0.2 }, glassG: { gloss: 0.9, wear: 0.2 }, wood: { gloss: 0.15 }, woodDark: { gloss: 0.22 },
  woodLight: { gloss: 0.15 }, tile: { gloss: 0.45, wear: 0.6 }, tileTop: { gloss: 0.5, wear: 0.5 }, black: { gloss: 0.3 }, white: { gloss: 0.2, wear: 0.6 }, cream: { wear: 0.7 }, velvet: { wear: 0.6 } }))
  if (M[k]) M[k].userData.lk = lk;
// real relief (parallax, sunk joints, micro shadows) on the textured building materials
for (const [k, d] of [['brick', 0.035], ['brickDark', 0.035], ['plank', 0.02], ['parquet', 0.015], ['labFloor', 0.015], ['homeFloor', 0.015], ['tile', 0.02], ['beam', 0.02]]) if (M[k]) relief(M[k], d);

