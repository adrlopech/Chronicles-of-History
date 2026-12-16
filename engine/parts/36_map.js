// ---------- map and route kit: a parchment map on a table, routes that draw themselves, moving tokens, dropping pins, year stamps ----------
// In src/world.js:
//   const MAP = mapBoard(G, { x, y, z, ry, w: 3.2, d: 2.2, title: 'THE MOSQUITO COAST', seed: 3,
//     land: [[[0.1, 0.2], [0.4, 0.15], ...], blobLand(0.7, 0.6, 0.12, 5)],    // polygons in map space (u right, v down, 0..1)
//     labels: [[0.2, 0.3, 'LONDON'], [0.75, 0.7, 'POYAIS', 1.3]], sea: '#9fb8b0' });
//   MAP.route('voyage', [[0.2, 0.3], [0.5, 0.5], [0.75, 0.7]], { color: '#b0302a', token: 'ship' });
//   MAP.pin('london', 0.2, 0.3, 'LONDON'); MAP.stamp('y1822', '1822', 0.8, 0.2);
// In worldAt(f): W.maps = { [MAP.name]: { routes: { voyage: t }, pins: { london: t }, stamps: { y1822: t } } }   (t 0..1, eased by you)
// Routes draw from 0 to t with the token at the tip; pins drop and bounce in; stamps slam down (pair with a camera KICK and a stinger cue).
const MAPS = {};
/** an irregular island/continent outline around (u, v), radius r, for invented or simplified coasts */
const blobLand = (u, v, r, seed = 1, n = 22, rough = 0.35) => { const rnd = P.rng(seed * 977 + 13), k = [rnd(), rnd(), rnd()];
  return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, m = 1 + rough * (0.5 * Math.sin(a * 2 + k[0] * 6) + 0.3 * Math.sin(a * 5 + k[1] * 6) + 0.2 * (rnd() - 0.5));
    return [u + Math.cos(a) * r * m * 1.15, v + Math.sin(a) * r * m * 0.85]; }); };

const mapCanvas = (o) => {
  const W = 2048, H = Math.round(2048 * o.d / o.w), [c, g] = mkCanvas(W, H), rnd = P.rng(o.seed || 1), px = (p) => [p[0] * W, p[1] * H];
  // parchment: warm base, blotches, darker burnt edges
  g.fillStyle = o.paper || '#ead6a6'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 140; const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${150 + rnd() * 40},${110 + rnd() * 30},60,${0.04 + rnd() * 0.06})`); gr.addColorStop(1, 'rgba(150,110,60,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const edge = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
  edge.addColorStop(0, 'rgba(90,50,20,0)'); edge.addColorStop(1, 'rgba(90,50,20,0.55)'); g.fillStyle = edge; g.fillRect(0, 0, W, H);
  // sea wash with ripple lines, then the land on top
  if (o.sea !== false) { g.fillStyle = o.sea || '#a9c2b4'; g.globalAlpha = 0.55; g.fillRect(W * 0.04, H * 0.05, W * 0.92, H * 0.9); g.globalAlpha = 1; }
  g.strokeStyle = 'rgba(70,40,20,0.07)'; g.lineWidth = 3; for (let y = H * 0.05; y < H * 0.95; y += 44) { g.beginPath(); for (let x = W * 0.04; x <= W * 0.96; x += 16) g.lineTo(x, y + 4 * Math.sin(x * 0.02 + y)); g.stroke(); }
  g.strokeStyle = 'rgba(70,40,20,0.1)'; g.lineWidth = 2; for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(W * k / 8, H * 0.05); g.lineTo(W * k / 8, H * 0.95); g.stroke(); g.beginPath(); g.moveTo(W * 0.04, H * k / 8); g.lineTo(W * 0.96, H * k / 8); g.stroke(); }
  for (const poly of o.land || []) {
    const pts = poly.map(px); const path = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
    for (let k = 3; k >= 1; k--) { path(); g.strokeStyle = `rgba(60,40,25,${0.08 * k})`; g.lineWidth = 10 + k * 14; g.stroke(); }   // shore halo
    path(); g.fillStyle = o.landCol || '#d9c08a'; g.fill();
    g.save(); path(); g.clip(); g.strokeStyle = 'rgba(110,80,40,0.25)'; g.lineWidth = 3;                                         // hatching
    for (let x = -H; x < W; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); } g.restore();
    path(); g.strokeStyle = '#3a2414'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
  }
  // compass rose, double border, title cartouche, labels
  const cx = W * 0.86, cy = H * 0.8, R = Math.min(W, H) * 0.09; g.strokeStyle = '#3a2414'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, l = i % 2 ? R * 0.55 : R * 1.15; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.18) * R * 0.18, cy + Math.sin(a - 0.18) * R * 0.18);
    g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.lineTo(cx + Math.cos(a + 0.18) * R * 0.18, cy + Math.sin(a + 0.18) * R * 0.18); g.closePath(); g.fillStyle = i === 0 ? '#b0302a' : '#3a2414'; g.fill(); }
  g.font = `bold ${R * 0.5}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2414'; g.fillText('N', cx, cy - R * 1.45);
  g.lineWidth = 10; g.strokeRect(W * 0.02, H * 0.025, W * 0.96, H * 0.95); g.lineWidth = 4; g.strokeRect(W * 0.035, H * 0.045, W * 0.93, H * 0.91);
  if (o.title) { let fs = H * 0.065; g.font = `bold ${fs}px Georgia, serif`; while (g.measureText(o.title).width > W * 0.6) { fs -= 4; g.font = `bold ${fs}px Georgia, serif`; }
    const tw = g.measureText(o.title).width + fs * 1.6; g.fillStyle = '#f3e4bd'; g.fillRect(W / 2 - tw / 2, H * 0.07, tw, fs * 1.6); g.strokeRect(W / 2 - tw / 2, H * 0.07, tw, fs * 1.6);
    g.fillStyle = '#3a2414'; g.fillText(o.title, W / 2, H * 0.07 + fs * 0.82); }
  for (const [u, v, txt, k = 1] of o.labels || []) { const fs = H * 0.04 * k; g.font = `italic bold ${fs}px Georgia, serif`; g.lineWidth = fs * 0.22; g.strokeStyle = 'rgba(243,228,189,0.9)';
    g.strokeText(txt, u * W, v * H); g.fillStyle = '#2a1a0e'; g.fillText(txt, u * W, v * H); }
  return c;
};

