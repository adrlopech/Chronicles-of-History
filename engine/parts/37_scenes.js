// ---------- ready-made scenes: one call builds a whole set (layouts, spots and cameras live in storykit.js SCENE_LAYOUT) ----------
// world.js:  setStreet(60, 0, { seed: 4 });          story.js:  const ST1 = K.place('street', 60, 0, { seed: 4 });
// then ST1.at('pavementC') -> actor position, ST1.shot('wide', 'low', fov) -> a camera move, ST1.light -> K.LIGHT key.
// Keep scenes ~40 m apart. Every scene passes tools/scene_check.mjs on its own.
const SCENES = {};
const sceneHandle = (name, G, o) => (G.userData.scene = true, SCENES[name] = { name, G, ...SK.SCENE_LAYOUT[name](o) });
const glassOf = (() => { const c = {}; return (col) => (c[col] ??= toon({ color: col }, { gloss: 0.95, wear: 0.15 })); })();
const rngOf = (o, base) => P.rng((o.seed ?? 1) * 131 + base);
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
/** window on a facade: frame, glass (lit at night), sill, optional shutters; faces +z */
const facadeWin = (G, x, y, z, w, h, o = {}) => {
  add(box(w + 0.16, h + 0.16, 0.08), o.frame || M.cream, x, y, z + 0.02, G, { cast: false });
  add(box(w, h, 0.06), o.lit ? glow('#ffe2a0', '#ffb85a', 0.8) : glassOf(o.glass || '#2e3f52'), x, y, z + 0.05, G, { cast: false });
  add(box(0.05, h, 0.04), o.frame || M.cream, x, y, z + 0.09, G, { cast: false }); add(box(w, 0.05, 0.04), o.frame || M.cream, x, y + h * 0.15, z + 0.09, G, { cast: false });
  add(box(w + 0.3, 0.08, 0.22), o.frame || M.cream, x, y - h / 2 - 0.1, z + 0.1, G, { cast: false });
  if (o.shutters) for (const s of [-1, 1]) add(box(w * 0.48, h, 0.04), C(o.shutters), x + s * (w * 0.74 + 0.08), y, z + 0.06, G, { cast: false });
  if (o.drip !== false) { const d = add(new THREE.PlaneGeometry(w + 0.25, 1.1), DRIP, x, y - h / 2 - 0.68, z + 0.012, G, { cast: false }); d.userData.ndSkip = true; d.userData.noCheck = true; d.renderOrder = 1; }   // dirt run-off under the sill
};
const DRIP = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: true, color: '#2a2218', opacity: 0.32, map: (() => {
  const [c, g] = mkCanvas(128, 256), rd = P.rng(7); for (let k = 0; k < 26; k++) { const x0 = 6 + rd() * 116, w = 2 + rd() * 6, len = 60 + rd() * 190, gr = g.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, `rgba(255,255,255,${0.35 + rd() * 0.5})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x0, 0, w, len); } const t = new THREE.CanvasTexture(c); return t; })() });
/** closes an open-front room: a front wall with a shut door in the middle (the camera always stays inside) */
const frontWall = (G, w, d, h, m, doorCol = '#4a2c1a') => { const z = d / 2 - 0.1, gw = 1.6, side = (w - gw) / 2;
  for (const s_ of [-1, 1]) add(tbox(side, h, 0.2, 2), m, s_ * (gw / 2 + side / 2), h / 2, z, G, { cast: false });
  add(tbox(gw, h - 2.6, 0.2, 2), m, 0, 2.6 + (h - 2.6) / 2, z, G, { cast: false }); mkDoor(G, 0, z - 0.06, Math.PI, doorCol, gw - 0.1, 2.55); };
/** striped awning sticking out of a wall at height y, faces +z */
const awning = (G, x, y, z, w, cols = ['#b5243a', '#f3ead6']) => { const n = Math.max(4, Math.round(w / 0.3));
  for (let i = 0; i < n; i++) { const a = add(box(w / n, 0.03, 1.0), C(cols[i % 2]), x - w / 2 + (i + 0.5) * w / n, y, z + 0.45, G, { cast: false }); a.rotation.x = 0.35;
    const ph = x + i * 0.7; anim((W, f) => { a.rotation.x = 0.35 + 0.035 * gust(f / 30, ph) * Math.sin(f / 30 * 7 + i * 0.9); }); }
  add(box(w, 0.18, 0.03), C(cols[0]), x, y - 0.25, z + 0.93, G, { cast: false }); };
/** gas street lamp at (x, z) on ground y */
const gasLamp = (G, x, z, y = 0, night = false) => { add(cyl(0.05, 0.08, 3.1, 8), M.black, x, y + 1.55, z, G); add(cyl(0.13, 0.16, 0.3, 8), M.black, x, y + 0.15, z, G);
  add(box(0.32, 0.42, 0.32), night ? glow('#fff0c0', '#ffc860', 1.6) : M.glass, x, y + 3.3, z, G, { cast: false });
  add(new THREE.ConeGeometry(0.26, 0.22, 4), M.black, x, y + 3.62, z, G).rotation.y = Math.PI / 4; add(box(0.36, 0.04, 0.36), M.black, x, y + 3.08, z, G);
  if (night) { halo(G, x, y + 3.3, z, 0.75, '#ffd890', 0.55); lightShaft(G, [x, y + 3.1, z], [x, y + 0.02, z], 0.16, 1.7, '#ffe0a0', 0.09);
    fireLight([G.position.x + x, y + 3.2, G.position.z + z], '#ffc070', 0.9, 9); } };
/** flat circular seal/coat of arms texture */
const sealCanvas = (txt, bg = '#2a3a6a', fg = '#e6c25a') => { const [c, g] = mkCanvas(512, 512); g.fillStyle = bg; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = fg; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 225, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 190, 0, 7); g.stroke();
  g.fillStyle = fg; g.beginPath(); g.moveTo(256, 120); g.lineTo(350, 170); g.lineTo(330, 330); g.lineTo(256, 390); g.lineTo(182, 330); g.lineTo(162, 170); g.closePath(); g.fill();
  g.fillStyle = bg; g.font = 'bold 120px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 262); return c; };
const seal = (G, x, y, z, r, txt, bg, fg) => add(new THREE.CircleGeometry(r, 40), toon({ map: ctex(sealCanvas(txt, bg, fg)) }), x, y, z, G, { cast: false });
/** hanging cloth banner with an emblem (faces +z) */
const bannerCanvas = (bg, fg, mark = 'crown') => { const [c, g] = mkCanvas(256, 640); g.fillStyle = bg; g.fillRect(0, 0, 256, 640);
  g.fillStyle = fg; g.fillRect(16, 0, 10, 640); g.fillRect(230, 0, 10, 640); g.beginPath(); g.moveTo(0, 560); g.lineTo(128, 640); g.lineTo(256, 560); g.lineTo(256, 640); g.lineTo(0, 640); g.fill();
  g.beginPath(); if (mark === 'crown') { g.moveTo(58, 300); g.lineTo(58, 210); g.lineTo(96, 250); g.lineTo(128, 190); g.lineTo(160, 250); g.lineTo(198, 210); g.lineTo(198, 300); }
  else { g.arc(128, 260, 70, 0, 7); } g.closePath(); g.fill(); return c; };
/** many boxes as one mesh (one draw call, inked like any mesh): list of [w, h, d, x, y, z, ry] */
const mergeBoxes = (list) => { const g0 = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), A = g0.attributes, pos = [], nor = [], uv = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const [w, h, d, x, y, z, ry = 0] of list) { m4.compose(pp.set(x, y, z), q.setFromAxisAngle(V3(0, 1, 0), ry), sc.set(w, h, d)); nm.getNormalMatrix(m4);
    for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      const f = Math.floor(i / 6), su = f < 2 ? d : w, sv = f === 2 || f === 3 ? d : h; uv.push(A.uv.getX(i) * su / 1.5, A.uv.getY(i) * sv / 1.5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere(); return g; };
/** normal-depth material that reports a smooth surface: stones standing out of a wall light up but do not fill it with ink */
const flatNd = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
  vertexShader: `varying float vD; varying vec3 vN; void main(){ vec3 n = normal; vec3 a = abs(n); n = a.x > a.y && a.x > a.z ? vec3(sign(n.x), 0., 0.) : a.y > a.z ? vec3(0., sign(n.y), 0.) : vec3(0., 0., sign(n.z));
    vN = normalize(normalMatrix * n); vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float vD; varying vec3 vN; void main(){ gl_FragColor = vec4(normalize(vN) * .5 + .5, vD); }` });
const wpos = (G, x, y, z) => { G.updateMatrixWorld(true); return G.localToWorld(V3(x, y, z)).toArray(); };
const hangBanner = (G, x, y, z, w, h, bg, fg, mark) => { const m = add(new THREE.PlaneGeometry(w, h, 6, 12), toon({ map: ctex(bannerCanvas(bg, fg, mark)), side: THREE.DoubleSide }), x, y, z, G, { cast: false }); cloth(m, { pin: 'top', amp: 0.07, freq: 0.45, k: 0.8 });
  add(cyl(0.025, 0.025, w + 0.2, 6), M.brass, x, y + h / 2 + 0.02, z, G, { cast: false }).rotation.z = Math.PI / 2; return m; };
/** a stack of books (local) */
const books = (G, x, y, z, n = 4, ry = 0) => { for (let k = 0; k < n; k++) { const b = add(box(0.3 - k * 0.02, 0.06, 0.22), C(BOOKC[(k * 3 + Math.round(x * 7)) % BOOKC.length]), x, y + 0.03 + k * 0.062, z, G); b.rotation.y = ry + (k % 2 ? 0.12 : -0.07); } };
/** a woven basket of fruit (local) */
const basket = (G, x, z, col, y = 0) => { const bk = add(cyl(0.26, 0.2, 0.26, 14, 1, true), toon({ color: '#b8864a', side: THREE.DoubleSide }), x, y + 0.13, z, G); add(new THREE.CircleGeometry(0.2, 14), C('#8a6234'), x, y + 0.01, z, G, { cast: false }).rotation.x = -Math.PI / 2;
  add(new THREE.TorusGeometry(0.26, 0.02, 5, 16), C('#8a6234'), x, y + 0.26, z, G, { cast: false }).rotation.x = Math.PI / 2;
  for (let k = 0; k < 7; k++) { const a = k * 2.4; add(sph(0.075, 9, 7), C(col), x + Math.cos(a) * 0.12 * (k % 3), y + 0.27 + (k > 3 ? 0.06 : 0), z + Math.sin(a) * 0.12 * (k % 3), G); add(cyl(0.006, 0.006, 0.05, 4), C('#4a3a22'), x + Math.cos(a) * 0.12 * (k % 3), y + 0.36 + (k > 3 ? 0.06 : 0), z + Math.sin(a) * 0.12 * (k % 3), G, { cast: false }); } };
/** bunting on a swinging line: flags follow the rope (local a, b) */
const buntingRope = (G, a, b, n = 10, cols = ['#d63a32', '#f2c14e', '#3a6fd1', '#f7f7f4']) => { const rp = rope(G, a, b, { sag: 0.4, amp: 0.14, r: 0.01 }), R_ = ROPES[ROPES.length - 1], fl = [];
  for (let i = 1; i < n; i++) { const m = add(new THREE.ConeGeometry(0.12, 0.26, 3), C(cols[i % cols.length]), 0, 0, 0, G, { cast: false }); m.rotation.z = Math.PI; fl.push(m); }
  anim(() => { if (!R_.pts) return; const L = R_.pts.length - 1; fl.forEach((m, i) => { const u = (i + 1) / n * L, k = Math.floor(u), q = R_.pts[k].clone().lerp(R_.pts[Math.min(L, k + 1)], u - k);
    G.worldToLocal(q); m.position.set(q.x, q.y - 0.14, q.z); m.rotation.x = 0.25 * Math.sin(i + (R_.pts[k].z - q.z)); }); }); return rp; };
/** two-wheel hand cart with crates */
const handCart = (G, x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(1.5, 0.08, 0.9), M.plank, 0, 0.55, 0, g); for (const s of [-1, 1]) add(box(1.5, 0.3, 0.05), M.wood, 0, 0.72, s * 0.43, g);
  for (const s of [-1, 1]) { const wh = add(cyl(0.42, 0.42, 0.06, 18), M.woodDark, 0.1, 0.42, s * 0.52, g); wh.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) add(box(1.2, 0.05, 0.05), M.wood, -1.3, 0.62, s * 0.3, g);
  add(box(0.4, 0.35, 0.4), M.plank, 0.35, 0.78, 0.15, g); add(box(0.35, 0.3, 0.35), M.plank, -0.25, 0.76, -0.1, g); return g; };

// ===== 1. STREET: 19th-century city street (cobbles, pavement, facades with shops, gas lamps, cart) =====
// o: { seed, night, length (default 26), names: ['BAKERY', 'BANK', ...] }   spots: centre, pavementL/C/R (on the pavement), door0..n, cart, lamp
const setStreet = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 1), L = o.length || 26, night = !!o.night;
  const cob = P.stone(41, 30, 10, 58, 48, 32), cobT = P.tex(cob, (L + 8) / 3, 16 / 3);
  add(tbox(L + 8, 0.2, 16, 1.2), toon({ map: cobT, bumpMap: cobT, bumpScale: 6, color: '#d8cfc0' }, { gloss: 0.12, pom: 0.05 }), 0, -0.1, 3.5, G, { cast: false });   // cobbles with relief
  lkRuts(x - L / 2 - 4, x + L / 2 + 4, z + 1.0, 1.15); lkRuts(x - L / 2 - 4, x + L / 2 + 4, z + 3.4, 1.15);   // cart wheel ruts
  add(tbox(L + 8, 0.15, 2.6, 1.2), texM(P.stone(43, 35, 8, 72, 96, 96), (L + 8) / 2, 1.3, '#e8e0d0'), 0, 0.075, -2.9, G, { cast: false });   // pavement
  add(box(L + 8, 0.17, 0.16), C('#b8b0a0'), 0, 0.085, -1.6, G, { cast: false });                                                                  // kerb
  add(box(L + 8, 0.02, 0.35), C('#6a6258'), 0, 0.005, -1.35, G, { cast: false });                                                                // gutter
  const names = o.names || ['BAKERY', 'TAILOR', 'BANK', 'APOTHECARY', 'TOBACCO', 'NEWS', 'HATTER', 'WATCHES'];
  const walls = [M.brick, M.brickDark, toon({ color: '#f0dcc0' }), toon({ color: '#cfe0e6' }), toon({ color: '#e8c8b0' })]   // smooth render: the look layer adds the dirt;
  let bx = -L / 2 - 2, i = 0;
  while (bx < L / 2 + 2) {
    const w = 3.2 + r() * 1.4, h = 6 + Math.floor(r() * 3) * 1.6, cx = bx + w / 2, wall = pick(r, walls), trim = pick(r, [M.cream, C('#e8dcc0'), C('#f4f0e8')]);
    add(tbox(w, h, 0.6, 2), wall, cx, h / 2, -4.5, G, { cast: false });
    add(box(w + 0.1, 0.3, 0.8), trim, cx, h + 0.15, -4.45, G, { cast: false });                                                                   // cornice
    add(box(w, 0.22, 0.7), trim, cx, 3.0, -4.45, G, { cast: false });                                                                              // string course
    if (r() < 0.7) add(box(0.5, 1.0, 0.5), M.brickDark, cx + (r() - 0.5) * w * 0.6, h + 0.8, -4.6, G);                                           // chimney
    const shop = i % 2 === 0, doorX = cx + (shop ? w * 0.28 : 0);
    const door = mkDoor(G, doorX, -4.17, 0, pick(r, ['#2f4a3a', '#5a2a2a', '#2a3a5a', '#4a3a2a']), 1.0, 2.3);
    door.position.y = 0.15; lkWear(x + doorX, z - 3.0, 1.1, 0.8);
    if (shop) { facadeWin(G, cx - w * 0.18, 1.45, -4.2, w * 0.46, 1.6, { lit: night, frame: C('#3a2a1a'), glass: '#3a4a58' });
      sign([[names[i / 2 % names.length], 1]], Math.min(w - 0.4, 2.6), 0.42, G, cx, 2.62, -4.1, 0, { bg: pick(r, ['#26304d', '#3a2a1a', '#2f4a3a', '#5a1f24']), fg: '#f2c14e', border: '#f2c14e' });
      if (r() < 0.6) awning(G, cx - w * 0.18, 2.35, -4.2, w * 0.5, pick(r, [['#b5243a', '#f3ead6'], ['#2f5f9a', '#f3ead6'], ['#3f8f4f', '#f3ead6']])); }
    for (let fy = 4.1; fy < h - 0.9; fy += 1.6) for (let k = 0; k < Math.floor(w / 1.25); k++) {
      const wx = bx + (k + 0.5) * w / Math.floor(w / 1.25); facadeWin(G, wx, fy, -4.2, 0.62, 1.05, { lit: night && r() < 0.5, frame: trim, shutters: r() < 0.4 ? '#3f6f4a' : null }); }
    bx += w + 0.05; i++;
  }
  for (let lx = -L / 2 + 3.5; lx <= L / 2; lx += 7) gasLamp(G, lx, -1.85, 0.15, night);
  for (const s_ of [-1, 1]) { const E = new THREE.Group(); E.position.set(s_ * (L / 2 + 4.6), 0, 4); E.rotation.y = -s_ * Math.PI / 2; G.add(E);   // the street ends in buildings, never in the void
    add(tbox(22, 11, 0.6, 2), s_ < 0 ? M.brick : M.brickDark, 0, 5.5, -0.3, E, { cast: false }); add(box(22.2, 0.3, 0.8), M.cream, 0, 11.1, -0.25, E, { cast: false });
    for (let k = -9; k <= 9; k += 1.6) for (const fy of [4.2, 6.2, 8.2]) facadeWin(E, k, fy, 0, 0.62, 1.05, { lit: night && (k + fy) % 3 < 1, frame: M.cream, drip: false });
    for (let k = -9; k <= 9; k += 4.5) facadeWin(E, k, 1.6, 0, 1.8, 1.6, { lit: night, frame: C('#3a2a1a'), drip: false }); }
  handCart(G, 5.4, 0.6, 0.2); if (!night) for (const sx of [-8, 1, 9]) sunShaft(G, [sx, 11, -2.5], 15, 1.0, 2.4, '#fff4dc', 0.04); mkBarrel(G, -6.2, -3.4, 0.9, 0.15); mkCrate(G, -5.5, -3.6, 0.5, 0.15, 0.3); mkCrate(G, -5.5, -3.6, 0.4, 0.65, 0.7);   // sun between the rooftops
  add(box(0.5, 0.9, 0.3), C('#b5243a'), 9.5, 0.6, -3.7, G);                                                                                       // post box
  add(cyl(0.2, 0.2, 0.05, 14), M.iron, -2, 0.001, 1.2, G, { cast: false });                                                                      // drain cover
  return sceneHandle('street', G, o);
};

// ===== 2. SHIP AT SEA: big sailing-ship deck on open water (masts, sails above heads, helm on the quarterdeck, cannons, rope) =====
// o: { seed, hull, sail, flag }   spots: helm (on the quarterdeck), mainmast, bow, railL/C/R (port rail, camera side), hatch, cannon
const setShipDeck = (x, z, o = {}) => {
  const G = grp(x, z), hull = C(o.hull || '#5a3a24'), sailM = toon({ color: o.sail || '#f3ead6', side: THREE.DoubleSide });
  const L = 18, Wd = 5.4;
  add(tbox(L, 0.2, Wd, 1.5), M.plank, 0, -0.1, 0, G, { cast: false });                                                                          // main deck
  const outline = (inset) => { const hw = Wd / 2 + 0.25 - inset, sh = new THREE.Shape();   // plan of the hull: pointed bow at -x, round stern at +x
    sh.moveTo(L / 2 + 0.6 - inset, -hw * 0.75); sh.quadraticCurveTo(L / 2 + 1.1 - inset, 0, L / 2 + 0.6 - inset, hw * 0.75); sh.lineTo(L / 2 - 1.0, hw); sh.lineTo(-L / 2 + 1.5, hw);
    sh.quadraticCurveTo(-L / 2 - 1.2, hw * 0.98, -L / 2 - 3.0 + inset * 1.6, 0); sh.quadraticCurveTo(-L / 2 - 1.2, -hw * 0.98, -L / 2 + 1.5, -hw); sh.lineTo(L / 2 - 1.0, -hw); sh.closePath(); return sh; };
  const body = add(new THREE.ExtrudeGeometry(outline(0), { depth: 2.6, bevelEnabled: false, curveSegments: 16 }), hull, 0, -0.06, 0, G, { cast: false }); body.rotation.x = Math.PI / 2;   // solid below the deck, deep in the water
  const ring = outline(0); ring.holes.push(new THREE.Path(outline(0.22).getPoints(40).reverse()));
  const bulw = add(new THREE.ExtrudeGeometry(ring, { depth: 0.82, bevelEnabled: false, curveSegments: 16 }), hull, 0, 0.76, 0, G, { cast: false }); bulw.rotation.x = Math.PI / 2;   // bulwarks round the deck
  const capR = new THREE.Shape(outline(0).getPoints(40)); capR.holes.push(new THREE.Path(outline(0.22).getPoints(40).reverse()));
  const cap = add(new THREE.ExtrudeGeometry(capR, { depth: 0.08, bevelEnabled: false }), M.woodLight, 0, 0.84, 0, G, { cast: false }); cap.rotation.x = Math.PI / 2;   // rail cap
  add(cyl(0.12, 0.08, 6, 8), M.woodDark, -L / 2 - 2.6, 1.4, 0, G).rotation.z = -1.2;                                                            // bowsprit
  rope(G, [-L / 2 - 5.2, 2.5, 0], [-4.5, 8.4, 0], { sag: 0.18, amp: 0.1, r: 0.014 }); rope(G, [1.5, 9.4, 0], [-4.5, 8.4, 0], { sag: 0.25, amp: 0.12, r: 0.012 });   // forestay, mainstay
  add(box(5, 1.2, Wd + 0.5), hull, L / 2 - 2.5, 0.5, 0, G, { cast: false });                                                                     // quarterdeck block
  add(tbox(5, 0.12, Wd + 0.3, 1.5), M.plank, L / 2 - 2.5, 1.16, 0, G, { cast: false });
  for (const s of [-1, 1]) add(box(5, 0.12, 0.2), M.woodLight, L / 2 - 2.5, 1.9, s * (Wd / 2 + 0.15), G, { cast: false });
  for (let k = 0; k < 5; k++) add(box(0.32, 0.1, 1.2), M.woodLight, L / 2 - 5.2 - k * 0.3, 0.12 + k * 0.24, 1.6, G, { cast: false });           // stairs
  const helm = new THREE.Group(); helm.position.set(L / 2 - 1.6, 1.22, 0); G.add(helm); add(box(0.25, 0.9, 0.25), M.woodDark, 0, 0.45, 0, helm);
  const wheel = add(new THREE.TorusGeometry(0.5, 0.04, 6, 24), M.wood, -0.16, 1.05, 0, helm); wheel.rotation.y = Math.PI / 2;
  for (let k = 0; k < 8; k++) { const sp = add(cyl(0.02, 0.02, 1.3, 5), M.wood, -0.16, 1.05, 0, helm); sp.rotation.x = k * Math.PI / 8; }
  anim((W, f) => { wheel.rotation.x = 0.25 * Math.sin(f * 0.02); });
  const mast = (mx, h, sw) => { add(cyl(0.16, 0.22, h, 10), M.wood, mx, h / 2, 0, G); add(cyl(0.3, 0.3, 0.25, 10), M.woodDark, mx, 0.12, 0, G);
    const yards = [];
    for (const [yy, ww, hh] of [[3.6, sw, 2.4], [6.6, sw * 0.8, 2.2]]) { if (yy + hh / 2 > h) continue; yards.push([yy, ww, hh]);
      const sl = add(new THREE.PlaneGeometry(ww, hh, 12, 8), sailM, mx + 0.25, yy, 0, G, { cast: false }); sl.rotation.y = Math.PI / 2;
      cloth(sl, { pin: 'yard', belly: 0.6, amp: 0.24, flap: 0.09, freq: 0.75, k: 1.3, oneSide: true });      // fills and empties with the gusts, never toward the mast
      add(cyl(0.06, 0.06, ww + 0.6, 6), M.woodDark, mx + 0.1, yy + hh / 2 + 0.05, 0, G).rotation.x = Math.PI / 2; }
    // rigging on the far side of the mast from the sails (sails hang on +x): nothing crosses the canvas
    const [ly, lw, lh] = yards[0], cl = C('#c9a86a');
    for (const s_ of [-1, 1]) rope(G, [mx + 0.27, ly - lh / 2 - 0.04, s_ * (lw / 2 - 0.02)], [mx + 1.9, 0.85, s_ * (Wd / 2 + 0.05)], { sag: 0.22, amp: 0.12, r: 0.012, mat: cl });   // lower sheets, under the sail
    if (yards[1]) { const [uy, uw, uh] = yards[1]; for (const s_ of [-1, 1]) rope(G, [mx + 0.27, uy - uh / 2 - 0.04, s_ * (uw / 2 - 0.02)], [mx + 0.12, ly + lh / 2 + 0.1, s_ * (lw / 2 + 0.25)], { sag: 0.02, amp: 0.03, r: 0.011, mat: cl }); }   // topsail sheets to the yard arms, above the lower sail
    for (const s of [-1, 1]) for (const k of [-1.1, -0.6, -0.2]) rope(G, [mx + k, 0.8, s * (Wd / 2 + 0.1)], [mx - 0.05, h - 0.6, 0], { sag: 0.05, amp: 0.03, r: 0.012 });   // shrouds, aft of the mast
    rope(G, [mx - 0.32, h - 0.9, 0.1], [mx - 0.9, 0.25, 0.7], { sag: 0.5, amp: 0.2, r: 0.011, mat: cl }); };   // a loose halyard swinging behind the mast
  mast(-4.5, 9, 4.6); mast(1.5, 10, 5.2);
  const flag = add(new THREE.PlaneGeometry(1.2, 0.75, 10, 3), toon({ color: o.flag || '#b5243a', side: THREE.DoubleSide }), 2.15, 10.2, 0, G, { cast: false });
  cloth(flag, { pin: 'left', amp: 0.16, freq: 1.2 });
  foamAt(G.position.x - 0.5, G.position.z, 10.6, 3.5); sunShaft(G, [-24, 42, -40], 55, 4, 10, '#fff4dc', 0.03); sunShaft(G, [18, 42, -55], 55, 3, 8, '#fff4dc', 0.025); for (const s_ of [-1, 1]) emitter([G.position.x - 9.8, -0.55, G.position.z + s_ * 1.9], 'spray');
  for (const [wx, wz, wr] of [[8.6, 0.2, 1.4], [1.5, 0.6, 1.6], [-4.5, 0.5, 1.3], [-1.3, 0, 1.4]]) lkWear(G.position.x + wx, G.position.z + wz, wr, 0.9);
  for (const cx of [-6.5, -1.5, 3.5]) { const c = new THREE.Group(); c.position.set(cx, 0, Wd / 2 - 0.65); G.add(c); add(box(0.8, 0.3, 0.7), M.woodDark, 0, 0.2, 0, c);
    const b = add(cyl(0.14, 0.18, 1.4, 12), M.iron, 0, 0.5, 0.2, c); b.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const wh = add(cyl(0.16, 0.16, 0.06, 12), M.woodDark, s * 0.36, 0.16, 0, c); wh.rotation.z = Math.PI / 2; } }
  add(box(1.6, 0.12, 1.4), M.woodDark, -1.3, 0.06, -1.2, G, { cast: false }); for (let k = 0; k < 5; k++) add(box(0.06, 0.13, 1.3), M.black, -1.9 + k * 0.3, 0.07, -1.2, G, { cast: false });   // hatch grate
  mkBarrel(G, -7.5, -1.6); mkBarrel(G, -7.0, -2.1, 0.85); mkCrate(G, 5.2, -2.0, 0.6); mkCrate(G, 5.4, -1.4, 0.45, 0, 0.4);
  for (const [cx, cz] of [[-3, -2.1], [4.2, 2.0]]) for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.28 - k * 0.07, 0.04, 6, 18), C('#c9a86a'), cx, 0.04 + k * 0.06, cz, G, { cast: false }).rotation.x = Math.PI / 2;   // coiled rope
  waterPlane(2400, 2400, G.position.x, -0.85, G.position.z, world).userData.noCheck = true;
  return sceneHandle('ship', G, o);
};

// ===== 3. COURTROOM: judge's bench on a dais, coat of arms, witness stand, jury box, counsel tables, public benches =====
// o: { seed, arms: 'R' (letter on the seal), wood }   spots: judge (behind the bench, raised), witness, defendant, counsel, jury0..5, public0..5, clerk, door
const setCourt = (x, z, o = {}) => {
  const G = grp(x, z), wood = toon({ color: o.wood || '#6a4128' }, { gloss: 0.38, wear: 0.9 }), woodD = toon({ color: '#4a2c1a' }, { gloss: 0.32, wear: 1.1 });   // varnished
  const W = 13, D = 12, H = 6.5, fl = texM(P.planks(61), 6, 6, '#c89a6a'); fl.userData.lk = { gloss: 0.3, wear: 1.2, pom: 0.015 };
  mkRoom(G, { w: W, d: D, h: H, floor: fl, wall: M.plaster, skirt: woodD, ceiling: M.plaster }); frontWall(G, W, D, H, M.plaster); mkBeams(G, W, D, H, 5, woodD);
  for (const [px, pz, ry, len] of [[0, -D / 2 + 0.14, 0, W], [-W / 2 + 0.14, 0, Math.PI / 2, D], [W / 2 - 0.14, 0, Math.PI / 2, D]]) {   // wainscot panels
    const p = add(box(len, 1.5, 0.08), wood, px, 0.75, pz, G, { cast: false }); p.rotation.y = ry; }
  add(box(5.4, 0.5, 2.6), woodD, 0, 0.25, -D / 2 + 1.5, G, { cast: false });                                                                    // dais
  add(box(4.6, 1.15, 0.5), wood, 0, 1.08, -D / 2 + 2.5, G);                                                                                       // bench front (top 1.65)
  add(box(4.8, 0.08, 0.8), woodD, 0, 1.69, -D / 2 + 2.4, G, { cast: false });
  for (const s of [-1, 0, 1]) add(box(1.2, 0.7, 0.04), woodD, s * 1.45, 1.05, -D / 2 + 2.76, G, { cast: false });                                // panels
  add(box(1.0, 2.6, 0.14), C('#7a2a24'), 0, 1.8, -D / 2 + 0.6, G, { cast: false });                                                                 // judge's chair back
  seal(G, 0, 4.4, -D / 2 + 0.12, 0.9, o.arms || 'J');
  for (const s of [-1, 1]) { add(cyl(0.03, 0.03, 2.8, 6), M.brass, s * 2.0, 1.4, -D / 2 + 0.6, G); add(new THREE.PlaneGeometry(0.8, 1.2), toon({ color: s < 0 ? '#2f4a7a' : '#7a2a2a', side: THREE.DoubleSide }), s * 2.0 + s * 0.42, 2.3, -D / 2 + 0.6, G, { cast: false }); }
  add(box(0.5, 0.05, 0.25), woodD, 0.9, 1.75, -D / 2 + 2.4, G); add(cyl(0.05, 0.05, 0.22, 8), woodD, 0.9, 1.85, -D / 2 + 2.4, G).rotation.z = Math.PI / 2;   // gavel
  const wsX = -3.6, wsZ = -D / 2 + 2.6; add(box(1.6, 0.35, 1.6), woodD, wsX, 0.175, wsZ, G, { cast: false });                                  // witness stand
  for (const [a, b, c, d] of [[1.6, 1.0, 0.1, [0, 0.85, 0.75]], [0.1, 1.0, 1.6, [-0.75, 0.85, 0]], [0.1, 1.0, 1.6, [0.75, 0.85, 0]]]) add(box(a, b, c), wood, wsX + d[0], d[1], wsZ + d[2], G);
  const jx = W / 2 - 1.9; add(box(2.4, 0.3, 4.4), woodD, jx, 0.15, -0.6, G, { cast: false });                                                  // jury box
  add(box(0.12, 1.0, 4.4), wood, jx - 1.2, 0.8, -0.6, G); add(box(2.4, 1.0, 0.12), wood, jx, 0.8, 1.6, G);
  for (const k of [0, 1]) mkBench(G, jx + 0.25 + k * 0.7, -0.6, 4, Math.PI / 2).position.y = 0.3 + k * 0.35;
  for (const [tx, lab] of [[-1.8, 'def'], [1.6, 'pro']]) { mkTable(G, tx, 0.6, 2.0, 0.9, 0.78, M.woodDark); mkPapers(G, tx - 0.3, 0.82, 0.6, 4, tx > 0 ? 7 : 8);
    for (const k of [-1, 1]) mkChair(G, tx + k * 0.55, 1.4, Math.PI, M.woodDark); }
  add(box(W - 2, 0.9, 0.1), wood, 0, 0.45, 2.6, G); for (let k = -5; k <= 5; k++) add(cyl(0.04, 0.04, 0.9, 6), woodD, k, 0.45, 2.62, G, { cast: false });   // the bar
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) mkBench(G, s * 3.0, 3.6 + k * 1.2, 3.6, 0);                                             // public benches
  for (const s of [-1, 1]) for (const zz of [-2, 1.5]) { add(box(1.2, 2.4, 0.12), C('#2e3f52'), s * (W / 2 - 0.11), 3.8, zz, G, { cast: false }).rotation.y = Math.PI / 2; }
  for (const xx of [-3.5, 0, 3.5]) mkHangLamp(G, xx, H, 0.2, 1.8);
  mkDoor(G, -W / 2 + 0.12, 4.2, Math.PI / 2, '#4a2c1a', 1.2, 2.4);
  for (const s of [-1, 1]) for (const zz of [-2, 1.5]) sunShaft(G, [s * (W / 2 - 0.2), 3.8, zz], 7, 0.6, 1.2, '#fff0d0', 0.045, [-s, 0, 0]);   // sunlight through the windows, following the sun
  books(G, 1.1, 0.82, 0.45, 4); books(G, -2.4, 0.82, 0.7, 3, 0.4); books(G, -2.0, 1.73, -D / 2 + 2.35, 2, 0.2); mkPapers(G, 0.4, 1.73, -D / 2 + 2.4, 3, 9);
  books(G, wsX + 0.4, 0.9, wsZ + 0.55, 2); mkCandle(G, -1.5, 1.73, -D / 2 + 2.3);
  for (const [wx, wz, wr] of [[0, 3.2, 1.4], [0, 1.4, 1.2], [-1.8, 1.6, 0.9], [1.6, 1.7, 0.9]]) lkWear(G.position.x + wx, G.position.z + wz, wr, 0.8);   // the aisle is worn
  return sceneHandle('court', G, o);
};

// ===== 4. THRONE ROOM: marble hall, long carpet to a stepped dais, tall throne under a canopy, columns, banners, braziers =====
// o: { seed, banner: ['#b5243a', '#e6c25a'], carpet }   spots: throne (seated on the throne), dais (standing beside), carpetN (along the carpet), guardL/R, door, courtL0..3, courtR0..3
const setThrone = (x, z, o = {}) => {
  const G = grp(x, z), [bB, bF] = o.banner || ['#7a1f2a', '#e6c25a'], gold = toon({ color: '#d9a845' }, { gloss: 0.75, metal: 1, wear: 0.5 });
  const W = 15, D = 20, H = 9, marb = texM(P.marble(71), 7, 10, '#f4ecdc'); marb.userData.lk = { gloss: 0.6, wear: 0.5 };
  mkRoom(G, { w: W, d: D, h: H, ceiling: C('#e8dcc4'), floor: marb, wall: relief(texM(P.stone(72, 36, 14, 70, 128, 64), 5, 3, '#efe4d0'), 0.03), skirt: C('#8a7a60') });
  frontWall(G, W, D, H, relief(texM(P.stone(72, 36, 14, 70, 128, 64), 5, 3, '#efe4d0'), 0.03), '#5a3a24');
  add(box(2.6, 0.03, D - 3), toon({ color: o.carpet || '#9a1f2a' }, { wear: 1.5 }), 0, 0.015, 1.2, G, { cast: false });
  add(box(3.0, 0.02, D - 2.8), gold, 0, 0.01, 1.2, G, { cast: false });
  for (let k = 0; k < 3; k++) add(box(6 - k * 1.2, 0.3, 3.6 - k * 0.8), C(k % 2 ? '#e8dcc4' : '#d8c8a8'), 0, 0.15 + k * 0.3, -D / 2 + 2.0 - k * 0.15, G, { cast: false });   // dais
  const T = new THREE.Group(); T.position.set(0, 0.9, -D / 2 + 1.6); G.add(T);                                                                // throne
  add(box(1.3, 0.5, 1.0), gold, 0, 0.25, 0, T); add(box(1.1, 0.12, 0.85), C(o.carpet || '#9a1f2a'), 0, 0.56, 0.05, T);
  add(box(1.3, 2.4, 0.2), gold, 0, 1.4, -0.45, T); add(box(1.0, 1.9, 0.06), C(o.carpet || '#9a1f2a'), 0, 1.45, -0.33, T);
  for (const s of [-1, 1]) { add(box(0.16, 0.5, 0.9), gold, s * 0.65, 0.75, 0.02, T); add(sph(0.12), gold, s * 0.65, 2.7, -0.45, T); }
  add(new THREE.ConeGeometry(0.22, 0.4, 5), gold, 0, 2.85, -0.45, T);
  add(box(3.6, 0.2, 1.6), gold, 0, 6.2, -D / 2 + 1.0, G, { cast: false });                                                                      // canopy
  mkCurtains(G, 0, 6.1, -D / 2 + 1.7, 3.4, 5.2, bB);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {                                                                                          // columns + banners
    const cz = -D / 2 + 4.5 + k * 3.4; mkColumn(G, s * 4.2, cz, H, 0.35, texM(P.marble(73 + k), 1, 3, '#f0e8d8'));
    if (k < 4) hangBanner(G, s * 4.2, 5.2, cz + 1.7, 1.1, 2.8, bB, bF, k % 2 ? 'sun' : 'crown').rotation.y = s * Math.PI / 2; }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mkWindow(G, s * (W / 2 - 0.12), 4.6, -D / 2 + 5 + k * 5, -s * Math.PI / 2, 1.6, 3.4, false);
  for (const s of [-1, 1]) for (const bz of [-D / 2 + 3.2, 2]) { add(cyl(0.12, 0.2, 1.1, 8), M.iron, s * 2.4, 0.55, bz, G); add(cyl(0.38, 0.22, 0.3, 10), M.iron, s * 2.4, 1.22, bz, G);
    flame(G, s * 2.4, 1.3, bz, 1.0, { sparks: 1, smoke: 1 }); }
  seal(G, 0, 7.4, -D / 2 + 0.12, 1.0, o.arms || 'R', bB, bF);
  mkDoor(G, 0, D / 2 - 0.12, Math.PI, '#5a3a24', 2.0, 3.6);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) sunShaft(G, [s * (W / 2 - 0.2), 4.6, -D / 2 + 5 + k * 5], 10, 0.8, 1.7, '#fff0d0', 0.09, [-s, 0, 0]);
  return sceneHandle('throne', G, o);
};

// ----- shared pieces for the scenes below -----
const cannonAt = (G, x, z, ry = 0, s = 1) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; c.scale.setScalar(s); G.add(c);
  add(box(0.9, 0.35, 0.8), M.woodDark, 0, 0.35, 0, c); const b = add(cyl(0.16, 0.22, 1.7, 12), M.iron, 0, 0.62, 0.35, c); b.rotation.x = Math.PI / 2 - 0.12;
  for (const sx of [-1, 1]) { const wh = add(cyl(0.38, 0.38, 0.08, 16), M.woodDark, sx * 0.5, 0.38, 0.05, c); wh.rotation.z = Math.PI / 2; } return c; };
const ballPile = (G, x, z) => { for (const [dx, dy, dz] of [[0, 0, 0], [0.24, 0, 0], [0.12, 0, 0.2], [0.12, 0.19, 0.07]]) add(sph(0.12, 10, 8), M.iron, x + dx, 0.12 + dy, z + dz, G); };
const tentAt = (G, x, z, ry = 0, s = 1, col = '#e8dcc0') => { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; t.scale.setScalar(s); G.add(t);   // ridge tent, door faces +z
  const sh = new THREE.Shape(); sh.moveTo(-1.3, 0); sh.lineTo(0, 1.8); sh.lineTo(1.3, 0); sh.lineTo(-1.3, 0);
  add(new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }), C(col), 0, 0, -1.3, t); add(new THREE.ShapeGeometry((() => { const d = new THREE.Shape(); d.moveTo(-0.45, 0); d.lineTo(0, 1.1); d.lineTo(0.45, 0); return d; })()), C('#3a2e22'), 0, 0, 1.31, t, { cast: false });
  add(cyl(0.03, 0.03, 2.1, 5), M.woodDark, 0, 1.05, 1.36, t);
  for (const sx of [-1, 1]) { const fl = add(new THREE.PlaneGeometry(0.5, 1.05, 4, 8), toon({ color: col, side: THREE.DoubleSide }), sx * 0.5, 0.56, 1.34, t, { cast: false });   // door flaps tied back
    fl.rotation.y = sx * 0.5; cloth(fl, { pin: 'top', amp: 0.06, freq: 1.4, k: 1.1 }); }
  for (const sx of [-1, 1]) rope(t, [sx * 0.15, 1.8, 1.32], [sx * 1.9, 0.02, 2.3], { sag: 0.08, amp: 0.04, r: 0.008, mat: C('#c9a86a') });   // guy lines
  return t; };
/** a living flame: flickers, lights its surroundings, glows; o: { sparks, smoke, embers } add rising particles */
/** smooth teardrop flame shape (lathe): no facets */
const flameGeo = (r, h, seg = 24) => new THREE.LatheGeometry(Array.from({ length: 14 }, (_, i) => { const t = i / 13; return new THREE.Vector2(r * Math.sin(Math.PI * Math.pow(t, 0.6)) * Math.pow(1 - t, 0.45) + 1e-3, h * (t - 0.5)); }), seg);
const FLAME_OUT = glow('#ffc864', '#ff7a1a', 1.6), FLAME_MID = glow('#ffe08a', '#ffa02a', 1.8), FLAME_IN = glow('#fff6d0', '#ffd860', 2.1);
const flame = (G, x, y, z, s = 1, o = {}) => {
  const parts = [[FLAME_OUT, 0.24, 0.62, 0, 0, 0.31], [FLAME_MID, 0.15, 0.46, -0.07, 0.03, 0.25], [FLAME_MID, 0.12, 0.4, 0.08, -0.04, 0.22], [FLAME_IN, 0.1, 0.32, 0, 0, 0.18]].map(([mt, r, h, dx, dz, dy], j) => {
    const m = add(flameGeo(r * s, h * s), mt, x + dx * s, y + dy * s, z + dz * s, G, { cast: false }); m.userData.noCheck = true; return { m, h: h * s, rest: Float32Array.from(m.geometry.attributes.position.array), j }; });
  const fl = parts[0].m, ph = x * 3 + z;
  anim((W, f) => { const t = f / 30, g = gust(t, ph);
    for (const { m, h, rest, j } of parts) { const p = m.geometry.attributes.position, k = 0.8 + 0.14 * Math.sin(t * (9.1 + j * 2.3) + ph + j * 1.7) + 0.1 * Math.sin(t * 23.7 + ph * 2 + j);   // each tongue licks on its own beat
      for (let i = 0; i < p.count; i++) { const yy = rest[i * 3 + 1] / h + 0.5, b = yy * yy * s * (0.2 * g + 0.05), w = Math.sin(t * (8.3 + j) + yy * 4.5 + ph + j * 2) * 0.04 * s * yy;
        p.setXYZ(i, rest[i * 3] + WIND.dir.x * b + w, rest[i * 3 + 1] * k + (k - 1) * h * 0.5, rest[i * 3 + 2] + WIND.dir.z * b + w * 0.6); }
      p.needsUpdate = true; } });
  const wp = wpos(G, x, y + 0.35 * s, z); fireLight(wp, '#ffa050', 0.55 * s, 3 + 5 * s, fl, [0, 0.1 * s, 0]); halo(G, x, y + 0.32 * s, z, 0.25 + 0.45 * s, '#ffc070', 0.35);
  if (o.sparks) emitter(wp, 'sparks', { spread: [0.2 * s, 0.4, 0.2 * s] }); if (o.embers) emitter(wp, 'embers');
  if (o.smoke) emitter([wp[0], wp[1] + 0.4 * s, wp[2]], 'smoke', { size: 0.35 * s + 0.15 }); return fl; };
const campfire = (G, x, z) => { const rs = P.rng(Math.round(x * 31 + z * 17) + 99); for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + rs() * 0.2, st = add(new THREE.IcosahedronGeometry(0.15, 1), C(pick(rs, ['#8a847a', '#7a746c', '#9a948a'])), x + Math.cos(a) * 0.5, 0.06, z + Math.sin(a) * 0.5, G);
    st.scale.set(1 + rs() * 0.4, 0.6 + rs() * 0.25, 0.9 + rs() * 0.3); st.rotation.set(rs() * 3, rs() * 3, rs() * 3); }   // rounded, blackened fire stones
  add(new THREE.CircleGeometry(0.42, 18), C('#2a221e'), x, 0.012, z, G, { cast: false }).rotation.x = -Math.PI / 2;                             // ash bed
  for (let k = 0; k < 6; k++) add(sph(0.05, 6, 5), glow('#ff8a3a', '#ff5a1a', 1.4), x + Math.cos(k * 1.7) * 0.22, 0.04, z + Math.sin(k * 1.7) * 0.2, G, { cast: false });   // glowing coals
  for (let k = 0; k < 5; k++) { const l = add(cyl(0.05, 0.06, 0.85, 6), M.woodDark, x, 0.14, z, G); l.rotation.set(Math.PI / 2 - 0.35, k * 1.25, 0); }
  flame(G, x, 0.1, z, 1.3, { sparks: 1, smoke: 1, embers: 1 }); flame(G, x + 0.18, 0.08, z - 0.1, 0.7); const wp = wpos(G, x, 0, z); lkWear(wp[0], wp[2], 2.6, 1); };
const torchOnWall = (G, x, y, z) => { add(box(0.08, 0.5, 0.08), M.woodDark, x, y, z, G); flame(G, x, y + 0.25, z, 0.55, { smoke: 1 }); };
const peak = (G, x, z, h, r, snow = true, col = '#8a8a92') => { add(new THREE.ConeGeometry(r, h, 7), C(col), x, h / 2 - 0.2, z, G, { cast: false });
  if (snow) add(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7), C('#f4f8fc'), x, h - h * 0.21 - 0.18, z, G, { cast: false }); };
/** organic mountain: a cone pushed out into ridges and gullies, snow above the snow line and on the ridges, rock below. o: { top (flat summit height), rough, snowLine } */
const rockyPeak = (G, x, z, h, r, seed, o = {}) => { const g = new THREE.ConeGeometry(r, h, 48, 22, true); g.translate(0, h / 2, 0);
  const p = g.attributes.position, rd = P.rng(seed * 53 + 7), k = [rd() * 6, rd() * 6, rd() * 6, rd() * 6], top = o.top ?? h, rough = o.rough ?? 0.45, sl = o.snowLine ?? 0.45, col = [], cs = new THREE.Color('#f4f8fc'), cr = new THREE.Color(), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), t = Y / h, ridge = Math.abs(Math.sin(a * 3 + k[0] + t * 2));
    const n = 0.45 * Math.sin(a * 5 + k[1] + t * 4) + 0.3 * Math.sin(a * 11 + k[2] - t * 7) + 0.25 * Math.sin(a * 23 + k[3] + t * 13) + 0.6 * (ridge - 0.5);
    const damp = Math.min(1, t * 5 + 0.15) * (1 - Math.max(0, (t - top / h + 0.08) / 0.08)), f = 1 + rough * n * 0.5 * Math.max(0, damp);
    const y = Math.min(top, Y + (Y < top ? n * h * 0.025 * Math.max(0, damp) : 0)); p.setXYZ(i, X * f, y, Z * f);
    const snowy = t > sl - 0.12 * n || (ridge > 0.82 && t > sl * 0.55) || y >= top - 0.01; cr.set(pick(rd, ['#7e7f88', '#6e6f78', '#8c8d96']));
    tmp.copy(snowy ? cs : cr); col.push(tmp.r, tmp.g, tmp.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return add(g, toon({ vertexColors: true, side: THREE.DoubleSide }, { wear: 0.5 }), x, 0, z, G, { cast: false }); };
const crateOf = (G, x, z, col) => { add(box(0.7, 0.35, 0.5), M.plank, x, 0.175, z, G); for (let k = 0; k < 6; k++) add(sph(0.09, 8, 6), C(col), x - 0.2 + (k % 3) * 0.2, 0.4, z - 0.1 + Math.floor(k / 3) * 0.2, G, { cast: false }); };
const bars = (G, x0, x1, z, h = 2.6, gap = 0.16) => { for (let x = x0; x <= x1 + 1e-6; x += gap) add(cyl(0.022, 0.022, h, 6), M.iron, x, h / 2, z, G, { cast: false });
  for (const y of [0.12, h - 0.1, h * 0.5]) add(box(x1 - x0 + 0.06, 0.05, 0.06), M.iron, (x0 + x1) / 2, y, z, G, { cast: false }); };
const newsCanvas = (title) => { const [c, g] = mkCanvas(256, 340); g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#2b211c'; g.font = 'bold 34px Georgia'; g.textAlign = 'center';
  g.fillText(title, 128, 44); g.fillRect(14, 56, 228, 3); g.font = 'bold 22px Georgia'; g.fillText('EXTRA! EXTRA!', 128, 92); g.fillStyle = '#6a625a';
  for (let y = 110; y < 330; y += 12) { g.fillRect(14, y, 110, 6); g.fillRect(132, y, 110, 6); } return c; };

// ===== 5. CAMP: army camp on a battlefield (tents, cannons, palisade, campfire, flag, hills) =====
const setCamp = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 5);
  add(tbox(70, 0.2, 50, 3), texM(P.dirt(81), 20, 14, '#b8a078'), 0, -0.1, -5, G, { cast: false });
  for (let k = 0; k < 14; k++) { const m = add(sph(6 + r() * 6, 16, 8), C(pick(r, ['#7f9a5a', '#6f8a52', '#8aa266'])), -40 + k * 6 + r() * 3, -3.5, -26 - r() * 10, G, { cast: false }); m.scale.y = 0.35; }
  for (let lx = -12; lx <= 12; lx += 0.45) { const h = 2.0 + r() * 0.4; add(cyl(0.17, 0.19, h, 7), M.wood, lx, h / 2, -7.5, G); add(new THREE.ConeGeometry(0.17, 0.4, 7), M.wood, lx, h + 0.2, -7.5, G); }
  for (const [tx, tz, ry, s] of [[-6.5, -4.2, 0.3, 1], [-2.8, -5.2, 0, 1.1], [5.6, -4.6, -0.3, 1], [8.8, -2.4, -0.7, 0.9]]) tentAt(G, tx, tz, ry, s, pick(r, ['#e8dcc0', '#d8ccb0', '#f0e8d4']));
  if (!o.farm) { campfire(G, 0.6, 0.4); for (const [lx, lz, ry] of [[-0.9, 0.9, 0.4], [1.9, 1.2, -0.5]]) { const l = add(cyl(0.18, 0.18, 1.4, 8), M.woodDark, lx, 0.18, lz, G); l.rotation.set(0, ry, Math.PI / 2); } }
  else for (const [hx, hz] of [[3.4, -1.6], [4.4, -1.2], [3.9, -0.6]]) { const hb = add(cyl(0.45, 0.45, 0.9, 16), C('#d9b860'), hx, 0.45, hz, G); hb.rotation.z = Math.PI / 2; }   // hay bales on the farm
  if (!o.farm) { cannonAt(G, -5.2, 1.6, 0.4); cannonAt(G, 6.8, 2.0, -0.5); ballPile(G, -6.4, 2.6); ballPile(G, 7.8, 3.0); }   // o.farm: the same field without the guns
  else { handCart(G, -5.6, 1.8, 0.4); mkBarrel(G, 6.8, 2.0); mkCrate(G, 7.4, 2.6, 0.5); }
  mkBarrel(G, 3.6, -2.2); mkBarrel(G, 4.2, -2.6, 0.85); mkCrate(G, -3.6, -1.8, 0.6, 0, 0.3); mkCrate(G, -3.0, -2.2, 0.5);
  add(cyl(0.05, 0.05, 6, 6), M.woodDark, 2.6, 3, -6.2, G); const flagMat = o.flag2 ? toon({ map: ctex((() => { const [c, g] = mkCanvas(64, 40); g.fillStyle = o.flag; g.fillRect(0, 0, 64, 20); g.fillStyle = o.flag2; g.fillRect(0, 20, 64, 20); return c; })()), side: THREE.DoubleSide }) : toon({ color: o.flag || '#2f5f9a', side: THREE.DoubleSide });
  const flag = add(new THREE.PlaneGeometry(1.6, 1.0, 12, 5), flagMat, 3.46, 5.4, -6.2, G, { cast: false });
  cloth(flag, { pin: 'left', amp: 0.2, freq: 1.1 });
  for (const [mx, mz, mr] of [[-3.5, 2.5, 1.6], [3.5, 2.8, 1.5], [-6, -1.5, 1.4]]) lkWear(G.position.x + mx, G.position.z + mz, mr, 1);   // trodden mud
  if (!o.farm) for (let k = 0; k < 3; k++) { const st = add(cyl(0.03, 0.03, 1.6, 5), M.woodDark, -8.6 + k * 0.25, 0.8, 4.2, G); st.rotation.z = (k - 1) * 0.25; }   // musket stack
  return sceneHandle('camp', G, o);
};

// ===== 6. DESERT: dunes, a pyramid and an obelisk, expedition tent, dig site with a stone doorway, palms =====
const setDesert = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 6), sand = C('#e8c88a');
  const rip = (() => { const [c, g] = mkCanvas(512, 512), rr = P.rng(93); g.fillStyle = '#f0d29a'; g.fillRect(0, 0, 512, 512);          // wind ripples in the sand
    for (let y = 0; y < 512; y += 1) for (let x = 0; x < 512; x += 8) { const v = Math.sin(y * 0.16 + Math.sin(x * 0.02 + y * 0.01) * 2.4) * 0.5 + 0.5; g.fillStyle = `rgba(${150 + v * 90},${120 + v * 80},${85 + v * 60},0.4)`; g.fillRect(x, y, 8, 1); }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(120,90,50,${rr() * 0.15})`; g.fillRect(rr() * 512, rr() * 512, 2, 2); } return P.tex(c, 12, 9); })();
  add(tbox(120, 0.2, 90, 4), toon({ map: rip, bumpMap: rip, bumpScale: 8, color: '#efe2c6' }, { wear: 0.6, pom: 0.025 }), 0, -0.1, -20, G, { cast: false });
  for (let k = 0; k < 9; k++) lkWear(G.position.x - 3.8 + k * 0.8, G.position.z - 1.2 - k * 0.25, 0.42, 0.9);
  const fpS = C('#c8a874'); for (let k = 0; k < 22; k++) { const t = k / 21, sd = k % 2 ? 0.1 : -0.1, fp = add(new THREE.CircleGeometry(0.07, 10), fpS, -3.8 + t * 6.6 + sd * 0.3, 0.006 + k * 0.0002, -1.0 - t * 2.2 + sd, G, { cast: false });   // footprints to the dig
    fp.rotation.set(-Math.PI / 2, 0, -1.25); fp.scale.set(1, 1.9, 1); }                                  // footprints to the dig
  for (let k = 0; k < 12; k++) { const m = add(sph(5 + r() * 7, 16, 8), C(pick(r, ['#e8c88a', '#e0bc7a', '#f0d49a'])), -45 + k * 8 + r() * 4, -2.5, -14 - r() * 30, G, { cast: false }); m.scale.set(1.6, 0.3, 1); }
  const pyrM = relief(texM(P.stone(92, 40, 30, 70, 64, 32), 1, 1, '#e8d0a0'), 0.05); pyrM.userData.lk.wear = 1.7;
  { const rp = P.rng(95), bl = [], N = 13; for (let k = 0; k < N; k++) { const side = 22 * (1 - k / (N + 0.6)), y0 = k * 1.05;     // stepped courses of real, worn blocks
      bl.push([side - 0.5, 1.05, side - 0.5, 0, y0 + 0.525, 0, 0]);
      for (const [ex, ez, rot] of [[1, 0, 0], [-1, 0, 0], [0, 1, Math.PI / 2], [0, -1, Math.PI / 2]]) for (let t = -side / 2 + 0.6; t < side / 2 - 0.5; t += 1.25) {
        if (rp() < 0.12) continue; const inset = rp() * 0.35, bw = 1.1 + rp() * 0.2, h = 0.98 - rp() * 0.12;
        bl.push(ez ? [bw, h, 0.9, t, y0 + h / 2, ez * (side / 2 - 0.45 - inset), 0] : [0.9, h, bw, ex * (side / 2 - 0.45 - inset), y0 + h / 2, t, 0]); } }
    const py = add(mergeBoxes(bl), pyrM, -6, 0, -38, G); py.rotation.y = Math.PI / 4; py.castShadow = true; }
  add(new THREE.ConeGeometry(7, 6, 4), C('#d8c090'), 18, 3, -46, G, { cast: false }).rotation.y = 0.5;
  { const ob = [], ro = P.rng(96); for (let k = 0; k < 7; k++) { const w = 0.95 - k * 0.06; ob.push([w + (ro() - 0.5) * 0.03, 0.9, w + (ro() - 0.5) * 0.03, (ro() - 0.5) * 0.02, 0.45 + k * 0.93, (ro() - 0.5) * 0.02, (ro() - 0.5) * 0.03]); }   // obelisk of stacked, slightly shifted blocks
    add(mergeBoxes(ob), relief(texM(P.stone(97, 38, 20, 72, 64, 64), 1, 1, '#e0ccaa'), 0.03), 6.5, 0, -9, G); add(new THREE.ConeGeometry(0.4, 0.7, 4), C('#e6c25a'), 6.5, 6.85, -9, G).rotation.y = Math.PI / 4; }
  const T = tentAt(G, -4.6, -2.6, 0.35, 1.2, '#f0e6d0'); for (const k of [-1, 1]) add(box(2.9, 0.06, 0.4), C('#b5243a'), 0, 0.9 + k * 0.4, 1.3, T, { cast: false });
  mkTable(G, -2.0, -0.2, 1.4, 0.8, 0.76, M.woodLight); mkPapers(G, -2.1, 0.8, -0.2, 3, 11); mkCrate(G, -0.6, -1.2, 0.55); mkCrate(G, -0.2, -1.6, 0.45, 0, 0.5);
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const m = add(sph(0.9, 10, 6), sand, 3.2 + Math.cos(a) * 1.9, -0.25, -3.4 + Math.sin(a) * 1.3, G, { cast: false }); m.scale.y = 0.45; }   // dig ring
  add(box(1.9, 2.0, 0.6), C('#c8b088'), 3.2, 0.6, -4.0, G); add(box(0.9, 1.4, 0.62), C('#3a2a1e'), 3.2, 0.5, -3.99, G, { cast: false }); add(box(2.2, 0.35, 0.7), C('#b89c74'), 3.2, 1.75, -4.0, G);
  for (const [px, pz, s] of [[10, -4, 1.1], [11.5, -5.5, 0.9], [-10, -6, 1]]) mkPalmTree(G, px, pz, s, 0.25);
  add(cyl(0.02, 0.02, 1.4, 4), M.woodDark, 1.6, 0.7, -1.4, G); add(cyl(0.02, 0.02, 1.4, 4), M.woodDark, 4.8, 0.7, -1.6, G);
  rope(G, [1.6, 1.32, -1.4], [4.8, 1.32, -1.6], { sag: 0.2, amp: 0.06, r: 0.01, mat: C('#c9a86a') });                                       // dig rope in the wind
  return sceneHandle('desert', G, o);
};

