// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);    // contact shadow: dense core under the feet, long soft falloff
  r.addColorStop(0, 'rgba(20,14,30,0.78)'); r.addColorStop(0.28, 'rgba(20,14,30,0.5)'); r.addColorStop(0.6, 'rgba(20,14,30,0.16)'); r.addColorStop(1, 'rgba(20,14,30,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
// Card upload: a 2D canvas goes to an sRGB texture through slow CPU memory (~30 ms per card), but to a plain RGBA8 one on the GPU (~1 ms).
// So the canvas lands in a shared RGBA8 staging texture and one draw copies it into the card's own sRGB target (same texels, same linear mipmaps).
let stage8 = null;
const uploadCard = (canvas, rt) => {
  if (!stage8) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter;
    stage8 = { t, scene: fs(new THREE.ShaderMaterial({ uniforms: { src: { value: t } }, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: `void main(){ gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `uniform sampler2D src; void main(){ vec4 c = texelFetch(src, ivec2(gl_FragCoord.xy), 0);
        gl_FragColor = vec4(mix(c.rgb / 12.92, pow((c.rgb + .055) / 1.055, vec3(2.4)), step(.04045, c.rgb)), c.a); }` })) }; }
  stage8.t.image = canvas; stage8.t.needsUpdate = true;
  const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(stage8.scene, fsCam); renderer.setRenderTarget(old); };
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.rt = new THREE.WebGLRenderTarget(CW, CH, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
    this.t = this.rt.texture;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.mesh.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: this.t, alphaTest: 0.5 });   // fire light casts the drawn silhouette, not the card
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); uploadCard(this.c, this.rt);
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- atmosphere: a deterministic particle field that wraps around the camera (light preset: atmo, atmoAmt, atmoCol) ----------
// presets: dust (interiors), embers (fires, forges), snow, rain, haze (candle rooms, smoke). Never inked, never in the depth pass.
const ATMO = {
  dust:   { n: 7000, box: 7, size: 0.012, col: '#fff1d0', alpha: 0.6, drift: [0.03, 0.012, 0.02], wob: 0.06 },
  embers: { n: 1400, box: 9, size: 0.03, col: '#ffb050', alpha: 0.95, drift: [0.05, 0.35, 0.0], wob: 0.15, add: 1, flicker: 1 },
  snow:   { n: 7000, box: 16, size: 0.045, col: '#ffffff', alpha: 0.85, drift: [0.08, -0.55, 0.03], wob: 0.12 },
  rain:   { n: 9000, box: 14, size: 0.06, col: '#cfe0f0', alpha: 0.4, drift: [0.15, -7.0, 0.05], wob: 0, streak: 1 },
  haze:   { n: 900, box: 16, size: 3.2, col: null, alpha: 0.03, drift: [0.06, 0.015, 0.03], wob: 0.1, soft: 1 },   // col null = the fog colour
  leaves: { n: 700, box: 12, size: 0.06, col: '#c8842a', alpha: 0.95, drift: [0.5, -0.22, 0.15], wob: 0.45, tumble: 1, windK: 1.2 },
  sand:   { n: 6000, box: 10, size: 0.02, col: '#ecd29a', alpha: 0.55, drift: [2.2, 0.04, 0.35], wob: 0.15, hstreak: 1, windK: 1.5 },
  blizzard: { n: 9000, box: 16, size: 0.05, col: '#ffffff', alpha: 0.85, drift: [1.8, -0.8, 0.5], wob: 0.45, windK: 1.5 },
  motes:  { n: 1600, box: 6, size: 0.0065, col: '#fff4d8', alpha: 0.32, drift: [0.03, 0.02, 0.01], wob: 0.12, add: 1, flicker: 1 },
};
const atmoU = { t: { value: 0 }, camPos: { value: new THREE.Vector3() }, boxS: { value: 10 }, drift: { value: new THREE.Vector3() }, wob: { value: 0 }, size: { value: 0.02 },
  alpha: { value: 0 }, col: { value: new THREE.Color() }, pxScale: { value: 1000 }, streak: { value: 0 }, flicker: { value: 0 }, soft: { value: 0 }, tumble: { value: 0 }, hstreak: { value: 0 } };
const atmoMat = new THREE.ShaderMaterial({ uniforms: atmoU, transparent: true, depthWrite: false, fog: false,
  vertexShader: `attribute float r; uniform float t, boxS, wob, size, alpha, pxScale, streak, flicker, tumble, hstreak; uniform vec3 camPos, drift; varying float vA; varying float vR;
    void main(){ vR = r; vec3 p = position * boxS + drift * t + wob * vec3(sin(t * .7 + r * 40.) + .5 * sin(t * 2.3 + r * 17.), sin(t * .9 + r * 23.), cos(t * .6 + r * 31.) + .5 * cos(t * 1.9 + r * 11.));
      p = mod(p - camPos + boxS * .5, boxS) - boxS * .5 + camPos;
      vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z; gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(size * pxScale / max(d, .05) * (streak > 0. || hstreak > 0. ? 6. : 1.) * (tumble > 0. ? .45 + .55 * abs(sin(t * 3.1 + r * 40.)) : 1.), 1., 512.);
      vA = alpha * smoothstep(.15, .7, d) * (1. - smoothstep(boxS * .3, boxS * .5, length(p - camPos)));
      if (flicker > 0.) vA *= .55 + .45 * sin(t * 9. + r * 60.); }`,
  fragmentShader: `uniform vec3 col; uniform float streak, soft, hstreak, tumble; varying float vA; varying float vR;
    void main(){ vec2 q = gl_PointCoord - .5;
      float a = hstreak > 0. ? smoothstep(.05, 0., abs(q.y)) * smoothstep(.5, .1, abs(q.x)) : streak > 0. ? smoothstep(.06, 0., abs(q.x)) * smoothstep(.5, .15, abs(q.y)) : soft > 0. ? exp(-dot(q, q) * 7.) : smoothstep(.5, .25, length(q));
      if (a * vA < .003) discard; vec3 c = tumble > 0. ? col * (.7 + .5 * vR) : col; gl_FragColor = vec4(c, a * vA); }` });
const atmoGeo = {}; const atmo = new THREE.Points(new THREE.BufferGeometry(), atmoMat);
atmo.frustumCulled = false; atmo.userData.ndSkip = true; atmo.renderOrder = 3; atmo.visible = false; scene.add(atmo);
const geoFor = (name, n) => atmoGeo[name] ??= (() => { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), r = new Float32Array(n);
  let s = 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { pos[i * 3] = rnd(); pos[i * 3 + 1] = rnd(); pos[i * 3 + 2] = rnd(); r[i] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1)); return g; })();
function applyAtmo(L, f) {
  const k = L.atmo && ATMO[L.atmo], amt = L.atmoAmt ?? 1;
  atmo.visible = !!k && amt > 0.01; if (!atmo.visible) return;
  atmo.geometry = geoFor(L.atmo, k.n); atmoMat.blending = k.add ? THREE.AdditiveBlending : THREE.NormalBlending;
  atmoU.t.value = f / 30; atmoU.boxS.value = k.box; atmoU.drift.value.set(...k.drift); atmoU.wob.value = k.wob; atmoU.size.value = k.size * (L.atmoSize ?? 1);
  atmoU.alpha.value = k.alpha * amt; atmoU.col.value.set(L.atmoCol || k.col || L.fog); atmoU.streak.value = k.streak || 0; atmoU.flicker.value = k.flicker || 0; atmoU.soft.value = k.soft || 0;
  atmoU.tumble.value = k.tumble || 0; atmoU.hstreak.value = k.hstreak || 0; const wa = rx(L.windDir ?? 15), wk = (k.windK || 0) * (L.wind ?? 1);
  atmoU.drift.value.x += Math.cos(wa) * wk; atmoU.drift.value.z += Math.sin(wa) * wk;
}
let lifeF = 0, curL = null;
function placeAtmo(L) { if (L) placeLife(L, lifeF); atmoU.camPos.value.copy(camera.position); atmoU.pxScale.value = H / (2 * Math.tan(rx(camera.fov) / 2)); }
function placeHeightFog(L) {
  inkU.hf.value = L.hfog ?? 0; if (!inkU.hf.value) return;
  inkU.hfCol.value.set(L.hfogCol || L.fog); inkU.hfBase.value = L.hfogBase ?? 0; inkU.hfTop.value = L.hfogTop ?? 1.6; inkU.hfStart.value = L.hfogStart ?? 3;
  inkU.camW.value.copy(camera.matrixWorld); const ty = Math.tan(rx(camera.fov) / 2); inkU.tanH.value.set(ty * camera.aspect, ty);
}

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
// ---------- glow: bloom on bright non-character pixels + sun shafts through the sky (light preset: bloom, bloomThr, shafts) ----------
const QW = W / 4, QH = H / 4, rtQ = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(QW, QH, { type: THREE.HalfFloatType }));
const qVS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const brightU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, thr: { value: 0.97 } };
const brightScene = fs(new THREE.ShaderMaterial({ uniforms: brightU, vertexShader: qVS,      // bright pass: cards (faces) and the sky never bloom
  fragmentShader: `uniform sampler2D col, nd; uniform float thr; varying vec2 vUv;
    void main(){ vec3 acc = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = (vec2(float(i - (i/2)*2), float(i/2)) - .5) * 2. / vec2(${W}., ${H}.);
      vec4 n = texture2D(nd, vUv + o); vec3 c = texture2D(col, vUv + o).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.); bool card = dot(n.rgb, n.rgb) < .01 && n.a > 0.;
      float l = max(c.r, max(c.g, c.b)); if (!card && n.a > 0.) acc += c * smoothstep(thr, thr + .12, l); }
      gl_FragColor = vec4(acc / 4., 1.); }` }));
const blurU = { src: { value: null }, dir: { value: new THREE.Vector2() } };
const blurScene = fs(new THREE.ShaderMaterial({ uniforms: blurU, vertexShader: qVS,
  fragmentShader: `uniform sampler2D src; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 a = texture2D(src, vUv).rgb * .2270; float w[4]; w[0]=.1946; w[1]=.1216; w[2]=.0541; w[3]=.0162;
      for (int i = 0; i < 4; i++) { vec2 o = dir * float(i + 1) * 1.6; a += (texture2D(src, vUv + o).rgb + texture2D(src, vUv - o).rgb) * w[i]; }
      gl_FragColor = vec4(a, 1.); }` }));
const shaftU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, sun: { value: new THREE.Vector2() }, tint: { value: new THREE.Color() } };
const shaftScene = fs(new THREE.ShaderMaterial({ uniforms: shaftU, vertexShader: qVS,         // radial blur of the visible sky toward the sun
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 sun; uniform vec3 tint; varying vec2 vUv;
    void main(){ vec2 d = (sun - vUv) / 48.; vec2 uv = vUv; float decay = 1., acc = 0.;
      for (int i = 0; i < 48; i++) { uv += d; vec4 n = texture2D(nd, uv); float sky = n.a <= 0. ? 1. : 0.;
        vec3 c = texture2D(col, uv).rgb; float near = exp(-length((uv - sun) * vec2(.5625, 1.)) * 7.);   // only sky close to the sun casts rays
        acc += sky * near * max(c.r, max(c.g, c.b)) * decay; decay *= .965; }
      gl_FragColor = vec4(tint * acc / 48. * 3.2, 1.); }` }));