/** parchment map on a wooden board; returns the handle used by route/pin/stamp and by W.maps */
const mapBoard = (G, o = {}) => {
  o = { w: 3.2, d: 2.2, x: 0, y: 0.9, z: 0, ry: 0, name: 'map', ...o };
  const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = o.ry; G.add(g);
  add(box(o.w + 0.16, 0.06, o.d + 0.16), o.frame || M.woodDark, 0, -0.03, 0, g, { cast: false });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.d), toon({ map: ctex(mapCanvas(o)) }));
  paper.rotation.x = -Math.PI / 2; paper.position.y = 0.002; paper.receiveShadow = true; g.add(paper); text(paper);
  const at = (u, v, h = 0) => new THREE.Vector3((u - 0.5) * o.w, h, (v - 0.5) * o.d);               // map space -> board space
  const H = { name: o.name, group: g, at, world: (u, v, h = 0) => g.localToWorld(at(u, v, h)), routes: {}, pins: {}, stamps: {} };

  H.route = (key, uv, ro = {}) => {
    const curve = new THREE.CatmullRomCurve3(uv.map(([u, v]) => at(u, v, 0.006)), false, 'centripetal'), L = curve.getLength();
    const step = ro.dash ?? 0.07, n = Math.max(2, Math.floor(L / step)), mat = C(ro.color || '#b0302a');
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(step * 0.6, 0.008, ro.width ?? 0.03), mat, n); dash.userData.ndSkip = true; dash.castShadow = false; dash.frustumCulled = false;
    const q = new THREE.Object3D(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = curve.getPointAt(t), d = curve.getTangentAt(t);
      q.position.copy(p); q.rotation.set(0, -Math.atan2(d.z, d.x), 0); q.updateMatrix(); dash.setMatrixAt(i, q.matrix); }
    dash.count = 0; g.add(dash);
    let token = null; if (ro.token) { token = new THREE.Group(); g.add(token); mapToken(ro.token, token, ro.tokenScale || 1); token.visible = false; }
    H.routes[key] = { curve, dash, n, token };
  };
  H.pin = (key, u, v, label, po = {}) => {
    const p = new THREE.Group(); p.position.copy(at(u, v)); g.add(p);
    add(cyl(0.008, 0.002, 0.22, 6), M.steel, 0, 0.11, 0, p, { cast: false }); add(sph(0.05, 12, 10), C(po.color || '#c0302a'), 0, 0.24, 0, p);
    let lab = null; if (label) { lab = sign([label], 0.5, 0.16, p, 0.32, 0.3, 0, -o.ry * 0, { bg: '#f3e4bd', fg: '#2a1a0e', border: '#3a2414', edgeMat: M.woodDark }); lab.rotation.x = -0.35; }
    p.visible = false; H.pins[key] = { p, lab };
  };
  H.stamp = (key, text, u, v, so = {}) => {
    const [c, gg] = mkCanvas(512, 512); gg.strokeStyle = gg.fillStyle = so.color || '#b0302a'; gg.globalAlpha = 0.92;
    gg.lineWidth = 26; gg.beginPath(); gg.arc(256, 256, 220, 0, 7); gg.stroke(); gg.lineWidth = 8; gg.beginPath(); gg.arc(256, 256, 180, 0, 7); gg.stroke();
    let fs = 170; gg.font = `bold ${fs}px Georgia, serif`; while (gg.measureText(text).width > 330) { fs -= 6; gg.font = `bold ${fs}px Georgia, serif`; }
    gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(text, 256, 262);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(so.size || 0.7, so.size || 0.7), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false }));
    s.rotation.x = -Math.PI / 2; s.rotation.z = so.rot ?? -0.18; s.position.copy(at(u, v, 0.01)); s.userData.ndSkip = true; s.visible = false; g.add(s); H.stamps[key] = s;
  };
  H.update = (S = {}) => {
    for (const [k, r] of Object.entries(H.routes)) { const t = Math.max(0, Math.min(1, S.routes?.[k] ?? 0)); r.dash.count = Math.round(r.n * t); r.dash.instanceMatrix.needsUpdate = true;
      if (r.token) { r.token.visible = t > 0; if (t > 0) { const tt = Math.max(0.001, Math.min(0.999, t)), p = r.curve.getPointAt(tt), d = r.curve.getTangentAt(tt);
        r.token.position.copy(p); r.token.rotation.y = -Math.atan2(d.z, d.x); r.token.position.y += 0.012 * Math.sin(tt * 60); } } }
    for (const [k, pn] of Object.entries(H.pins)) { const t = S.pins?.[k] ?? 0; pn.p.visible = t > 0; if (t <= 0) continue;
      const b = t < 0.6 ? 1 - (t / 0.6) ** 2 : Math.abs(Math.sin((t - 0.6) / 0.4 * Math.PI)) * 0.18 * (1 - t);                     // drop, then two small bounces
      pn.p.position.y = 0.9 * b; if (pn.lab) pn.lab.scale.setScalar(Math.min(1, Math.max(0.001, (t - 0.55) / 0.3))); }
    for (const [k, st] of Object.entries(H.stamps)) { const t = S.stamps?.[k] ?? 0; st.visible = t > 0; if (t <= 0) continue;
      const e = Math.min(1, t / 0.35), s = 1 + 1.6 * (1 - e) ** 2; st.scale.setScalar(s); st.position.y = 0.01 + 0.6 * (1 - e) ** 2; st.material.opacity = Math.min(1, e * 1.4); }
  };
  MAPS[o.name] = H; anim((W) => H.update(W.maps?.[o.name])); return H;
};