// ===== 7. CASTLE: curtain wall with crenels, two round towers, gatehouse with portcullis, moat and drawbridge =====
const setCastle = (x, z, o = {}) => {
  const G = grp(x, z), stoneM = relief(texM(P.stone(101, 34, 10, 62, 96, 48), 6, 3, '#d8d0c0'), 0.04), stoneT = relief(texM(P.stone(102, 30, 10, 58, 96, 48), 3, 4, '#d0c8b8'), 0.04);
  const grT = P.tex(P.grass(103), 75, 15), gr = toon({ map: grT, bumpMap: grT, bumpScale: 4, color: '#7a8a60' }, { wear: 1.2 });                                                                                // ground on both banks, a real moat between them
  add(tbox(300, 0.2, 52.3, 3), gr, 0, -0.1, 23.85, G, { cast: false }); add(tbox(300, 0.2, 52.1, 3), gr, 0, -0.1, -33.95, G, { cast: false });   // banks: z > -2.3 and z < -7.9
  add(box(300, 0.2, 5.6), C('#3e3a2c'), 0, -1.3, -5.1, G, { cast: false });                                                       // muddy bottom
  for (const bz of [-2.42, -7.78]) add(tbox(300, 1.3, 0.25, 1.2), stoneM, 0, -0.65, bz, G, { cast: false });                       // stone banks
  waterPlane(300, 5.4, G.position.x, -0.3, G.position.z - 5.1, world).userData.noCheck = true; foamAt(G.position.x, G.position.z - 5.1, 1.9, 2.9);
  add(box(28, 7, 2.2), stoneM, 0, 3.5, -10, G, { cast: false });                                                                                 // curtain wall
  for (let k = -13.5; k <= 13.5; k += 1.2) if (Math.abs(k) > 2.4) add(box(0.7, 0.8, 2.3), stoneM, k, 7.4, -10, G, { cast: false });
  for (const s of [-1, 1]) { add(cyl(3, 3.3, 10, 16), stoneT, s * 14, 5, -10, G, { cast: false }); add(new THREE.ConeGeometry(3.6, 4, 16), C('#3f4a6a'), s * 14, 12, -10, G, { cast: false });
    for (let k = 0; k < 4; k++) facadeWin(G, s * 14 + (k - 1.5) * 0, 3 + k * 2, -6.9, 0.4, 0.9, { frame: C('#8a8478'), glass: '#1f1a22' }); }
  add(box(6, 9, 3.2), stoneM, 0, 4.5, -9.6, G, { cast: false });                                                                                 // gatehouse
  for (let k = -2.6; k <= 2.6; k += 1.04) add(box(0.7, 0.8, 3.3), stoneM, k, 9.4, -9.6, G, { cast: false });
  add(box(3.0, 4.2, 0.1), C('#1f1a22'), 0, 2.1, -7.95, G, { cast: false }); bars(G, -1.35, 1.35, -7.85, 3.0, 0.27);
  const br = add(tbox(3.2, 0.2, 6.0, 1.2), M.plank, 0, 0.0, -5.0, G);                                                         // drawbridge over the moat                                                    // drawbridge
  for (const s of [-1, 1]) rope(G, [s * 1.5, 0.12, -2.2], [s * 1.5, 5.5, -7.9], { sag: 0.12, amp: 0.02, r: 0.035, seg: 18, mat: M.iron });   // drawbridge chains
  for (const s of [-1, 1]) { torchOnWall(G, s * 2.2, 2.6, -7.85); hangBanner(G, s * 7, 4.6, -8.85, 1.4, 3.2, o.banner?.[0] || '#2f4a7a', o.banner?.[1] || '#e6c25a', s < 0 ? 'crown' : 'sun'); }
  const rq = P.rng(104), stones = [], towerSt = [];                                                                                    // real stones standing out of the masonry
  for (const s of [-1, 1]) for (let k = 0; k < 120; k++) { const a = rq() * Math.PI * 2, yy = 0.4 + rq() * 9.2, dp = 0.05 + rq() * 0.03, r = 3.3 - 0.3 * yy / 10 + dp / 2 - 0.025;
    if (Math.sin(a) < -0.3) continue; if (Math.abs(a - Math.PI / 2) < 0.32 && [3, 5, 7, 9].some((wy) => Math.abs(yy - wy) < 0.85)) continue;   // keep every window clear
    towerSt.push([0.45 + rq() * 0.25, 0.34 + rq() * 0.1, dp, s * 14 + Math.cos(a) * r, yy, -10 + Math.sin(a) * r, Math.PI / 2 - a]); }   // flat to the curve, barely proud
  for (const [cx_, w_] of [[-3, 0], [3, 0], [-14, 0], [14, 0]]) for (let yy = 0.25; yy < 7; yy += 0.5) { const lg = (Math.round(yy * 2) % 2) ? 0.9 : 0.55;   // quoins on the gatehouse corners
    if (Math.abs(cx_) === 3) stones.push([lg, 0.44, 0.1, cx_ - Math.sign(cx_) * lg / 2 + Math.sign(cx_) * 0.04, yy, -7.98, 0]); }
  for (let k = -12.5; k <= 12.5; k += 1.05) for (let yy = 0.3; yy < 6.6; yy += 0.95) if (Math.abs(k) > 3.4 && rq() < 0.35) stones.push([0.8 + rq() * 0.3, 0.4, 0.08, k + rq() * 0.3, yy + rq() * 0.3, -8.88, 0]);
  const stM = add(mergeBoxes(stones), stoneM, 0, 0, 0, G); stM.userData.nd = flatNd;
  add(mergeBoxes(towerSt), stoneT, 0, 0, 0, G);                                                                          // tower stones keep their ink: they shape the silhouette                                     // their edges catch light but are never inked as noise
  for (const [tx, tz] of [[-12, 2], [11, 3], [-17, 0.5], [-24, -12], [22, -13], [30, 4]]) mkTree(G, tx, tz, 1.2);
  sunShaft(G, [0, 16, -3], 20, 1.5, 3.2, '#fff4dc', 0.035); sunShaft(G, [7, 16, -1], 20, 1.2, 2.8, '#fff4dc', 0.03); mkRock(G, 5, 3, 0.9); mkBush(G, -4.5, -0.7, 1); mkBush(G, 4.4, -0.9, 0.9);
  return sceneHandle('castle', G, o);
};

