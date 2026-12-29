function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1, br = a.breath || 0; c.mesh.scale.set(s * (1 + br) * (a.flip ? -1 : 1), s * (1 - br), s);   // breathing: squash about the feet, no redraw
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set('#ffffff'); c.mat.opacity = a.alpha ?? 1; // faces stay pure white: never tinted
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    const gy = a.ground ?? DECK, h = Math.max(0, a.y - gy);                  // contact shadow: tight and dark on the floor, fades and spreads as the actor lifts
    if (a.blob !== false && h < 0.8) { c.blob.visible = true; c.blob.position.set(a.x, gy + 0.02, a.z); const k = 1 + h * 0.8;
      c.blob.scale.set(0.8 * s * k, 0.42 * s * k, 1); c.blob.material.opacity = (a.alpha ?? 1) * (1 - h / 0.8); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (o.isPoints) { if (on) { o.userData.vis0 = o.visible; o.visible = false; } else if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } return; }   // air particles: never inked
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

// ---------- tempo: output frame F shows story frame F * TEMPO (video.json "tempo", 0.75 = everything 25% slower; the voice is stretched to match) ----------
const TEMPO = __TEMPO__;
const camO = (F) => camAt(F * TEMPO);
/** only the set the camera is in (and any closer than 45 m) is drawn: long pieces such as railway tracks never cross a neighbour's floor. story.js may export SHOW_ALL_SETS = true */
const sceneGroups = world.children.filter((g) => g.userData.scene);
const showSets = (p) => { if (ST.SHOW_ALL_SETS || sceneGroups.length < 2) return; const d = sceneGroups.map((g) => Math.hypot(g.position.x - p.x, g.position.z - p.z)), m = Math.min(...d); sceneGroups.forEach((g, i) => { g.visible = d[i] === m || d[i] < 45; }); };
/** world and actors at output time F, seen from camera state C (actors face the camera) */
const stage = (F, C) => { camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  showSets(camera.position); const f = F * TEMPO, W_ = worldAt(f); worldState(W_, f); drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera); scene.updateMatrixWorld(); return W_; };

// ---------- motion blur: sub-frames across the shutter, world and actors move too (a tracked subject stays sharp) ----------
// story may export MOTION_BLUR = false | {px, max, shutter}. Readable text (sign(), text(mesh)) never smears more than 4 px.
const MBO = ST.MOTION_BLUR === false ? null : { px: 10, max: 16, shutter: 0.5, step: 5, cap: 70, ...(ST.MOTION_BLUR || {}) };
const len3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const step = (F) => { const A = camO(F), B = camO(F + 1); return len3(A.pos, B.pos) + len3(A.look, B.look) / 2; };
const isCut = (F) => { const s = step(F); return s > 1.2 && s > 4 * Math.max(step(F - 1), step(F + 1)); };   // hard cut between F and F+1: one isolated jump
/** approximate on-screen motion (px at 1920 high) between two camera states */
const screenPx = (A, B) => { const dA = A.look.map((v, i) => v - A.pos[i]), dB = B.look.map((v, i) => v - B.pos[i]);
  const la = Math.hypot(...dA), lb = Math.hypot(...dB), cos = Math.min(1, Math.max(-1, dA.reduce((s, v, i) => s + v * dB[i], 0) / (la * lb)));
  const mv = B.pos.map((v, i) => v - A.pos[i]), fw = mv.reduce((s, v, i) => s + v * dA[i], 0) / la, perp = Math.hypot(...mv.map((v, i) => v - dA[i] / la * fw));
  const fovR = rx(A.fov), turn = Math.acos(cos) / fovR, slide = perp / Math.max(la, 0.5) / fovR + Math.abs(fw) / Math.max(la, 0.5) * 0.5, zoom = Math.abs(A.fov - B.fov) / A.fov / 2, roll = Math.abs(rx((A.roll || 0) - (B.roll || 0))) * 0.5;
  return (turn + slide + zoom + roll) * H; };
