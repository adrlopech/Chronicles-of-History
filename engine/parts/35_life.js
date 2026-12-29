// ---------- living world: wind, cloth, emitter particles, fire light, light shafts and halos ----------
// Light preset keys: wind (0..2, default 1), windDir (degrees, 0 = +x), and the atmo presets in 40_post.js.
const WIND = { k: 1, dir: new THREE.Vector3(1, 0, 0.25).normalize() };
/** gust strength 0..~1.3 at time t (s) for a place with phase p */
const gust = (t, p = 0) => WIND.k * (0.6 + 0.28 * Math.sin(t * 0.83 + p) + 0.16 * Math.sin(t * 2.1 + p * 1.7) + 0.08 * Math.sin(t * 5.3 + p * 3.1));

// ----- cloth: flags, banners, sails, awnings, hanging papers (CPU, so ink and depth stay exact) -----
// cloth(mesh, { pin: 'left' | 'top' | 'yard', amp: 0.1, belly: 0, freq: 1, k: 1 }) on a subdivided PlaneGeometry (local x right, y up, z out)
const CLOTH = [];
const cloth = (m, o = {}) => { const g = m.geometry, p = g.attributes.position; g.computeBoundingBox(); const bb = g.boundingBox;
  const rest = Float32Array.from(p.array), W_ = bb.max.x - bb.min.x || 1, H_ = bb.max.y - bb.min.y || 1;
  CLOTH.push({ m, p, rest, bb, W_, H_, o: { pin: 'left', amp: 0.1, belly: 0, freq: 1, k: 1, ...o }, ph: m.position.x * 0.37 + m.position.z * 0.21 }); return m; };
const updateCloth = (f) => { const t = f / 30;
  for (const c of CLOTH) { if (!c.m.visible) continue; const { p, rest, bb, W_, H_, o } = c, g = gust(t, c.ph) * o.k;
    for (let i = 0; i < p.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], ux = (x - bb.min.x) / W_, uy = (y - bb.min.y) / H_;
      const u = o.pin === 'top' ? 1 - uy : o.pin === 'yard' ? 1 - uy : ux;                                         // distance from the fixed edge
      const wave = Math.sin(t * 6.2 * o.freq - u * 7 + uy * 2.2 + c.ph) * (0.6 + 0.4 * g) + 0.35 * Math.sin(t * 11 * o.freq - u * 13 + c.ph * 2);
      const ex = Math.abs(2 * ux - 1), corner = o.pin === 'yard' ? Math.min(1, (ex * Math.abs(2 * uy - 1)) ** 3 * 1.4) : 0;   // all four corners are tied: zero wind there
      let z = rest[i * 3 + 2] + o.amp * u * wave * (0.5 + 0.7 * g) * (1 - corner);
      if (o.belly) z += o.belly * (0.45 + 0.75 * g) * (1 - (2 * ux - 1) ** 2) * (1 - (2 * uy - 1) ** 2) * (1 - corner);   // sail filled by the wind, deeper in a gust
      if (o.flap) z += o.flap * u * ex ** 2 * (1 - corner) * (0.35 + 0.9 * Math.max(0, 1 - g)) * Math.sin(t * 17 * o.freq + uy * 9 + ux * 4 + c.ph);   // the free edge shivers when the wind eases
      if (o.oneSide) z = Math.max(rest[i * 3 + 2] + 0.01, z);                                                     // a sail only ever bellies away from its mast
      p.setZ(i, z); if (o.pin !== 'yard') p.setY(i, y - o.amp * 0.25 * u * u * (1 - g)); }                         // hangs a little when the wind drops
    p.needsUpdate = true; c.m.geometry.computeVertexNormals(); } };
/** sway a hanging object (lantern, rope end) around its pivot: rotation follows the gusts */
const SWAY = []; const sway = (obj3, k = 0.06) => (SWAY.push({ o: obj3, k, ph: obj3.position.x + obj3.position.z }), obj3);
const updateSway = (f) => { const t = f / 30; for (const s of SWAY) { s.o.rotation.z = s.k * Math.sin(t * 1.3 + s.ph) * (0.5 + 0.5 * gust(t, s.ph)); s.o.rotation.x = s.k * 0.4 * Math.sin(t * 0.9 + s.ph * 2); } };