// ===== 8. STATION: platform with canopy and clock, tracks, a steam locomotive and a carriage =====
const setStation = (x, z, o = {}) => {   // platform on the camera side, the train waits behind the people
  const G = grp(x, z), loco = C(o.loco || '#2f4a3a');
  add(tbox(320, 0.2, 60, 2), texM(P.dirt(111), 80, 15, '#a89a88'), 0, -0.1, 0, G, { cast: false });
  add(tbox(60, 0.9, 4.2, 1.2), relief(texM(P.stone(112, 30, 8, 70, 96, 96), 17, 2, '#d8d0c4'), 0.03), 0, 0.45, 1.5, G, { cast: false });                    // platform (top 0.9, z -0.6..3.6)
  add(box(60, 0.02, 0.3), C('#f2c14e'), 0, 0.91, -0.35, G, { cast: false });
  for (const rz of [-1.9, -3.3]) add(box(320, 0.12, 0.08), M.steel, 0, 0.16, rz, G, { cast: false });
  { const sl = []; for (let lx = -159; lx <= 159; lx += 0.8) sl.push([0.25, 0.1, 2.2, lx, 0.05, -2.6, 0]); add(mergeBoxes(sl), M.woodDark, 0, 0, 0, G, { cast: false }); }   // sleepers to the horizon
  for (let k = -25; k <= 25; k += 5) add(cyl(0.12, 0.14, 4.2, 10), M.iron, k, 3.0, -0.2, G);
  add(box(54, 0.15, 4.8), C('#6a5a4a'), 0, 5.15, 1.4, G, { cast: false }); add(box(54, 0.45, 0.1), C('#8a6a4a'), 0, 4.88, 3.75, G, { cast: false });
  add(tbox(70, 7, 0.4, 2), M.brick, 0, 3.5, -6.2, G, { cast: false }); add(box(70.4, 0.4, 0.7), M.cream, 0, 7.1, -6.0, G, { cast: false });   // the station front, its whole length
  for (let k = -32; k <= 32; k += 4) { facadeWin(G, k, 3.4, -6.0, 1.1, 2.0, { frame: M.cream }); add(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 20, 1, false, 0, Math.PI), M.cream, k, 4.4, -5.98, G, { cast: false }).rotation.set(Math.PI / 2, 0, Math.PI / 2); }
  for (const s_ of [-1, 1]) for (let k = 0; k < 6; k++) { const bh = 6 + (k * 37 % 9); add(tbox(9, bh, 8, 3), k % 2 ? M.brickDark : M.brick, s_ * (42 + k * 11), bh / 2, -12 - (k % 3) * 4, G, { cast: false }); }   // the town beyond
  const clk = new THREE.Group(); clk.position.set(0, 4.3, 1.2); G.add(clk); add(cyl(0.45, 0.45, 0.16, 24), C('#26262c'), 0, 0, 0, clk).rotation.x = Math.PI / 2;
  add(new THREE.CircleGeometry(0.38, 24), C('#f4f0e8'), 0, 0, 0.09, clk, { cast: false }); const hand = add(box(0.03, 0.3, 0.02), M.black, 0, 0.12, 0.1, clk, { cast: false });
  anim((W, f) => { hand.rotation.z = -f * 0.01; hand.position.set(0.12 * Math.sin(f * 0.01), 0.12 * Math.cos(f * 0.01), 0.1); });
  sign([[o.name || 'KING’S CROSS', 1]], 3.2, 0.5, G, 6, 4.3, 1.2, 0, { bg: '#26304d', fg: '#f4f0e8', border: '#f4f0e8' });
  for (const bx of [-9, 9]) mkBench(G, bx, 3.0, 2.2, 0).position.y = 0.9;
  for (let k = -12; k <= 12; k += 4) lkWear(G.position.x + k, G.position.z + 1.4, 1.6, 0.8);
  for (let k = -15; k <= 15; k += 10) sunShaft(G, [k, 5.1, 3.9], 6, 0.8, 1.6, '#fff2d8', 0.06);   // sun slanting under the canopy edge
  mkCrate(G, -3.6, 2.6, 0.5, 0.9, 0.2); mkCrate(G, -3.1, 2.8, 0.4, 0.9, 0.6); mkBarrel(G, 12, 2.4, 0.8, 0.9);
  const L = new THREE.Group(); L.position.set(-7, 0.2, -2.6); G.add(L);                                                                         // locomotive, nose to -x
  add(cyl(0.85, 0.85, 5.2, 18), loco, 0, 1.3, 0, L).rotation.z = Math.PI / 2; add(box(2.2, 2.4, 2.0), loco, 3.4, 1.6, 0, L); add(box(2.4, 0.15, 2.3), M.black, 3.4, 2.85, 0, L);
  add(cyl(0.28, 0.36, 1.2, 12), M.black, -1.8, 2.6, 0, L); add(cyl(0.45, 0.3, 0.3, 12), M.black, -1.8, 3.3, 0, L); add(sph(0.35, 12, 8), M.brass, 0.4, 2.2, 0, L);
  add(box(0.15, 1.2, 2.0), M.black, -2.7, 0.6, 0, L); add(new THREE.ConeGeometry(0.9, 0.8, 4), C('#b5243a'), -3.0, 0.35, 0, L).rotation.set(0, Math.PI / 4, Math.PI / 2);
  const red = toon({ color: '#b5243a' }, { gloss: 0.35, wear: 0.9 }), steelR = toon({ color: '#9aa4ae' }, { gloss: 0.7, metal: 1 });
  for (const wx of [-1.6, 0, 1.6, 3.2]) for (const s_ of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(wx, 0.55, s_ * 1.0); L.add(wg);   // spoked driving wheels
    add(new THREE.TorusGeometry(0.5, 0.06, 8, 32), red, 0, 0, 0, wg); add(cyl(0.11, 0.11, 0.16, 12), M.black, 0, 0, 0, wg).rotation.x = Math.PI / 2;
    for (let k = 0; k < 10; k++) { const sp = add(cyl(0.022, 0.022, 0.94, 5), red, 0, 0, 0, wg); sp.rotation.z = k * Math.PI / 10; }
    anim((W, f) => { wg.rotation.z = -f * 0.02; }); }
  for (const s_ of [-1, 1]) { add(box(4.9, 0.07, 0.05), steelR, 0.8, 0.55, s_ * 1.13, L); add(cyl(0.04, 0.04, 0.12, 8), steelR, 0.8, 0.55, s_ * 1.1, L).rotation.x = Math.PI / 2; }   // coupling rods
  for (const bx of [-2.0, -0.8, 0.4, 1.6]) add(new THREE.TorusGeometry(0.86, 0.035, 6, 32), M.brass, bx, 1.3, 0, L).rotation.y = Math.PI / 2;   // boiler bands
  add(sph(0.3, 14, 10), M.brass, -0.6, 2.15, 0, L); add(box(0.5, 0.5, 0.12), glassOf('#2e3f52'), 3.4, 2.2, 1.01, L, { cast: false }); add(box(0.5, 0.5, 0.12), glassOf('#2e3f52'), 3.4, 2.2, -1.01, L, { cast: false });
  for (const s_ of [-1, 1]) { add(cyl(0.08, 0.08, 0.35, 10), M.black, -2.95, 0.75, s_ * 0.7, L).rotation.z = Math.PI / 2; add(cyl(0.17, 0.17, 0.05, 14), M.iron, -3.13, 0.75, s_ * 0.7, L).rotation.z = Math.PI / 2; }   // buffers
  add(cyl(0.75, 0.75, 0.06, 28), M.black, -2.62, 1.3, 0, L).rotation.z = Math.PI / 2;                                                                 // smokebox door
  add(sph(0.2, 10, 8), glow('#fff6d0', '#ffd27a', 1.2), -2.75, 1.5, 0, L, { cast: false });
  const fw = wpos(L, -1.8, 3.5, 0); emitter(fw, 'steam', { puff: 1.3 }); emitter([fw[0], fw[1] + 0.3, fw[2]], 'smoke', { col: '#4a4644', alpha: 0.28, size: 0.6, puff: 1.3 });   // steam and coal smoke
  const vw = wpos(L, 1.6, 0.4, 1.1); emitter(vw, 'steam', { vel: [0, 0.4, 0.9], size: 0.35, alpha: 0.3, life: 1.6, puff: 0.6 });
  const car = new THREE.Group(); car.position.set(2.6, 0.2, -2.6); G.add(car); add(box(7, 2.3, 2.2), C(o.car || '#7a2a24'), 0, 1.75, 0, car); add(box(7.2, 0.2, 2.4), M.black, 0, 3.0, 0, car);
  for (let k = -2.6; k <= 2.6; k += 1.3) facadeWin(car, k, 1.95, 1.1, 0.8, 0.7, { frame: C('#d9a845'), glass: '#2e3f52' });
  for (const wx of [-2.5, 2.5]) for (const s_ of [-1, 1]) { const wh = add(cyl(0.4, 0.4, 0.1, 16), M.black, wx, 0.4, s_ * 1.0, car); wh.rotation.x = Math.PI / 2; }
  return sceneHandle('station', G, o);
};