const tv = new THREE.Vector3(), tsph = new THREE.Sphere();
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
/** screen points (px) of the readable text on screen at output time t: [[x, y], ...] for texts at least 45 px tall */
const textPts = (t) => { stage(t, camO(t)); const out = [];
  for (const m of TEXTS) { if (!shown(m)) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    tsph.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); tv.copy(tsph.center).project(camera);
    if (tv.z > 1 || Math.abs(tv.x) > 1 || Math.abs(tv.y) > 1) { out.push(null); continue; }
    const d = camera.position.distanceTo(tsph.center), hpx = tsph.radius / (d * Math.tan(rx(camera.fov) / 2)) * H;
    out.push(hpx > 45 ? [tv.x * W / 2, tv.y * H / 2] : null); }
  return out; };
const subframes = (F) => { if (!MBO) return [F]; let sh = MBO.shutter; const h = sh / 2;
  if (isCut(F - 1) || isCut(F)) return [F];
  const px = screenPx(camO(F - h), camO(F + h)); if (px < MBO.px) return [F];
  const a = textPts(F - h), b = textPts(F + h); let tmax = 0;                    // how far readable text itself travels on screen
  a.forEach((p, i) => { if (p && b[i]) tmax = Math.max(tmax, Math.hypot(p[0] - b[i][0], p[1] - b[i][1])); });
  if (tmax > 4) sh *= 4 / tmax;
  let len = px * sh / MBO.shutter; const cap = MBO.cap ?? 70;                       // a whip never smears more than 70 px: beyond that it reads as ghost copies
  if (len > cap) { sh *= cap / len; len = cap; }
  const n = Math.min(MBO.max, Math.ceil(len / MBO.step) + 1); if (n < 2) return [F];   // samples at most `step` px apart: one smooth smear, no stepped heads
  return Array.from({ length: n }, (_, k) => F + ((k + 0.5) / n - 0.5) * sh); };
const rtSub = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), rtAcc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const accU = { src: { value: rtSub.texture }, w: { value: 1 } };
const accScene = fs(new THREE.ShaderMaterial({ uniforms: accU, blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(src, vUv).rgb * w, 1.); }` }));
const outScene = fs(new THREE.ShaderMaterial({ uniforms: { src: { value: rtAcc.texture } }, toneMapped: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src; varying vec2 vUv; void main(){ gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); }` }));

/** one full pass (colour, normal-depth, ink, depth of field) from camera state C into target (null = screen) */
// ---------- reflections: a half-resolution mirror pass for the scene's water plane (light key reflect: y or null), and a cube map per set for glass and metal ----------
const rtRefl = new THREE.WebGLRenderTarget(W / 2, H / 2, { type: THREE.HalfFloatType }), vCam = new THREE.PerspectiveCamera(), rPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const rV = new THREE.Vector3(), rT = new THREE.Vector3(), rRot = new THREE.Matrix4(); let waterMeshes = null;
const reflectPass = (h) => {
  waterMeshes ??= (() => { const a = []; scene.traverse((o) => { if (o.isMesh && o.material === waterMat) a.push(o); }); return a; })();
  const cp = camera.position; rV.set(cp.x, 2 * h - cp.y, cp.z); rRot.extractRotation(camera.matrixWorld); rT.set(0, 0, -1).applyMatrix4(rRot).add(cp); rT.y = 2 * h - rT.y;
  vCam.position.copy(rV); vCam.up.set(0, 1, 0).applyMatrix4(rRot); vCam.up.y *= -1; vCam.lookAt(rT);
  vCam.fov = camera.fov; vCam.aspect = camera.aspect; vCam.near = camera.near; vCam.far = camera.far; vCam.updateProjectionMatrix(); vCam.updateMatrixWorld();
  LKU.lkReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vCam.projectionMatrix).multiply(vCam.matrixWorldInverse);
  rPlane.constant = -h + 0.01; waterMeshes.forEach((m) => { m.userData.rv = m.visible; m.visible = false; }); const av = atmo.visible; atmo.visible = false;
  LKU.lkReflOn.value = 0; renderer.clippingPlanes = [rPlane]; const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rtRefl); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, vCam);
  renderer.clippingPlanes = []; renderer.shadowMap.autoUpdate = au; waterMeshes.forEach((m) => { m.visible = m.userData.rv; }); atmo.visible = av;
  LKU.lkRefl.value = rtRefl.texture; LKU.lkReflY.value = h; LKU.lkReflOn.value = 1; };