// ----- emitters: sparks, smoke, steam, sea spray, fountain water (GPU points, deterministic by time) -----
const EMIT = {
  sparks:   { n: 90, life: 1.8, vel: [0, 1.5, 0], spread: [0.25, 0.4, 0.25], grav: 0, size: 0.035, grow: -0.5, col: '#ffb24a', alpha: 1, add: 1, windK: 0.5, turb: 0.45, flick: 1 },
  embers:   { n: 40, life: 3.0, vel: [0, 0.6, 0], spread: [0.3, 0.2, 0.3], grav: 0, size: 0.05, grow: -0.6, col: '#ff8a2a', alpha: 0.9, add: 1, windK: 0.6, turb: 0.3, flick: 1 },
  smoke:    { n: 50, life: 6.0, vel: [0, 0.45, 0], spread: [0.1, 0.1, 0.1], grav: 0, size: 0.45, grow: 2.6, col: '#7a7570', alpha: 0.26, add: 0, windK: 0.5, turb: 0.25, soft: 1 },
  steam:    { n: 90, life: 3.4, vel: [0, 1.5, 0], spread: [0.2, 0.25, 0.2], grav: 0, size: 0.5, grow: 3.6, col: '#f2f2f0', alpha: 0.3, add: 0, windK: 0.9, turb: 0.3, soft: 1 },
  spray:    { n: 120, life: 1.1, vel: [0, 2.4, 0], spread: [1.6, 0.9, 1.0], grav: -6.5, size: 0.07, grow: 0.5, col: '#f4fbff', alpha: 0.85, add: 0, windK: 0.6, turb: 0.1, burst: 1 },
  fountain: { n: 140, life: 0.95, vel: [0, 2.4, 0], spread: [0.55, 0.15, 0.55], grav: -6.5, size: 0.03, grow: 0, col: '#e4f4ff', alpha: 0.85, add: 0, windK: 0.15, turb: 0.02 },
};
const EMU = { t: { value: 0 }, pxScale: { value: 1000 }, wind: { value: new THREE.Vector3() } };
const emitVS = `attribute vec4 rr; uniform float t, pxScale, life, grav, size, grow, alpha, windK, turb, flick, burst, puff; uniform vec3 org, vel, spread, wind; varying float vA;
  void main(){ float ph = rr.w * life, age = mod(t + ph, life), a = age / life;
    if (burst > 0.) { float cyc = floor((t + ph) / life); age *= step(.55, fract(sin(cyc * 12.9 + rr.x * 7.) * 43758.5)); }   // spray comes in bursts
    vec3 v = vel + (rr.xyz - .5) * 2. * spread;
    vec3 p = org + v * age + vec3(0., grav, 0.) * age * age * .5 + wind * windK * age * age * .5
           + turb * age * vec3(sin(age * 2.3 + rr.x * 40.), sin(age * 1.7 + rr.y * 30.) * .4, cos(age * 2.1 + rr.z * 35.));
    vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z; gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(size * (1. + grow * a) * pxScale / max(d, .05), 1., 400.);
    vA = alpha * smoothstep(0., .1, a) * (1. - smoothstep(.55, 1., a)) * step(.001, age);
    if (flick > 0.) vA *= .6 + .4 * sin(t * 23. + rr.y * 50.);
    if (puff > 0.) { float bt = t - age; vA *= .08 + .92 * smoothstep(.1, .8, sin(bt * puff * 6.2832)); } }`;   // steam leaves in soft puffs
const emitFS = `uniform vec3 col; uniform float soft; varying float vA;
  void main(){ vec2 q = gl_PointCoord - .5; float a = soft > 0. ? exp(-dot(q, q) * 9.) : smoothstep(.5, .2, length(q));
    if (a * vA < .004) discard; gl_FragColor = vec4(col, a * vA); }`;