// ===== 9. MARKET: town square with a fountain, striped stalls, fruit crates, bunting, low houses =====
const setMarket = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 9);
  add(tbox(40, 0.2, 30, 1.2), relief(texM(P.stone(121, 32, 12, 64, 48, 32), 14, 10, '#e0d4c0'), 0.045, 0.1), 0, -0.1, -2, G, { cast: false });
  sunShaft(G, [-4, 9, -6], 13, 1.2, 2.6, '#fff4dc', 0.04); sunShaft(G, [5, 9, -5], 13, 1.0, 2.4, '#fff4dc', 0.035);   // sun between the roofs
  for (let k = -14; k < 14;) { const w = 3 + r() * 1.5, h = 4.5 + r() * 2.5, cx = k + w / 2; add(tbox(w, h, 0.6, 2), pick(r, [texM(P.plaster(122, 40), 2, 2, '#f0dcc0'), texM(P.plaster(123, 18), 2, 2, '#e8c0a8'), texM(P.plaster(124, 190), 2, 2, '#d0e0e0')]), cx, h / 2, -10, G, { cast: false });
    add(new THREE.ConeGeometry(w * 0.75, 1.6, 4), M.copper, cx, h + 0.8, -10, G, { cast: false }).rotation.y = Math.PI / 4;
    facadeWin(G, cx - w * 0.22, 2.9, -9.7, 0.6, 0.9, { shutters: '#3f6f4a' }); facadeWin(G, cx + w * 0.22, 2.9, -9.7, 0.6, 0.9, { shutters: '#3f6f4a' }); mkDoor(G, cx, -9.68, 0, pick(r, ['#5a2a2a', '#2f4a3a', '#2a3a5a']), 0.9, 2.0); k += w + 0.1; }
  const bm = toon({ color: '#d8d0c0', side: THREE.DoubleSide }, { wear: 1.2 });
  add(new THREE.CylinderGeometry(1.7, 1.75, 0.55, 48, 1, true), bm, 0, 0.275, -3, G); add(new THREE.CylinderGeometry(1.46, 1.46, 0.3, 48, 1, true), bm, 0, 0.4, -3, G);
  add(new THREE.RingGeometry(1.46, 1.7, 48), bm, 0, 0.55, -3, G).rotation.x = -Math.PI / 2;
  const fw = new THREE.Mesh(new THREE.CircleGeometry(1.45, 48), waterMat); fw.rotation.x = -Math.PI / 2; fw.position.set(G.position.x, 0.48, G.position.z - 3); fw.userData.nd = waterNd; fw.userData.noCheck = true; world.add(fw);   // water stays inside the basin
  emitter(wpos(G, 0, 2.3, -3), 'fountain'); emitter(wpos(G, 0, 2.3, -3), 'fountain', { vel: [0, 1.4, 0], spread: [0.9, 0.1, 0.9], n: 90 }); foamAt(G.position.x, G.position.z - 3, 0.35, 0.35);
  lkWear(G.position.x, G.position.z - 3, 3.0, 1.1);
  add(cyl(0.2, 0.3, 1.6, 10), C('#d8d0c0'), 0, 1.1, -3, G); add(cyl(0.6, 0.2, 0.3, 14), C('#d8d0c0'), 0, 1.95, -3, G); add(sph(0.18, 10, 8), C('#d8d0c0'), 0, 2.25, -3, G);
  const stall = (sx, sz, ry, cols, fruit) => { const g = new THREE.Group(); g.position.set(sx, 0, sz); g.rotation.y = ry; G.add(g);
    add(box(2.4, 0.9, 1.0), M.wood, 0, 0.45, 0, g); for (const ex of [-1.15, 1.15]) for (const ez of [-0.45, 0.45]) add(box(0.08, 2.4, 0.08), M.woodDark, ex, 1.2, ez, g);
    for (let i = 0; i < 6; i++) { const sl = add(box(0.42, 0.05, 1.5), C(cols[i % 2]), -1.05 + i * 0.42, 2.45, 0.15, g, { cast: false }); sl.rotation.x = -0.25; const ph = sx + i;
      anim((W, f) => { sl.rotation.x = -0.25 + 0.05 * gust(f / 30, ph) * Math.sin(f / 30 * 6.5 + i); }); }
    basket(g, -0.75, 0.75, fruit[0]); basket(g, 0.7, 0.8, fruit[2]);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) add(sph(0.08, 8, 6), C(fruit[i]), -0.8 + i * 0.75 + (k % 2) * 0.16, 0.96, -0.15 + Math.floor(k / 2) * 0.16, g, { cast: false }); return g; };
  stall(-5.2, -5.6, 0.25, ['#b5243a', '#f3ead6'], ['#d63a32', '#f2a03a', '#8fbf4a']); stall(5.2, -5.6, -0.25, ['#2f5f9a', '#f3ead6'], ['#f2c14e', '#7a4fa0', '#d63a32']);
  stall(-6.4, -1.2, 0.7, ['#3f8f4f', '#f3ead6'], ['#f2a03a', '#f2c14e', '#8fbf4a']);
  crateOf(G, 3.8, -3.6, '#d63a32'); crateOf(G, 4.6, -3.2, '#f2c14e'); mkBarrel(G, 7.4, -2.6); mkBarrel(G, -3.8, -7.2, 0.9); handCart(G, 7.2, 0.6, -0.6);
  buntingRope(G, [-8, 3.6, -8.6], [0, 3.3, -4.6], 10); buntingRope(G, [0, 3.3, -4.6], [8, 3.6, -8.6], 10);
  for (const [mx, mz] of [[-3, 0], [3, 0], [0, 2], [-5, -3], [5, -3]]) lkWear(G.position.x + mx, G.position.z + mz, 1.8, 0.8);
  return sceneHandle('market', G, o);
};