const sunScreen = new THREE.Vector3();
/** builds rtQ[0] = bloom + shafts for this camera; returns false when there is nothing to add */
function glowPass(L) {
  const bloom = L.bloom ?? 0, shafts = L.shafts ?? 0; inkU.glowK.value = 0; if (!bloom && !shafts) return false;
  renderer.setRenderTarget(rtQ[0]); renderer.setClearColor(0x000000, 1); renderer.clear();
  if (bloom) { brightU.thr.value = L.bloomThr ?? 0.97; renderer.render(brightScene, fsCam);
    for (const [src, dst, x, y] of [[0, 1, 1, 0], [1, 0, 0, 1], [0, 1, 2, 0], [1, 0, 0, 2]]) { blurU.src.value = rtQ[src].texture; blurU.dir.value.set(x / QW, y / QH); renderer.setRenderTarget(rtQ[dst]); renderer.render(blurScene, fsCam); } }
  inkU.bloomK.value = bloom;
  sunScreen.copy(skyU.sunDir.value).multiplyScalar(1000).add(camera.position).project(camera);
  const front = sunScreen.z < 1 && Math.abs(sunScreen.x) < 1.6 && Math.abs(sunScreen.y) < 1.6;
  inkU.shaftK.value = shafts && front ? shafts : 0;
  if (inkU.shaftK.value) { shaftU.sun.value.set(sunScreen.x * 0.5 + 0.5, sunScreen.y * 0.5 + 0.5); shaftU.tint.value.set(L.sun);
    renderer.setRenderTarget(rtQ[2]); renderer.render(shaftScene, fsCam); }
  inkU.glowK.value = 1; return true;
}
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 },
  wrap: { value: 0.3 }, wrapPx: { value: 5 },
  glow: { value: rtQ[0].texture }, shaft: { value: rtQ[2].texture }, glowK: { value: 0 }, bloomK: { value: 0 }, shaftK: { value: 0 },
  hf: { value: 0 }, hfCol: { value: new THREE.Color() }, hfBase: { value: 0 }, hfTop: { value: 2 }, hfStart: { value: 4 }, camW: { value: new THREE.Matrix4() }, tanH: { value: new THREE.Vector2(1, 1) } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  uniform float wrap, wrapPx;
  uniform sampler2D glow, shaft; uniform float glowK, bloomK, shaftK;
  uniform float hf, hfBase, hfTop, hfStart; uniform vec3 hfCol; uniform mat4 camW; uniform vec2 tanH;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      vec4 s2 = texture2D(nd, uv-o); float ds2 = s2.a; if (dot(s2.rgb,s2.rgb) < .01) ds2 = ds2 > 0. ? d : 1e4;   // opposite sample
      float bend = abs(1./ds + 1./ds2 - 2./d) * d;                             // a flat surface has 1/depth linear on screen: no bend, no ink
      e = max(e, smoothstep(.006, .02, (ds - d)/d) * smoothstep(.004, .014, bend));   // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(90., 220., d));   // far things (the sea's far edge, hills in the fog) are never inked
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(.5);
    vec4 n0 = texture2D(nd, vUv);
    if (glowK > 0.) { bool card0 = dot(n0.rgb, n0.rgb) < .01 && n0.a > 0.;   // glow never lands on a face
      vec3 add_ = texture2D(glow, vUv).rgb * bloomK * 1.6 + texture2D(shaft, vUv).rgb * shaftK; if (!card0) c += add_; }
    if (wrap > 0. && dot(n0.rgb, n0.rgb) < .01 && n0.a > 0.) {    // light wrap: the set's colour bleeds a few px into a card's silhouette edge
      vec3 acc = vec3(0.); float k = 0.;
      for (int i = 0; i < 12; i++) { vec2 o = vec2(cos(float(i) * .5236), sin(float(i) * .5236)) * wrapPx / res; vec4 s = texture2D(nd, vUv + o);
        if (!(dot(s.rgb, s.rgb) < .01 && s.a > 0.) || s.a > n0.a + .5) { acc += texture2D(col, vUv + o * 1.8).rgb; k += 1.; } }
      if (k > 0.) c = mix(c, acc / k, wrap * k / 12.); }
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (hf > 0.) { vec4 g = texture2D(nd, vUv); float d0 = g.a;           // height fog: thick near the ground, thin with height and near the camera
      if (d0 > 0. && dot(g.rgb, g.rgb) >= .01) { vec3 wp = (camW * vec4(vec3((vUv * 2. - 1.) * tanH * d0, -d0), 1.)).xyz;
        float hk = 1. - smoothstep(hfBase, hfTop, wp.y); float dk = 1. - exp(-max(d0 - hfStart, 0.) * hf);
        c = mix(c, hfCol, clamp(hk * dk, 0., .92)); } }
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  skyU.t.value = f / 30; skyU.cloud.value = L.clouds ?? 0; skyU.cloudCol.value.set(L.cloudCol || '#ffffff'); skyU.cloudShade.value.set(L.cloudShade || L.skyTop || '#9aa8bc');
  skyU.cloudSpd.value = L.cloudSpeed ?? 1; skyU.glowCol.value.set(L.sun); skyU.glow.value = L.sunGlow ?? 0.35; skyU.stars.value = L.stars ?? 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
  applyAtmo(L, f);
  inkU.wrap.value = L.wrap ?? 0.3;
  setWind(L); lookApply(L, f); curL = L;
  lifeF = f; waterU.waves.value = L.waves ?? 0.35;
  waterU.foam.value.forEach((v, i) => (FOAM[i] ? v.set(...FOAM[i]) : v.set(0, 0, 0, 0)));
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV); LKU.lkSun.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