/** particle emitter at world position p (array), kind from EMIT, o overrides (n, vel, spread, size, col, alpha ...) */
const emitter = (p, kind, o = {}) => { const k = { ...EMIT[kind], ...o }, n = k.n, g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), rr = new Float32Array(n * 4); let s = Math.floor((p[0] * 31 + p[2] * 17) * 100) % 2147483646 + 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { pos.set(p, i * 3); rr.set([rnd(), rnd(), rnd(), i / n + rnd() / n], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rr', new THREE.BufferAttribute(rr, 4));
  const U = { ...EMU, org: { value: new THREE.Vector3(...p) }, vel: { value: new THREE.Vector3(...k.vel) }, spread: { value: new THREE.Vector3(...k.spread) },
    life: { value: k.life }, grav: { value: k.grav || 0 }, size: { value: k.size }, grow: { value: k.grow || 0 }, alpha: { value: k.alpha }, windK: { value: k.windK || 0 },
    turb: { value: k.turb || 0 }, flick: { value: k.flick || 0 }, burst: { value: k.burst || 0 }, puff: { value: k.puff || 0 }, col: { value: new THREE.Color(k.col) }, soft: { value: k.soft || 0 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: emitVS, fragmentShader: emitFS, transparent: true, depthWrite: false,
    blending: k.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  pts.frustumCulled = false; pts.userData.ndSkip = true; pts.renderOrder = 4; scene.add(pts); return pts; };

// ----- fire light: four shared point lights go to the nearest fires and flicker in strength and colour -----
const FIRES = [], fireLights = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#ffb060', 0, 8, 2); scene.add(l); return l; });
fireLights[0].shadow.mapSize.set(512, 512); fireLights[0].shadow.bias = -0.004; fireLights[0].shadow.radius = 3; fireLights[0].shadow.camera.near = 0.08;
/** a fire that lights its surroundings: world p, colour, strength, reach in metres */
/** src (optional): an object the light rides on (a flame that bends, a swinging lantern), off = point in its local space */
const fireLight = (p, col = '#ffa050', k = 1, dist = 7, src = null, off = [0, 0, 0]) => FIRES.push({ p: new THREE.Vector3(...p), c: new THREE.Color(col), k, dist, src, off: V3(...off) });
const deepFire = new THREE.Color('#ff6a1a'), tmpFC = new THREE.Color();
const placeFires = (f, L) => { const t = f / 30, cp = camera.position;
  for (const x of FIRES) if (x.src) { x.src.updateMatrixWorld(true); x.p.copy(x.src.localToWorld(x.off.clone())); }
  const near = FIRES.filter((x) => x.p.distanceTo(cp) < 30).sort((a, b) => a.p.distanceTo(cp) - b.p.distanceTo(cp)).slice(0, 4);
  fireLights.forEach((l, i) => { const x = near[i]; if (!x) { l.intensity = 0; return; } const ph = x.p.x * 1.3 + x.p.z;
    const fl = 0.78 + 0.14 * Math.sin(t * 9.1 + ph) + 0.08 * Math.sin(t * 23.7 + ph * 2) + 0.06 * Math.sin(t * 3.3 + ph);
    l.position.copy(x.p); l.distance = x.dist; l.intensity = x.k * 6 * fl; l.color.copy(tmpFC.copy(x.c).lerp(deepFire, (1 - fl) * 2.2)); });   // deep orange when it dips, bright yellow when it flares
  const sh = !!(L && L.fireShadow) && !!near[0]; if (fireLights[0].castShadow !== sh) fireLights[0].castShadow = sh; };   // one fire casts soft, dancing shadows

// ----- light you can see: soft cones (window light, lamp light) and halos around flames and lamps -----
const shaftMat = (col, a) => new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(col) }, a: { value: a }, t: EMU.t },
  vertexShader: `varying vec3 vN, vV; varying float vY; varying vec3 vW; void main(){ vY = uv.y; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 col; uniform float a, t; varying vec3 vN, vV; varying float vY; varying vec3 vW;
    float h(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    void main(){ float edge = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0., 1.), 1.8), len = pow(clamp(vY, 0., 1.), 1.3);   // clamps: a stray NaN paints black
      float motes = step(.985, h(vW * 38. + vec3(0., -t * 2., t))) * .9;                                           // dust glinting inside the beam
      gl_FragColor = vec4(col, clamp(a * edge * len * (1. + motes), 0., 1.)); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
/** a cone of light from point a (narrow end, radius r0) to point b (radius r1), local to group G */
const lightShaft = (G, a, b, r0, r1, col = '#fff2d0', alpha = 0.12) => { const A = V3(...a), B = V3(...b), len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 28, 1, true), shaftMat(col, alpha)); m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), A.clone().sub(B).normalize()); m.userData.ndSkip = true; m.userData.noCheck = true; m.renderOrder = 5; G.add(m); return m; };
const haloMat = (col, a) => new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(col) }, a: { value: a } },
  vertexShader: `varying float vE; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal), v = normalize(cameraPosition - w.xyz);
    vE = pow(max(dot(n, v), 0.), 3.); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 col; uniform float a; varying float vE; void main(){ gl_FragColor = vec4(col, a * vE); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const halo = (G, x, y, z, r = 0.6, col = '#ffd890', a = 0.5) => { const m = add(sph(r, 20, 14), haloMat(col, a), x, y, z, G, { cast: false }); m.userData.ndSkip = true; m.userData.noCheck = true; m.renderOrder = 5; return m; };

// ----- ropes: sag under their weight and swing with the gusts (rebuilt each frame, so ink and depth follow) -----
// rope(G, [x,y,z], [x,y,z], { sag: 0.15, amp: 0.08, r: 0.014, seg: 14, mat }) in G's local space (scene groups are not rotated)
const ROPES = [];
const rope = (G, a, b, o = {}) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), o.mat || M.black); m.castShadow = false; m.receiveShadow = true; G.add(m);
  ROPES.push({ m, a: V3(...a), b: V3(...b), o: { sag: 0.15, amp: 0.08, r: 0.014, seg: 14, ...o }, ph: a[0] * 0.7 + a[2] * 1.3 + b[1] * 0.9 }); return m; };