// ===== 10. PRISON: stone cell block (three barred cells, cots, high windows), guard's desk, lantern =====
const setPrison = (x, z, o = {}) => {
  const G = grp(x, z), stoneM = relief(texM(P.stone(131, 30, 8, 52, 96, 48), 4, 2, '#c8c0b4'), 0.04);
  mkRoom(G, { w: 12, d: 9, h: 4.2, floor: relief(texM(P.stone(132, 30, 6, 46, 64, 64), 6, 4, '#b8b0a4'), 0.04), wall: stoneM, skirt: C('#5a5a5a'), ceiling: stoneM }); frontWall(G, 12, 9, 4.2, stoneM, '#3a3a40');
  for (const cx of [-4, 0, 4]) { add(box(0.25, 4.2, 3.2), stoneM, cx - 2, 2.1, -2.9, G, { cast: false }); bars(G, cx - 1.75, cx + 1.75, -1.3, 4.1, 0.2);
    const cot = new THREE.Group(); cot.position.set(cx + 0.9, 0, -3.6); G.add(cot); add(box(1.8, 0.1, 0.8), M.wood, 0, 0.45, 0, cot); add(box(1.7, 0.08, 0.7), C('#8a8a7a'), 0, 0.53, 0, cot);
    for (const ex of [-0.8, 0.8]) add(box(0.08, 0.45, 0.7), M.woodDark, ex, 0.22, 0, cot);
    add(cyl(0.15, 0.12, 0.3, 10), M.ironLight, cx - 1.2, 0.15, -3.9, G); facadeWin(G, cx, 3.4, -4.38, 0.6, 0.45, { frame: C('#5a5a5a'), glass: '#9fc0e0' }); for (let bx = cx - 0.24; bx <= cx + 0.25; bx += 0.12) add(cyl(0.015, 0.015, 0.5, 5), M.iron, bx, 3.4, -4.3, G, { cast: false }); }
  add(box(12, 0.25, 0.25), stoneM, 0, 4.1, -1.3, G, { cast: false });
  mkTable(G, 3.6, 2.4, 1.4, 0.8, 0.78, M.woodDark); mkChair(G, 3.6, 3.2, Math.PI); mkCandle(G, 3.2, 0.82, 2.3); mkPapers(G, 3.9, 0.82, 2.4, 3, 13);
  add(new THREE.TorusGeometry(0.1, 0.015, 6, 14), M.brass, -5.7, 1.6, 1.0, G).rotation.y = Math.PI / 2; add(box(0.08, 0.1, 0.05), M.woodDark, -5.85, 1.72, 1.0, G);
  const piv = new THREE.Group(); piv.position.set(-1, 4.15, 0.4); G.add(piv);                                                                   // lantern on a pendulum: its light and shadows swing
  add(cyl(0.008, 0.008, 1.0, 4), M.black, 0, -0.5, 0, piv, { cast: false }); add(box(0.28, 0.06, 0.28), M.iron, 0, -1.02, 0, piv); for (const [px, pz] of [[-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11]]) add(box(0.025, 0.32, 0.025), M.iron, px, -1.2, pz, piv, { cast: false });
  add(box(0.22, 0.3, 0.22), toon({ color: '#c8a060', transparent: true, opacity: 0.35 }, { gloss: 0.9 }), 0, -1.2, 0, piv, { cast: false }); add(box(0.28, 0.05, 0.28), M.iron, 0, -1.37, 0, piv, { cast: false });
  const lm = add(sph(0.045, 10, 8), glow('#ffd890', '#ffa040', 1.2), 0, -1.24, 0, piv, { cast: false }); lm.scale.y = 1.5;
  lm.castShadow = false; halo(piv, 0, -1.22, 0, 0.3, '#ffc070', 0.1); fireLight(wpos(G, -1, 2.95, 0.4), '#ffb060', 0.55, 8, lm, [0, -0.02, 0]);
  anim((W, f) => { const t = f / 30; piv.rotation.z = 0.14 * Math.sin(t * Math.sqrt(9.8 / 1.2)); piv.rotation.x = 0.05 * Math.sin(t * 2.1 + 1); });
  for (const cx of [-4, 0, 4]) sunShaft(G, [cx, 3.4, -4.25], 6, 0.28, 0.75, '#e8f0ff', 0.12, [0, 0, 1]);   // daylight through the high windows, following the sun
  mkBench(G, -3.2, 2.8, 1.8, 0);
  return sceneHandle('prison', G, o);
};

