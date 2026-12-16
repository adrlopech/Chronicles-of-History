// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky: horizon gradient, sun disc and glow, two drifting cloud layers lit by the sun (light keys: clouds, cloudCol, cloudShade, cloudSpeed, sunGlow) ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 },
  t: { value: 0 }, cloud: { value: 0 }, cloudCol: { value: new THREE.Color('#ffffff') }, cloudShade: { value: new THREE.Color('#9aa8bc') }, cloudSpd: { value: 1 },
  glowCol: { value: new THREE.Color('#fff0d0') }, glow: { value: 0.35 }, stars: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 48, 24), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol, cloudCol, cloudShade, glowCol; uniform float sunSize, t, cloud, cloudSpd, glow, stars; varying vec3 vP;
    float h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }   // no sine hash: no blocky streaks far out
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
    float fb(vec2 p){ float a = 0., w = .5; for (int i = 0; i < 5; i++) { a += w * n2(p); p = p * 2.03 + 17.; w *= .5; } return a; }
    float dens(vec2 uv, float cov){ return smoothstep(1. - cov - .04, 1. - cov + .4, fb(uv)); }   // soft cloud edges
    void main(){ vec3 d = normalize(vP), sd = normalize(sunDir); float h = clamp(d.y, 0., 1.);
      vec3 c = mix(hor, top, pow(h, .55)); if (d.y < 0.) c = hor;
      float s = dot(d, sd); c += glowCol * glow * (.55 * pow(max(s, 0.), 6.) + .45 * pow(max(s, 0.), 48.)) * (.4 + .6 * (1. - h));   // sun glow
      c += sunCol * smoothstep(1. - sunSize, 1. - sunSize * .6, s) * step(.001, sunSize);
      if (stars > 0. && d.y > 0.) { vec3 q = floor(d * 420.); float hs = h2(q.xy * 1.37 + q.z * 7.1);   // a night sky with stars, thinner near the horizon
        c += stars * step(.9965, hs) * (.55 + .45 * sin(t * 2.3 + hs * 400.)) * smoothstep(.06, .35, d.y) * vec3(1., .96, .88); }
      if (cloud > .01 && d.y > .015) {
        for (int L = 0; L < 2; L++) { float fl = float(L);
          vec2 uv = d.xz / (d.y + .2) * (fl < .5 ? .55 : 1.1) + vec2(t * .006, t * .0025) * cloudSpd * (1. + fl) + fl * 31.;
          float a = dens(uv, cloud * (fl < .5 ? 1. : .7)); if (a < .01) continue;
          float sh = dens(uv + sd.xz * .09, cloud * (fl < .5 ? 1. : .7));                                      // self-shadow toward the sun
          vec3 cc = mix(cloudCol, cloudShade, clamp(sh * .9 - a * .2, 0., 1.)) + glowCol * glow * .5 * pow(max(s, 0.), 4.) * (1. - sh);
          float fade = smoothstep(.04, .3, d.y); c = mix(c, mix(hor, cc, .35 + .65 * fade), a * (.85 - .25 * fl) * fade); } }
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2;   // 4096: thin shadows (ropes, rails, bars) without stair steps
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