/** small 3D tokens that ride a route: ship, coach, pawn (scale 1 = about 18 cm long) */
const mapToken = (kind, g, s = 1) => {
  g.scale.setScalar(s);
  if (kind === 'ship') { add(box(0.18, 0.05, 0.07), M.woodDark, 0, 0.03, 0, g); add(box(0.06, 0.04, 0.06), M.wood, -0.05, 0.07, 0, g);
    add(cyl(0.006, 0.006, 0.18, 5), M.woodDark, 0.01, 0.14, 0, g); const sail = add(box(0.004, 0.11, 0.1), M.cream, 0.015, 0.15, 0, g); sail.rotation.y = 0.2; }
  else if (kind === 'coach') { add(box(0.14, 0.07, 0.08), C('#7a2a22'), 0, 0.07, 0, g); for (const [x, z] of [[-0.05, -0.045], [0.05, -0.045], [-0.05, 0.045], [0.05, 0.045]]) { const w = add(cyl(0.025, 0.025, 0.012, 10), M.woodDark, x, 0.025, z, g); w.rotation.x = Math.PI / 2; } }
  else { add(cyl(0.03, 0.045, 0.06, 12), C('#2f5f9a'), 0, 0.03, 0, g); add(sph(0.03, 10, 8), C('#2f5f9a'), 0, 0.09, 0, g); }
};