// ===== 11. MOUNTAIN: snowfield with peaks, a climbers' camp (dome tents), ice rocks, fixed rope up the slope, summit flag =====
const setMountain = (x, z, o = {}) => {
  const G = grp(x, z), r = rngOf(o, 11), snow = C('#f4f8fc');
  const snT = P.tex((() => { const [c, g] = mkCanvas(256, 256), rs = P.rng(141); g.fillStyle = '#f4f8fc'; g.fillRect(0, 0, 256, 256);   // soft drifts, no direction
    for (let k = 0; k < 140; k++) { const x = rs() * 256, y = rs() * 256, rr = 6 + rs() * 30, gr_ = g.createRadialGradient(x, y, 0, x, y, rr); gr_.addColorStop(0, `rgba(190,205,225,${0.1 + rs() * 0.18})`); gr_.addColorStop(1, 'rgba(190,205,225,0)'); g.fillStyle = gr_; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    return c; })(), 30, 22); add(tbox(120, 0.2, 90, 4), toon({ map: snT, bumpMap: snT, bumpScale: 5, color: '#f4f8fc' }, { gloss: 0.15, wear: 0.4 }), 0, -0.1, -20, G, { cast: false });
  rockyPeak(G, -14, -38, 26, 14, 1); rockyPeak(G, 6, -46, 34, 18, 2); rockyPeak(G, 26, -40, 22, 12, 3); rockyPeak(G, -34, -30, 16, 11, 4);
  rockyPeak(G, 4, -18, 12.4, 13, 5, { top: 10.6, rough: 0.2, snowLine: 0.05 });                                                     // the climb: a flat summit to stand on
  for (let k = 0; k < 10; k++) { const m = add(new THREE.DodecahedronGeometry(0.5 + r() * 0.9, 0), C(pick(r, ['#8a8a92', '#7a7a84', '#9a9aa4'])), -10 + r() * 20, 0.1, -3 - r() * 9, G); m.rotation.set(r() * 3, r() * 3, r() * 3); m.scale.y = 0.6; }
  for (const [tx, tz, col] of [[-3.6, -2.4, '#e0583a'], [-1.0, -3.6, '#f2c14e']]) { const d = add(sph(1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), C(col), tx, 0, tz, G); d.scale.set(1.2, 0.9, 1);
    add(new THREE.CircleGeometry(0.4, 12, 0, Math.PI), C('#3a2e22'), tx, 0.02, tz + 1.05, G, { cast: false }); }
  const surf = (px, pz) => Math.min(10.6, Math.max(0, 12.4 * (1 - Math.hypot(px - 4, pz + 18) / 13)));
  const pts = [[1.5, -1.5], [3.2, -8], [3.8, -12], [4, -15.5], [4.2, -17.6]].map(([px, pz]) => V3(px, surf(px, pz) + 0.75, pz));
  for (let k = 0; k < pts.length - 1; k++) rope(G, pts[k].toArray(), pts[k + 1].toArray(), { sag: 0.3, amp: 0.2, r: 0.04, mat: C('#e8302a') });   // fixed rope whipping in the gusts
  for (let k = 0; k < 12; k++) { const q = pts[0].clone().lerp(pts[1], k / 12); lkWear(G.position.x + q.x - 0.5, G.position.z + q.z + 0.4, 0.45, 1); }   // boot track
  for (const p of pts.slice(0, 4)) add(cyl(0.035, 0.035, 1.5, 5), M.steelDark, p.x, p.y - 0.65, p.z, G);
  const fpM = C('#b8c8dc'); for (let k = 0; k < 26; k++) { const t = k / 25, fx = -1.6 + t * 3.6, fz = 1.4 - t * 6.2, sd = k % 2 ? 0.11 : -0.11;   // boot prints pressed into the snow
    const fp = add(new THREE.CircleGeometry(0.07, 10), fpM, fx + sd, 0.006 + k * 0.0002, fz, G, { cast: false }); fp.rotation.set(-Math.PI / 2, 0, 0.55); fp.scale.set(1, 1.9, 1); }
  add(cyl(0.035, 0.035, 2, 5), M.steelDark, 4, 11.6, -18, G); cloth(add(new THREE.PlaneGeometry(0.9, 0.55, 10, 4), toon({ color: o.flag || '#d63a32', side: THREE.DoubleSide }), 4.5, 12.3, -18, G, { cast: false }), { pin: 'left', amp: 0.22, freq: 1.8, k: 1.5 });
  mkCrate(G, 1.6, -1.2, 0.5); add(cyl(0.02, 0.03, 0.9, 5), M.steelDark, 2.2, 0.45, -0.6, G).rotation.z = 0.3;
  return sceneHandle('mountain', G, o);
};

// ===== 12. PRESS ROOM: newspaper works (big press, paper rolls, stacks, drying lines, type cases, desks) =====
const setPress = (x, z, o = {}) => {
  const G = grp(x, z), news = toon({ map: ctex(newsCanvas(o.paper || 'THE HERALD')) }), oily = toon({ color: '#3a4250' }, { gloss: 0.7, metal: 1, wear: 1.2 });
  const prB = relief(texM(P.stone(33, 12, 48, 48, 96, 40), 2, 1), 0.03);                                                                       // bigger, crisper bricks for this room
  mkRoom(G, { w: 14, d: 10, h: 5, floor: relief(texM(P.planks(151), 6, 4, '#a88a6a'), 0.02), wall: prB, skirt: M.woodDark, ceiling: C('#5a4636') }); frontWall(G, 14, 10, 5, prB);
  mkBeams(G, 14, 10, 5, 5);
  const PR = new THREE.Group(); PR.position.set(-3.2, 0, -2.6); G.add(PR);                                                                       // press
  for (const s of [-1, 1]) add(box(0.3, 2.6, 1.6), oily, s * 1.3, 1.3, 0, PR); add(box(2.9, 0.4, 1.6), oily, 0, 2.6, 0, PR);
  // (no ink decals: worn boards and the look layer's stains carry the dirt)
  add(box(2.3, 0.3, 1.3), M.ironLight, 0, 1.6, 0, PR); add(box(2.6, 0.15, 1.4), M.woodDark, 0, 0.95, 0.2, PR);
  for (const ry of [0.6, 1.25]) { const rl = add(cyl(0.22, 0.22, 2.4, 14), C('#26262c'), 0, ry, 1.0, PR); rl.rotation.z = Math.PI / 2; }
  const wheel = add(new THREE.TorusGeometry(0.75, 0.06, 8, 24), oily, 1.5, 1.4, 0, PR); wheel.rotation.y = Math.PI / 2;
  for (let k = 0; k < 6; k++) { const sp = add(cyl(0.03, 0.03, 1.5, 6), oily, 1.5, 1.4, 0, PR); sp.rotation.x = k * Math.PI / 6; anim((W, f) => { sp.rotation.x = k * Math.PI / 6 + f * 0.05; }); }
  anim((W, f) => { wheel.rotation.x = f * 0.05; });
  for (const [rx, rz] of [[0.4, -3.9], [1.4, -3.9]]) { const rl = add(cyl(0.45, 0.45, 1.2, 18), C('#f3ecd8'), rx, 0.45, rz, G); rl.rotation.x = Math.PI / 2; }
  for (const [sx, sz, n] of [[2.6, -1.6, 9], [3.2, -1.2, 6], [-0.6, 0.4, 7]]) for (let k = 0; k < n; k++) { const m = add(box(0.55, 0.04, 0.75), k === n - 1 ? news : M.cream, sx, 0.02 + k * 0.045, sz, G, { cast: false }); m.rotation.y = (k % 3) * 0.04; }
  const pageM = toon({ map: news.map, side: THREE.DoubleSide });
  for (const lz of [-0.5, 1.2]) { rope(G, [-6.8, 3.405, lz], [6.8, 3.405, lz], { sag: 0, amp: 0.006, r: 0.012, seg: 30, mat: C('#3a3a40') });   // taut drying wire
    for (let k = -6; k <= 6; k += 1.1) { const pg = add(new THREE.PlaneGeometry(0.5, 0.68, 3, 6), pageM, k, 3.04, lz, G, { cast: false }); cloth(pg, { pin: 'top', amp: 0.05, freq: 0.5, k: 0.6 });
      for (const px of [-0.17, 0.17]) add(box(0.03, 0.09, 0.03), M.woodLight, k + px, 3.38, lz, G, { cast: false }); } }   // clothes pins   // front pages swaying in the draught
  const TC = new THREE.Group(); TC.position.set(5.2, 0, -4.6); G.add(TC); add(box(2.6, 1.9, 0.5), M.wood, 0, 0.95, 0, TC);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) add(box(0.36, 0.3, 0.05), M.woodDark, -1.05 + i * 0.42, 0.4 + k * 0.42, 0.26, TC, { cast: false });
  mkTable(G, 3.4, 1.6, 1.6, 0.8, 0.76, M.woodDark); mkChair(G, 3.4, 2.4, Math.PI); add(box(0.5, 0.18, 0.4), M.black, 3.3, 0.88, 1.55, G); add(box(0.46, 0.03, 0.12), C('#f3ecd8'), 3.3, 1.02, 1.4, G).rotation.x = -0.6;
  mkLamp(G, 3.9, 0.8, 1.4); mkHangLamp(G, -3.2, 5, -1.0, 1.4); mkHangLamp(G, 2.4, 5, 0.2, 1.4);
  for (const wx of [-4, 0, 4]) { mkWindow(G, wx, 3.2, -4.88, 0, 1.4, 1.4, true); sunShaft(G, [wx, 3.2, -4.7], 6, 0.6, 1.1, '#fff2d8', 0.06, [0, 0, 1]); }
  return sceneHandle('press', G, o);
};