const ENVS = {}; let curSet = '';
const envFor = (key) => ENVS[key] ??= (() => { const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.1, 400, rt);
  cc.position.copy(camera.position); const hid = []; cards.forEach((c) => { if (c.mesh.visible) { hid.push(c.mesh); c.mesh.visible = false; } });
  const sm = renderer.shadowMap, au = sm.autoUpdate, nu = sm.needsUpdate; sm.autoUpdate = false; sm.needsUpdate = true; LKU.lkEnvOn.value = LKU.lkReflOn.value = 0; cc.update(renderer, scene); sm.autoUpdate = au; sm.needsUpdate = nu;
  hid.forEach((m) => { m.visible = true; }); return rt; })();   // captured once per set, always from the first frame of that set (warmEnv), with its own shadows
const envSeen = new Set();
/** frames may be rendered in any order (several processes, --resume, stills): capture the set's cube map from the set's first frame, whatever frame is asked */
const warmEnv = (key, F) => { if (!key || envSeen.has(key)) return false; envSeen.add(key);
  const n = Math.ceil(TOTAL / TEMPO); let F0 = 0; while (F0 < n && shotAt(F0 * TEMPO).light !== key) F0++;
  if (F0 >= n || F0 === F) return false; window.renderFrame(F0); return true; };
const pass = (C, L, D, target, shadows) => {
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look))); placeAtmo(L); placeHeightFog(L);
  sky.position.copy(camera.position);
  renderer.shadowMap.autoUpdate = shadows; renderer.shadowMap.needsUpdate = shadows;
  if (L.envMaps !== false && curSet) { LKU.lkEnv.value = envFor(curSet).texture; LKU.lkEnvOn.value = 1; } else LKU.lkEnvOn.value = 0;
  if (L.reflect != null) reflectPass(L.reflect); else LKU.lkReflOn.value = 0;
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  glowPass(L);
  inkU.px.value = 2.5; inkU.flash.value = C.flash || 0; inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(target); renderer.render(dofScene, fsCam);
};

window.renderFrame = (F) => {
  const f = F * TEMPO, S = shotAt(f); if (warmEnv(S.light, F)) return window.renderFrame(F);
  curSet = S.light; const L = lightFor(S, f), C = camO(F), D = dofAt(f);
  camera.position.set(...C.pos); applyLight(L, f);   // worn patches and ruts are picked from this frame's camera, not the last one's
  const ts = subframes(F); window.lastSubframes = ts.length;
  if (ts.length === 1) { stage(F, C); pass(C, L, D, null, true); return true; }
  const atmoVis = atmo.visible; if (ts.length >= 4) atmo.visible = false;   // tiny air particles would leave dotted trails in a whip
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear(); accU.w.value = 1 / ts.length;
  ts.forEach((t, k) => { const Ct = camO(t); stage(t, Ct); pass(Ct, L, D, rtSub, k === 0);
    renderer.setRenderTarget(rtAcc); renderer.autoClear = false; renderer.render(accScene, fsCam); renderer.autoClear = true; });
  renderer.setRenderTarget(null); renderer.render(outScene, fsCam); atmo.visible = atmoVis;
  return true;
};
window.TOTAL = Math.ceil(TOTAL / TEMPO); window.TEMPO = TEMPO;
window.ready = true;
