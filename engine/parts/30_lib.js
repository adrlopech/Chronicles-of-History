// ---------- shared world helpers (water, primitives, signs, bulbs, palms, windows) ----------
const DECK = 0; // floor height used by the card shadow blobs
const world = new THREE.Group(); scene.add(world);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// shared water shader: wave normals, sky reflection (Fresnel), sun glint, whitecaps, foam around hulls and walls (light key: waves 0..1.5)
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') },
  waves: { value: 0.35 }, skyTop: skyU.top, skyHor: skyU.hor, sunDir: skyU.sunDir, refl: LKU.lkRefl, reflMat: LKU.lkReflMat, reflY: LKU.lkReflY, reflOn: LKU.lkReflOn, foam: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
const FOAM = [];   // foamAt(x, z, rx, rz): foam ring around something standing in the water (world)
const foamAt = (x, z, rx_, rz) => { FOAM.push([x, z, rx_, rz]); };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t, waves, reflY, reflOn; uniform vec3 deep, shal, glint, skyTop, skyHor, sunDir; uniform vec4 foam[4]; uniform sampler2D refl; uniform mat4 reflMat; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    float hgt(vec2 q){ return noise(q * .55 + vec2(t * .32, -t * .21)) * .55 + noise(q * 1.6 - vec2(t * .55, t * .37)) * .3 + noise(q * 4.1 + vec2(t * .9, t * .2)) * .15; }
    void main(){ vec2 p = vW.xz; float e = .06, h0 = hgt(p);
      vec3 n = normalize(vec3(-(hgt(p + vec2(e, 0.)) - h0) / e * waves * .9, 1., -(hgt(p + vec2(0., e)) - h0) / e * waves * .9));
      vec3 V = normalize(cameraPosition - vW), R = reflect(-V, n); float fr = .05 + .85 * pow(1. - max(dot(n, V), 0.), 4.);
      vec3 c = mix(deep, shal, .25 + .6 * h0);
      vec3 env = mix(skyHor, skyTop, smoothstep(0., .55, R.y));
      if (reflOn > .5 && abs(vW.y - reflY) < .08) { vec4 rp = reflMat * vec4(vW, 1.); env = texture2D(refl, rp.xy / rp.w + n.xz * .045).rgb; }   // a real mirror image, broken up by the waves
      c = mix(c, env, fr);
      float sp = pow(max(dot(R, normalize(sunDir)), 0.), 120.); c += glint * smoothstep(.25, .5, sp);
      float streak = smoothstep(.74, .80, noise(p * vec2(5.0, 3.4) + vec2(t * .3, -t * .5))); c = mix(c, glint, streak * .22);
      float cap = smoothstep(.70, .78, h0 + (noise(p * 7. + t) - .5) * .18) * clamp(waves - .3, 0., 1.);
      float ring = 0.; for (int i = 0; i < 4; i++) { vec4 F = foam[i]; if (F.z <= 0.) continue; float d = length((p - F.xy) / F.zw);
        ring = max(ring, (1. - smoothstep(1., 1.5 + .3 * noise(p * 3. + t), d)) * smoothstep(.9, 1., d)); }
      ring *= .55 + .45 * noise(p * 9. - t * 2.);
      c = mix(c, glint, clamp(cap * .75 + ring * .9, 0., 1.));
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const waterPlane = (w, d, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.nd = waterNd; parent.add(m); return m; };

// ---------- helpers ----------
const cyl = (r0, r1, h, n = 16) => new THREE.CylinderGeometry(r0, r1, h, n);
const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const tube = (pts, r, mat, parent, seg = 24) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6, false), mat, 0, 0, 0, parent, { cast: false });
const sagPts = (a, b, sag, n = 8) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push(V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t)); } return o; };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const ctex = (c) => { const t = P.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
// auto-fit sign text (never overflows the board)
const signCanvas = (lines, o = {}) => {
  const [c, g] = mkCanvas(o.w || 1024, o.h || 384), W = c.width, H = c.height;
  g.fillStyle = o.bg || '#1f3a5a'; g.fillRect(0, 0, W, H);
  g.strokeStyle = o.border || '#e5c158'; g.lineWidth = H * 0.05; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
  const n = lines.length, lh = (H * 0.78) / n;
  lines.forEach((ln, i) => {
    const big = Array.isArray(ln) ? ln[1] : (i === 0 ? 1 : 0.7), txt = Array.isArray(ln) ? ln[0] : ln;
    let fs = lh * 0.82 * big; g.font = `bold ${fs}px Georgia, 'Times New Roman', serif`;
    while (g.measureText(txt).width > W * 0.86 && fs > 8) { fs -= 2; g.font = `bold ${fs}px Georgia, 'Times New Roman', serif`; }
    g.fillStyle = (o.fgs && o.fgs[i]) || o.fg || '#f6efdc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, W / 2, H * 0.11 + lh * (i + 0.5));
  });
  return c;
};
const TEXTS = [];   // meshes with words on them; text(mesh) registers any other
const text = (m) => (TEXTS.push(m), m);
const sign = (lines, w, h, parent, x, y, z, ry = 0, o = {}) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const face = toon({ map: ctex(signCanvas(lines, { ...o, w: 1024, h: Math.round(1024 * h / w) })) }), edge = o.edgeMat || M.woodDark;
  TEXTS.push(add(box(w, h, 0.06), [edge, edge, edge, edge, face, edge], 0, 0, 0, g));   // readable: motion blur keeps it sharp
  return g;
};
const bulbMats = [glow('#fff6d8', '#ffcf6a', 0.9), glow('#fff6d8', '#ffcf6a', 0.9), glow('#fff6d8', '#ffcf6a', 0.9)];
const bulbString = (a, b, sag, n, parent) => {
  const pts = sagPts(a, b, sag, 12); tube(pts, 0.012, M.black, parent, 30);
  const cur = new THREE.CatmullRomCurve3(pts);
  for (let i = 1; i < n; i++) { const p = cur.getPoint(i / n); add(sph(0.065, 10, 8), bulbMats[i % 3], p.x, p.y - 0.08, p.z, parent, { cast: false }); add(cyl(0.025, 0.025, 0.05, 6), M.brass, p.x, p.y - 0.02, p.z, parent, { cast: false }); }
};
const palm = (x, z, parent, s = 1) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  add(cyl(0.32, 0.24, 0.55, 14), M.copper, 0, 0.275, 0, g); add(cyl(0.34, 0.34, 0.06, 14), M.brass, 0, 0.55, 0, g);
  add(cyl(0.05, 0.07, 1.4, 6), M.woodDark, 0, 1.2, 0, g);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, l = add(sph(0.5, 10, 6), M.green, Math.cos(a) * 0.45, 1.85 - (i % 2) * 0.12, Math.sin(a) * 0.45, g); l.scale.set(1.2, 0.12, 0.32); l.rotation.y = -a; l.rotation.z = -0.5; }
  return g;
};
const skyCanvas = (city) => {
  const [c, g] = mkCanvas(512, 512); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#4f9be0'); gr.addColorStop(1, '#cfe8f8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#ffffff'; for (const [x, y, r] of [[120, 120, 40], [170, 110, 52], [220, 126, 36], [380, 170, 30], [420, 160, 42]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  if (city) { const r = P.rng(5); let x = 0; while (x < 512) { const w = 50 + r() * 70, h = 120 + r() * 170; g.fillStyle = ['#a8604a', '#8a5a4a', '#b9876a', '#7a6a6a'][(r() * 4) | 0]; g.fillRect(x, 512 - h, w, h);
    g.fillStyle = '#f2e6b8'; for (let wy = 512 - h + 16; wy < 500; wy += 26) for (let wx = x + 8; wx < x + w - 10; wx += 18) if (r() < 0.6) g.fillRect(wx, wy, 8, 12);
    if (r() < 0.4) { g.fillStyle = '#5a4030'; g.fillRect(x + w * 0.3, 512 - h - 46, 34, 40); g.beginPath(); g.moveTo(x + w * 0.3 - 4, 512 - h - 46); g.lineTo(x + w * 0.3 + 17, 512 - h - 70); g.lineTo(x + w * 0.3 + 38, 512 - h - 46); g.fill(); }
    x += w + 4; } }
  return c;
};
const windowPane = (w, h, parent, x, y, z, ry, city, frameMat = M.woodDark) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ctex(skyCanvas(city)), fog: false })); pane.position.z = 0.01; g.add(pane);
  for (const s of [-1, 1]) { add(box(0.12, h + 0.12, 0.14), frameMat, s * w / 2, 0, 0.05, g); add(box(w + 0.12, 0.12, 0.14), frameMat, 0, s * h / 2, 0.05, g); }
  add(box(0.06, h, 0.08), frameMat, 0, 0, 0.05, g); add(box(w, 0.06, 0.08), frameMat, 0, 0, 0.05, g);
  add(box(w + 0.3, 0.1, 0.3), frameMat, 0, -h / 2 - 0.08, 0.14, g);
  return g;
};