// ===== Christmas pieces (any scene): tree, wreath, gifts, bulb strings, a reindeer, a radar board, a rocket, a Gemini capsule =====
const XM = { red: C('#c8242c'), green: C('#2f6f3a'), dark: C('#1f4a2a'), gold: toon({ color: '#e6c25a' }, { gloss: 0.8, metal: 1 }) };
const xmasTree = (G, x, z, h = 2.6, y = 0) => { const t = new THREE.Group(); t.position.set(x, y, z); G.add(t);
  add(cyl(0.1, 0.12, h * 0.15, 8), M.woodDark, 0, h * 0.075, 0, t); add(box(0.5, 0.3, 0.5), XM.red, 0, 0.15, 0, t);
  for (let k = 0; k < 4; k++) { const r = h * (0.36 - k * 0.075), hh = h * 0.34; add(new THREE.ConeGeometry(r, hh, 12), k % 2 ? XM.green : XM.dark, 0, h * 0.18 + k * h * 0.19 + hh / 2, 0, t); }
  const cols = ['#d63a32', '#f2c14e', '#3a6fd1', '#f7f7f4', '#e07ad0'], rg = P.rng(Math.round(x * 13 + z * 7) + 5);
  for (let k = 0; k < 26; k++) { const a = rg() * Math.PI * 2, hy = 0.25 + rg() * 0.65, rr = h * 0.36 * (1 - (hy - 0.18) / 0.9) * 0.95;
    const b = add(sph(0.045 * h / 2.6, 8, 6), k % 3 ? toon({ color: cols[k % 5] }, { gloss: 0.9, metal: 0.5 }) : glow(cols[k % 5], cols[k % 5], 1.3), Math.cos(a) * rr, h * hy, Math.sin(a) * rr, t, { cast: false });
    if (k % 3 === 0) { const ph = k; anim((W, f) => { b.visible = Math.sin(f * 0.15 + ph) > -0.6; }); } }
  const star = add(new THREE.OctahedronGeometry(h * 0.06), glow('#fff1a0', '#f2c14e', 1.6), 0, h * 1.0, 0, t, { cast: false }); halo(t, 0, h * 1.0, 0, h * 0.12, '#ffe08a', 0.4);
  anim((W, f) => { star.rotation.y = f * 0.03; }); return t; };