const rSide = new THREE.Vector3(), rUp = V3(0, 1, 0);
const updateRopes = (f) => { const t = f / 30;
  for (const R of ROPES) { const { a, b, o } = R, g = gust(t, R.ph); rSide.subVectors(b, a).cross(rUp); if (rSide.lengthSq() < 1e-6) rSide.set(1, 0, 0); rSide.normalize();
    const pts = []; for (let i = 0; i <= o.seg; i++) { const u = i / o.seg, sn = Math.sin(Math.PI * u), p = a.clone().lerp(b, u);
      p.y -= o.sag * 4 * u * (1 - u) * (1.15 - 0.45 * g);                                                               // the wind lifts a loose line
      p.addScaledVector(rSide, o.amp * sn * ((0.35 + 0.9 * g) * Math.sin(t * 2.2 + R.ph + u * 2.4) + 0.3 * Math.sin(t * 6.3 + R.ph * 2 + u * 7)));
      p.addScaledVector(WIND.dir, o.amp * 0.8 * sn * g); pts.push(p); }
    R.pts = pts.map((q) => R.m.parent.localToWorld(q.clone())); R.m.geometry.dispose(); R.m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), o.seg * 2, o.r, 5, false); } };
/** a beam of sunlight that follows the scene's sun: from local point a, len metres along the light. inward: [x,y,z] the way a window faces into the room
 * (the beam fades when the sun is on the other side); null for open air (gaps between buildings, breaks in the clouds). */
const SUNSHAFTS = [];
const sunShaft = (G, a, len, r0, r1, col = '#fff2d8', alpha = 0.08, inward = null) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 28, 1, true), shaftMat(col, alpha));
  m.userData.ndSkip = true; m.userData.noCheck = true; m.renderOrder = 5; G.add(m); SUNSHAFTS.push({ m, a: V3(...a), len, alpha, inward: inward && V3(...inward).normalize() }); return m; };
const sDir = new THREE.Vector3();
const placeSunShafts = (L) => { sDir.copy(LKU.lkSun.value).normalize().negate(); const k = Math.min(1, (L.sunI ?? 1) / 1.4) * (L.godRays ?? 1);
  for (const s of SUNSHAFTS) { const face = s.inward ? Math.max(0, s.inward.dot(sDir)) : 1; s.m.visible = face * k > 0.02;
    s.m.position.copy(s.a).addScaledVector(sDir, s.len / 2); s.m.quaternion.setFromUnitVectors(V3(0, 1, 0), sDir.clone().negate()); s.m.material.uniforms.a.value = s.alpha * Math.min(1, face * 1.6) * k; } };
anim((W, f) => { updateCloth(f); updateSway(f); updateRopes(f); });
/** per frame, once the camera is placed: emitter clock, point scale, wind vector, fire lights */
const setWind = (L) => { WIND.k = L.wind ?? 1; const a = rx(L.windDir ?? 15); WIND.dir.set(Math.cos(a), 0, Math.sin(a)); };   // before the world moves: cloth and ropes read it
const placeLife = (L, f) => { EMU.t.value = f / 30; EMU.pxScale.value = H / (2 * Math.tan(rx(camera.fov) / 2));
  setWind(L); EMU.wind.value.copy(WIND.dir).multiplyScalar(WIND.k * gust(f / 30) * 1.6); placeFires(f, L); placeSunShafts(L); };