const wreath = (G, x, y, z, s = 0.35, ry = 0) => { const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.y = ry; G.add(w);
  add(new THREE.TorusGeometry(s, s * 0.28, 8, 24), XM.green, 0, 0, 0, w); for (let k = 0; k < 6; k++) add(sph(s * 0.09, 6, 5), XM.red, Math.cos(k) * s, Math.sin(k) * s, s * 0.2, w, { cast: false });
  add(box(s * 0.5, s * 0.3, 0.02), XM.red, 0, -s, s * 0.15, w, { cast: false }); return w; };
const giftPile = (G, x, z, n = 5, y = 0) => { const rg = P.rng(Math.round(x * 31 + z) + 3), cols = ['#c8242c', '#2f6f3a', '#3a6fd1', '#f2c14e', '#7a4fa0'];
  for (let k = 0; k < n; k++) { const s = 0.22 + rg() * 0.2, gx = x + (rg() - 0.5) * 0.9, gz = z + (rg() - 0.5) * 0.6; const b = add(box(s, s * 0.8, s), C(cols[k % 5]), gx, y + s * 0.4, gz, G); b.rotation.y = rg();
    add(box(s + 0.01, s * 0.8 + 0.01, s * 0.15), XM.gold, gx, y + s * 0.4, gz, G, { cast: false }).rotation.y = b.rotation.y; } };
const xmasLights = (G, a, b, n = 14) => { const cols = ['#ff4a4a', '#ffd23a', '#4ad06a', '#4a9aff'];
  rope(G, a, b, { sag: 0.35, amp: 0.05, r: 0.01 }); const R_ = ROPES[ROPES.length - 1], bl = [];
  for (let i = 1; i < n; i++) { const m = add(sph(0.05, 8, 6), glow(cols[i % 4], cols[i % 4], 1.5), 0, 0, 0, G, { cast: false }); m.userData.noCheck = true; bl.push(m); }
  anim((W, f) => { if (!R_.pts) return; const L = R_.pts.length - 1; bl.forEach((m, i) => { const u = (i + 1) / n * L, k = Math.floor(u), q = R_.pts[k].clone().lerp(R_.pts[Math.min(L, k + 1)], u - k);
    G.worldToLocal(q); m.position.set(q.x, q.y - 0.07, q.z); m.visible = Math.sin(f * 0.2 + i * 1.7) > -0.5; }); }); };
/** a cartoon reindeer facing +x; nose: glowing red; returns the group (animate legs with W.obj) */
const reindeer = (G, x, z, s = 1, nose = true) => { const r = new THREE.Group(); r.position.set(x, 0, z); r.scale.setScalar(s); G.add(r); const fur = C('#8a5a32'), dark = C('#5a3a24');
  add(cyl(0.28, 0.28, 1.1, 12), fur, 0, 0.95, 0, r).rotation.z = Math.PI / 2; for (const [lx, lz] of [[-0.4, -0.15], [-0.4, 0.15], [0.4, -0.15], [0.4, 0.15]]) add(cyl(0.06, 0.05, 0.8, 6), dark, lx, 0.4, lz, r);
  add(cyl(0.1, 0.13, 0.45, 8), fur, 0.6, 1.3, 0, r).rotation.z = -0.6; add(sph(0.2, 12, 10), fur, 0.78, 1.55, 0, r); add(box(0.3, 0.16, 0.18), fur, 0.95, 1.5, 0, r);
  if (nose) { add(sph(0.08, 10, 8), glow('#ff3a2a', '#ff2010', 2.2), 1.1, 1.52, 0, r, { cast: false }); halo(r, 1.1, 1.52, 0, 0.25, '#ff5040', 0.5); }
  else add(sph(0.07, 8, 6), C('#2a1a12'), 1.1, 1.52, 0, r);
  for (const s_ of [-1, 1]) { add(sph(0.035, 6, 5), C('#111'), 0.9, 1.62, s_ * 0.1, r, { cast: false }); const an = new THREE.Group(), hm = C('#c9a86a'); an.position.set(0.72, 1.7, s_ * 0.08); r.add(an);
    const beam_ = [V3(0, 0, 0), V3(-0.1, 0.2, s_ * 0.12), V3(-0.04, 0.42, s_ * 0.22), V3(0.1, 0.56, s_ * 0.2)]; tube(beam_, 0.024, hm, an, 14);   // one curved beam, tines starting on it
    tube([beam_[1], V3(0.06, 0.32, s_ * 0.14), V3(0.12, 0.36, s_ * 0.12)], 0.018, hm, an, 8); tube([beam_[2], V3(-0.12, 0.54, s_ * 0.26), V3(-0.14, 0.64, s_ * 0.24)], 0.018, hm, an, 8); }
  add(sph(0.1, 8, 6), C('#f3ead6'), -0.6, 1.05, 0, r); return r; };
const radarBoardTex = (() => { let t = null; return () => t ??= (() => { const [c, g] = mkCanvas(1024, 512); g.fillStyle = '#0b1a24'; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = 'rgba(80,220,140,0.35)'; g.lineWidth = 2; for (let x = 0; x < 1024; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = 'rgba(80,220,140,0.55)'; g.beginPath(); g.moveTo(160, 90); g.bezierCurveTo(420, 40, 760, 60, 900, 150); g.lineTo(820, 260); g.bezierCurveTo(700, 330, 640, 420, 560, 470); g.lineTo(420, 430); g.bezierCurveTo(300, 360, 200, 260, 160, 90); g.fill();
  g.fillStyle = '#7dffb0'; g.font = 'bold 34px monospace'; g.fillText('CONAD  AIR  TRACK', 30, 44); for (const [px, py] of [[300, 200], [520, 160], [700, 300]]) { g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); } return ctex(c); })(); })();
/** a big tracking board on a wall (local), with a slot for a sleigh marker that W.obj can move */
const trackingBoard = (G, x, y, z, w = 5, h = 2.5, name = 'sleighMark') => { add(box(w + 0.2, h + 0.2, 0.12), M.black, x, y, z, G, { cast: false });
  const b = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: radarBoardTex(), toneMapped: false }), x, y, z + 0.07, G, { cast: false }); b.userData.noCheck = true;
  const mk = new THREE.Group(); mk.position.set(x - w * 0.3, y + h * 0.25, z + 0.1); G.add(mk);
  const [c, g] = mkCanvas(256, 128); g.fillStyle = '#ff4040'; g.font = 'bold 70px sans-serif'; g.fillText('🛷', 0, 90); g.fillStyle = '#ffffff'; g.font = 'bold 40px sans-serif'; g.fillText('SANTA', 100, 80);
  const sm = add(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, toneMapped: false }), 0, 0, 0, mk, { cast: false }); sm.userData.noCheck = true;
  obj(name, mk); return b; };
const rocket = (G, x, z, h = 16) => { const r = new THREE.Group(); r.position.set(x, 0, z); G.add(r); const white = toon({ color: '#eef0f2' }, { gloss: 0.5, metal: 0.3 });
  add(cyl(1.0, 1.0, h * 0.75, 20), white, 0, h * 0.375, 0, r); add(cyl(1.0, 1.0, 0.4, 20), C('#1f1a1c'), 0, h * 0.5, 0, r); add(new THREE.ConeGeometry(1.0, h * 0.12, 20), white, 0, h * 0.81, 0, r);
  add(cyl(0.35, 0.6, h * 0.12, 16), C('#2a2a30'), 0, h * 0.93, 0, r); for (const s_ of [-1, 1]) add(box(0.2, 2, 1.0), C('#9aa4ae'), s_ * 1.0, 1.0, 0, r);
  add(box(3, h * 0.9, 0.6), C('#c8242c'), 3.2, h * 0.45, 0, r); for (let k = 2; k < h * 0.9; k += 2) add(box(2.4, 0.15, 0.15), C('#c8242c'), 2.0, k, 0, r);
  obj('rocket', r); return r; };
const capsule = (G, x, y, z, name = 'capsule') => { const c = new THREE.Group(); c.position.set(x, y, z); G.add(c); const dark = toon({ color: '#2a2e36' }, { gloss: 0.5, metal: 0.6 });
  add(new THREE.CylinderGeometry(0.45, 1.1, 2.0, 18), dark, 0, 0, 0, c).rotation.z = Math.PI / 2; add(cyl(0.45, 0.45, 0.6, 16), dark, -1.3, 0, 0, c).rotation.z = Math.PI / 2;
  add(cyl(1.1, 1.15, 0.5, 18), C('#eef0f2'), 1.25, 0, 0, c).rotation.z = Math.PI / 2; for (const s_ of [-0.25, 0.25]) add(box(0.04, 0.25, 0.18), glassOf('#2e3f52'), -0.2, 0.42, s_, c, { cast: false });
  obj(name, c); return c; };
/** open space: black sky with stars (a big star shell) and the Earth below */
const spaceSet = (x, z) => { const G = grp(x, z); const [c, g] = mkCanvas(1024, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); const rs = P.rng(11);
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(255,255,255,${0.3 + rs() * 0.7})`; g.fillRect(rs() * 1024, rs() * 512, rs() < 0.1 ? 2 : 1, rs() < 0.1 ? 2 : 1); }
  const sh = add(new THREE.SphereGeometry(300, 32, 16), new THREE.MeshBasicMaterial({ map: ctex(c), side: THREE.BackSide, toneMapped: false, fog: false }), 0, 0, 0, G, { cast: false }); sh.userData.ndSkip = true; sh.userData.noCheck = true;
  const [ec, eg] = mkCanvas(512, 256); eg.fillStyle = '#2f6fbf'; eg.fillRect(0, 0, 512, 256); const re = P.rng(12);
  for (let k = 0; k < 40; k++) { eg.fillStyle = re() < 0.5 ? '#4f8a4a' : '#f4f8fc'; eg.beginPath(); eg.ellipse(re() * 512, re() * 256, 10 + re() * 50, 6 + re() * 25, re() * 3, 0, 7); eg.fill(); }
  const earth = add(new THREE.SphereGeometry(60, 48, 32), toon({ map: ctex(ec) }), 0, -68, -20, G, { cast: false }); earth.userData.noCheck = true; anim((W, f) => { earth.rotation.y = f * 0.0008; });
  halo(G, 0, -68, -20, 63, '#8fd0ff', 0.35); return G; };
