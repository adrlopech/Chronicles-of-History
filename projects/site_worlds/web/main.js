import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import * as ST from './story.js';
import * as SK from './storykit.js';
const { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } = ST;
// optional story exports: MOTION_BLUR = false | { px: 10, max: 12, shutter: 0.5 } (px: blur length per sub-frame)

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;
// ---------- look layer: weathering, relief, light response and reflections injected into every toon material ----------
// Per scene (light preset keys): wear (0..1.5, default 1), moss (0..1), wet (0..1, puddles), gloss, stainScale,
//   relief (0..1.5 parallax depth of bricks, cobbles, planks; 0 = flat), bounce (0..1 warm-cool fill in shade, default 0.5),
//   rim (0..1 edge light from behind, default 0.35), cloudShadow (0..1, defaults to clouds * 0.6 outdoors), reflect (y of the mirror plane or null).
// Per material: mat.userData.lk = { gloss: 0..1 (stone 0.05, varnish 0.3, metal 0.6, glass 0.95), metal: 0..1, wear: 0..1.5, rust: 0..1, pom: relief depth (uv units) }.
// Per world region: lkRuts (wheel ruts along x) and lkWear (worn floor patches), world coordinates.
const LKU = {
  lkAmt: { value: 1 }, lkMoss: { value: 0 }, lkWet: { value: 0 }, lkGlossAll: { value: 0 }, lkStain: { value: 1 }, lkRelief: { value: 1 },
  lkBounce: { value: 0.5 }, lkRim: { value: 0.35 }, lkCloudSh: { value: 0 }, lkT: { value: 0 }, lkWind: { value: new THREE.Vector2(1, 0.3) },
  lkSun: { value: new THREE.Vector3(0, 1, 0) }, lkSunCol: { value: new THREE.Color('#ffffff') }, lkTop: { value: new THREE.Color('#7fb8ea') }, lkHor: { value: new THREE.Color('#d8ecf8') },
  lkWarm: { value: new THREE.Color('#c08a5a') }, lkCool: { value: new THREE.Color('#6a86b8') },
  lkRuts: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }, lkWearP: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) },
  lkRefl: { value: null }, lkReflMat: { value: new THREE.Matrix4() }, lkReflY: { value: -1e4 }, lkReflOn: { value: 0 },
  lkEnv: { value: null }, lkEnvOn: { value: 0 },
};
const LK_RUTS = [], LK_WEAR = [];
/** wheel ruts: a pair of grooves along x from x0 to x1 at depth z (world), gauge = distance between wheels */
const lkRuts = (x0, x1, z, gauge = 1.1) => { LK_RUTS.push([x0, x1, z - gauge / 2, z + gauge / 2]); };
/** worn patch on the floor (world x, z, radius) where people walk or stand */
const lkWear = (x, z, r = 1.5, k = 1) => { LK_WEAR.push([x, z, r, k]); };
/** give a textured material real relief: parallax (bricks, cobbles, planks), sunk joints with occlusion, micro shadows from the sun */
const relief = (m, depth = 0.04, gloss) => { m.userData.lk = { ...(m.userData.lk || {}), pom: depth, ...(gloss != null ? { gloss } : {}) }; return m; };
const LK_GLSL = `
  float lkH(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float lkN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(lkH(i), lkH(i + vec3(1,0,0)), f.x), mix(lkH(i + vec3(0,1,0)), lkH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(lkH(i + vec3(0,0,1)), lkH(i + vec3(1,0,1)), f.x), mix(lkH(i + vec3(0,1,1)), lkH(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float lkF(vec3 p){ return lkN(p) * .55 + lkN(p * 2.07 + 3.1) * .3 + lkN(p * 4.3 + 7.7) * .15; }`;
const LK_POM = `
  #ifdef LK_POM
    float lkHt(vec2 uv){ vec3 c = texture2D(map, uv).rgb; return clamp((dot(c, vec3(.3, .59, .11)) - .05) * 4.5, 0., 1.); }   // dark joints sit low
  #endif`;
const lookify = (m) => {
  m.onBeforeCompile = (sh) => {
    const lk = m.userData.lk || {}, pom = lk.pom > 0 && !!m.map;
    Object.assign(sh.uniforms, LKU, { lkGloss: { value: lk.gloss ?? 0 }, lkMetal: { value: lk.metal ?? 0 }, lkMatWear: { value: lk.wear ?? 1 }, lkRust: { value: lk.rust ?? 0 }, lkPom: { value: lk.pom ?? 0 } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLkW; varying vec3 vLkN; varying float vLkSeed;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 lkWp = modelMatrix * vec4(transformed, 1.); vLkW = lkWp.xyz; vLkN = normalize(mat3(modelMatrix) * objectNormal);
        vLkSeed = fract(sin(dot(modelMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);`);
    sh.fragmentShader = (pom ? '#define LK_POM\n' : '') + sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vLkW; varying vec3 vLkN; varying float vLkSeed;
        uniform float lkAmt, lkMoss, lkWet, lkGlossAll, lkStain, lkGloss, lkMetal, lkMatWear, lkRust, lkPom, lkRelief, lkBounce, lkRim, lkCloudSh, lkT, lkReflY, lkReflOn, lkEnvOn;
        uniform vec3 lkSun, lkSunCol, lkTop, lkHor, lkWarm, lkCool; uniform vec2 lkWind; uniform vec4 lkRuts[4]; uniform vec4 lkWearP[8];
        uniform sampler2D lkRefl; uniform mat4 lkReflMat; uniform samplerCube lkEnv;` + LK_GLSL)
      .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>' + LK_POM)
      .replace('#include <map_fragment>', `
        float lkAO = 1., lkSh = 1.;
        #ifdef LK_POM
          { vec3 lkV0 = normalize(cameraPosition - vLkW), Ng = normalize(vLkN); if (!gl_FrontFacing) Ng = -Ng;   // parallax occlusion: bricks, cobbles and boards stand out
            vec3 dp1 = dFdx(vLkW), dp2 = dFdy(vLkW); vec2 du1 = dFdx(vMapUv), du2 = dFdy(vMapUv);
            vec3 p2 = cross(dp2, Ng), p1 = cross(Ng, dp1), Tt = p2 * du1.x + p1 * du2.x, Bt = p2 * du1.y + p1 * du2.y;
            float im = inversesqrt(max(max(dot(Tt, Tt), dot(Bt, Bt)), 1e-12)); mat3 TBN = mat3(Tt * im, Bt * im, Ng), TBNt = transpose(TBN);
            vec3 vT = TBNt * lkV0; float depth = lkPom * lkRelief * smoothstep(.12, .45, vT.z) /* edge-on, the relief eases off instead of smearing */, layers = mix(16., 6., clamp(vT.z, 0., 1.)), ls = 1. / layers;
            vec2 dUV = vT.xy / max(vT.z, .3) * depth * ls, uv = vMapUv; float h = 1., hm = lkHt(uv);
            for (int i = 0; i < 16; i++) { if (float(i) >= layers || h <= hm) break; uv -= dUV; h -= ls; hm = lkHt(uv); }
            vec2 pv = uv + dUV; float a1 = hm - h, b1 = lkHt(pv) - h - ls, wq = a1 / (a1 - b1 + 1e-5); uv = mix(uv, pv, clamp(wq, 0., 1.));
            diffuseColor *= texture2D(map, uv); float ht = lkHt(uv);
            lkAO = mix(.5, 1., smoothstep(.08, .5, ht)) ;                                                      // sunk mortar joints stay dark
            vec3 sT = TBNt * normalize(lkSun); if (sT.z > .02 && depth > 0.) { vec2 sd = sT.xy / max(sT.z, .25) * depth / 5.; float hh = ht;
              for (int i = 1; i <= 5; i++) { hh += .2; if (lkHt(uv + sd * float(i)) > hh) { lkSh = .62; break; } } }   // each brick shades the joint beside it
            diffuseColor.rgb *= lkAO; }
        #else
          #include <map_fragment>
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 lkNn = normalize(vLkN); float lkUp = lkNn.y, lkA = lkAmt * lkMatWear, lkPud = 0., lkWorn = 0.;
        vec3 lkWp = vLkW + (vec3(lkN(vLkW * .9), lkN(vLkW * .9 + 5.2), lkN(vLkW * .9 + 9.7)) - .5) * .8;   // domain warp: organic, never round blobs
        float lkN1 = lkF(lkWp * .35 * lkStain), lkN2 = lkF(lkWp * vec3(2.6, 1.4, 2.6) + 11.);
        float lkVert = 1. - abs(lkUp), lkBase = (1. - smoothstep(0., .9, vLkW.y)) * lkVert;          // base of walls: damp, dirt, moss
        diffuseColor.rgb *= 1. + lkA * (vLkSeed - .5) * .14;                                         // every piece a slightly different tone
        float lkRun = lkF(vec3(lkWp.x * 3.2 + lkWp.z * 3.2, lkWp.y * .16, vLkSeed * 9.));                // run-off: long vertical streaks hanging from ledges
        float lkStreak = smoothstep(.55, .78, lkRun) * smoothstep(.15, .5, fract(lkWp.y * .3 + lkRun)) * lkVert;
        diffuseColor.rgb *= 1. - lkA * ((1. - lkVert) * smoothstep(.5, .8, lkN1) * .2 + lkStreak * .22 + (lkN2 - .5) * .08);   // floors: stains; walls: streaks and grain
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.66, .64, .58), lkA * lkBase * (.45 + .55 * lkN2));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .40, .20) * (.6 + .5 * lkN2), lkMoss * lkBase * smoothstep(.45, .7, lkN1) * .85);
        float lkRm = lkRust * smoothstep(.38, .72, lkN1 + lkStreak * .4);                               // rust: blooms and runs on old iron
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .2, .08) * (.65 + .7 * lkN2), lkRm);
        if (lkUp > .8) {                                                                               // floors: worn paths, ruts, puddles
          for (int i = 0; i < 8; i++) { vec4 w = lkWearP[i]; if (w.z > 0.) lkWorn = max(lkWorn, w.w * (1. - smoothstep(w.z * .4, w.z, length(vLkW.xz - w.xy)))); }
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .8 + .04, lkWorn * .55 * (.6 + .4 * lkN2));
          for (int i = 0; i < 4; i++) { vec4 r = lkRuts[i]; if (r.y > r.x && vLkW.x > r.x && vLkW.x < r.y) {
            float d = min(abs(vLkW.z - r.z), abs(vLkW.z - r.w)); float rut = 1. - smoothstep(.04, .16, d + (lkN2 - .5) * .08);
            diffuseColor.rgb *= 1. - .3 * rut * lkA; lkPud = max(lkPud, rut * .55); } }
          float lkPm = lkF(vLkW * .32 + 4.) + (lkN2 - .5) * .05, lkWetOn = lkWet * step(vLkW.y, .25);
          float lkRim = (smoothstep(.565, .60, lkPm) - smoothstep(.60, .615, lkPm)) * lkWetOn;              // damp, darker ring around each puddle
          lkPud = max(lkPud, smoothstep(.595, .635, lkPm)) * lkWetOn;   // soft edges
          diffuseColor.rgb *= 1. - lkRim * .35;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .2 + vec3(.01, .012, .016), lkPud);   // standing water: dark, slightly cool
          lkAO = mix(lkAO, 1., lkPud); lkSh = mix(lkSh, 1., lkPud);                                           // water fills the joints
        }`)
      .replace('#include <opaque_fragment>', `
        { vec3 V = normalize(cameraPosition - vLkW), N = lkNn; if (!gl_FrontFacing) N = -N;
          vec3 Sd = normalize(lkSun); float ndl = dot(N, Sd), fr0 = 1. - max(dot(N, V), 0.);
          outgoingLight *= mix(1., lkSh, smoothstep(-.1, .3, ndl));                                        // micro shadows only where the sun reaches
          float shade = 1. - smoothstep(-.15, .35, ndl);                                                    // bounce: warm from the ground below, cool sky fill in shade
          outgoingLight += diffuseColor.rgb * mix(lkCool, lkWarm, clamp(-N.y * .5 + .5, 0., 1.)) * lkBounce * .22 * shade * lkAO;
          outgoingLight += lkSunCol * pow(fr0, 3.5) * lkRim * .45 * smoothstep(-.2, .6, dot(-V, Sd)) * (.5 + .5 * diffuseColor.rgb);   // rim light on edges against the sun
          if (lkCloudSh > 0.) { float cs = smoothstep(.42, .72, lkF(vec3(vLkW.xz * .022 + lkWind * lkT * .012, lkT * .004)));   // cloud shadows drifting over the ground
            outgoingLight *= 1. - lkCloudSh * .32 * cs * smoothstep(-.1, .3, ndl); }
          float g = clamp(max(lkGloss, lkGlossAll) * (1. - lkRm * .8) + lkPud * .9 + lkWorn * .15, 0., 1.);
          if (g > .01) { vec3 H = normalize(Sd + V + vec3(0., 1e-4, 0.)); float sp = pow(max(dot(N, H), 0.), mix(12., 160., g));
            outgoingLight += lkSunCol * smoothstep(.45, .55, sp) * g * mix(.35, .8, lkMetal) * (.6 + .4 * lkN2) * lkSh;   // toon highlight band
            vec3 R = reflect(-V, N); float fr = pow(fr0, 3.);
            vec3 env = mix(lkHor, lkTop, smoothstep(-.05, .6, R.y));
            if (lkEnvOn > .5 && (g > .8 || lkMetal > .5)) env = mix(env, textureCube(lkEnv, R).rgb, .85);   // glass and polished metal mirror their own room
            if (lkReflOn > .5 && lkPud > .05 && abs(vLkW.y - lkReflY) < .3) { vec4 rp = lkReflMat * vec4(vLkW, 1.);   // puddles mirror the street for real
              vec2 rip = vec2(sin(vLkW.x * 9. + lkT * 2.1) + sin(vLkW.z * 13. - lkT * 1.3), cos(vLkW.z * 8. + lkT * 1.7) + cos(vLkW.x * 11. + lkT)) * .0035;
              env = texture2D(lkRefl, rp.xy / rp.w + (vec2(lkN2, lkN1) - .5) * .03 + rip).rgb * .5 * mix(vec3(1.), lkCool, .15); }   // dimmed, rippled, a little cool: no glowing faces in the street
            float amt = clamp(g * (.06 + .55 * fr) * (1. - lkPud) + lkPud * smoothstep(.2, .95, lkPud) * (.14 + .4 * fr), 0., .75);   // the reflection fades out toward the puddle's edge
            outgoingLight = mix(outgoingLight, env * mix(vec3(1.), diffuseColor.rgb * 1.4, lkMetal) * (1. - lkPud * .35), amt);
            #if NUM_POINT_LIGHTS > 0
            vec3 lkVv = normalize(vViewPosition), lkNv = normalize((viewMatrix * vec4(N, 0.)).xyz);
            for (int i = 0; i < NUM_POINT_LIGHTS; i++) { vec3 lv = pointLights[i].position + vViewPosition; float ld = length(lv);   // warm glints of lamps and fires
              float att = getDistanceAttenuation(ld, pointLights[i].distance, pointLights[i].decay); vec3 Hp = normalize(lv / max(ld, 1e-4) + lkVv + vec3(0., 1e-4, 0.));
              float spp = pow(max(dot(lkNv, Hp), 0.), mix(16., 220., g)); outgoingLight += pointLights[i].color * att * smoothstep(.35, .6, spp) * g * 1.6; }
            #endif
          }
          float lkEdge = lkA * smoothstep(.62, .85, lkN2) * (1. - abs(lkUp)) * .04; outgoingLight += lkEdge;
          if (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight = diffuseColor.rgb * .6; outgoingLight = max(outgoingLight, 0.); }   // one bad pixel would bloom into a black square
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lk4' + (m.userData.lk?.pom > 0 && m.map ? 'p' : '');
  return m;
};
/** push world-region data and scene keys into the shared uniforms (called from applyLight) */
const lookApply = (L, f = 0) => {
  LKU.lkAmt.value = L.wear ?? 1; LKU.lkMoss.value = L.moss ?? 0; LKU.lkWet.value = L.wet ?? 0; LKU.lkGlossAll.value = L.gloss ?? 0; LKU.lkStain.value = L.stainScale ?? 1;
  LKU.lkRelief.value = L.relief ?? 1; LKU.lkBounce.value = L.bounce ?? 0.5; LKU.lkRim.value = L.rim ?? 0.35; LKU.lkT.value = f / 30;
  LKU.lkCloudSh.value = L.cloudShadow ?? (L.clouds ? L.clouds * 0.6 : 0);
  LKU.lkSunCol.value.set(L.sun); LKU.lkTop.value.set(L.skyTop || '#7fb8ea'); LKU.lkHor.value.set(L.skyHor || '#d8ecf8');
  LKU.lkWarm.value.set(L.ground || '#c08a5a'); LKU.lkCool.value.set(L.skyTop || '#6a86b8');
  const wa = (L.windDir ?? 15) * Math.PI / 180; LKU.lkWind.value.set(Math.cos(wa), Math.sin(wa)).multiplyScalar(L.wind ?? 1);
  const cx = camera.position.x, cz = camera.position.z, near = (arr, d) => [...arr].sort((a, b) => d(a) - d(b));   // the nearest ones to the camera
  const ruts = near(LK_RUTS, (r) => Math.abs(r[2] - cz) + Math.max(0, r[0] - cx, cx - r[1])), wear = near(LK_WEAR, (w) => Math.hypot(w[0] - cx, w[1] - cz));
  LKU.lkRuts.value.forEach((v, i) => (ruts[i] ? v.set(...ruts[i]) : v.set(0, 0, 0, 0)));
  LKU.lkWearP.value.forEach((v, i) => (wear[i] ? v.set(...wear[i]) : v.set(0, 0, 0, 0)));
};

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
// ---------- shared set kit: rooms, furniture, outdoor bits, generic 3D FX, and story-driven objects ----------
// Story-driven objects: register with obj('name', mesh); then worldAt(f) can return W.obj = { name: {x,y,z,ry,rx,rz,s,vis} } (any field optional).
// Generic FX pools (all real 3D, inked): W.rings [{x,y,z,s,tx,ty,tz}] (radio/sound/magic rings), W.puffs [{x,y,z,s}] (dust, smoke, foam), W.bolts [[[x,y,z],...]] (sparks).
const OBJ = {}, ANIM = [];
const obj = (name, m) => { OBJ[name] = m; m.userData.home = { p: m.position.clone(), r: m.rotation.clone(), s: m.scale.clone() }; return m; };
const anim = (fn) => ANIM.push(fn);                  // anim((W, f) => { ... }) for background life (spinning, flicker, sway)
const grp = (x = 0, z = 0, parent = world) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.set = true; parent.add(g); return g; };
const mat = (color, o = {}) => toon({ color, ...o });
const hexMat = {}; const C = (hex) => (hexMat[hex] ??= mat(hex));   // cached flat colour material

// ----- rooms and architecture -----
/** open-front room: floor, back + side walls, skirting; o: {w, d, h, floor, wall, wallL, wallR, skirt, ceiling, noL, noR} */
/** wall with a doorway along z (at local x), gap centred at z0 */
const mkDoorWall = (G, x, d, h, z0, gap = 1.4, m = M.plaster) => { const a = z0 - gap / 2 + d / 2, b = d / 2 - (z0 + gap / 2);
  add(tbox(0.2, h, a, 2), m, x, h / 2, -d / 2 + a / 2, G, { cast: false }); add(tbox(0.2, h, b, 2), m, x, h / 2, d / 2 - b / 2, G, { cast: false }); add(tbox(0.2, h - 2.3, gap, 2), m, x, 2.3 + (h - 2.3) / 2, z0, G, { cast: false }); };
const mkRoom = (G, o) => {
  const { w = 10, d = 8, h = 3.4 } = o;
  add(tbox(w, 0.2, d, 2), o.floor || M.parquet, 0, -0.1, 0, G, { cast: false });
  add(tbox(w, h, 0.2, 2), o.wall || M.plaster, 0, h / 2, -d / 2, G, { cast: false });
  if (!o.noL) add(tbox(0.2, h, d, 2), o.wallL || o.wall || M.plaster, -w / 2, h / 2, 0, G, { cast: false });
  if (!o.noR) add(tbox(0.2, h, d, 2), o.wallR || o.wall || M.plaster, w / 2, h / 2, 0, G, { cast: false });
  const sk = o.skirt || M.woodDark; add(box(w, 0.18, 0.06), sk, 0, 0.09, -d / 2 + 0.12, G, { cast: false });
  for (const s of [-1, 1]) add(box(0.06, 0.18, d), sk, s * (w / 2 - 0.12), 0.09, 0, G, { cast: false });
  if (o.ceiling) add(box(w, 0.12, d), o.ceiling, 0, h, 0, G, { cast: false });
  return G;
};
const mkBeams = (G, w, d, h, n = 4, m = M.woodDark) => { for (let i = 0; i < n; i++) add(box(w, 0.22, 0.2), m, 0, h - 0.11, -d / 2 + (i + 0.5) * d / n, G, { cast: false }); };
const mkDoor = (G, x, z, ry = 0, col = '#6a3f24', w = 1.0, h = 2.2) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(w + 0.16, h + 0.08, 0.08), M.woodDark, 0, (h + 0.08) / 2, 0, g); add(box(w, h, 0.1), C(col), 0, h / 2, 0.03, g);
  for (const y of [0.55, 1.5]) add(box(w * 0.7, 0.6, 0.03), M.woodDark, 0, y, 0.09, g);
  add(sph(0.04), M.brass, w * 0.38, 1.05, 0.1, g); return g; };
const mkWindow = (G, x, y, z, ry = 0, w = 1.6, h = 1.8, city = false) => windowPane(w, h, G, x, y, z, ry, city);
const mkFrame = (G, x, y, z, ry, w, h, draw, frameCol = '#8a5a32') => { // picture on a wall; draw(g, W, H) paints the canvas
  const [c, g] = mkCanvas(512, Math.round(512 * h / w)); draw(g, c.width, c.height); const t = ctex(c);
  const fr = new THREE.Group(); fr.position.set(x, y, z); fr.rotation.y = ry; G.add(fr);
  add(box(w + 0.1, h + 0.1, 0.05), C(frameCol), 0, 0, 0, fr); add(new THREE.PlaneGeometry(w, h), toon({ map: t }), 0, 0, 0.03, fr, { cast: false }); return fr; };
const mkColumn = (G, x, z, h = 3.4, r = 0.18, m = M.plaster) => { add(cyl(r, r * 1.1, h, 12), m, x, h / 2, z, G); add(box(r * 3, 0.16, r * 3), m, x, h - 0.08, z, G); add(box(r * 3, 0.16, r * 3), m, x, 0.08, z, G); };
const mkCurtains = (G, x, y, z, w, h, col = '#b5243a', ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) add(cyl(0.07, 0.09, h, 8), C(col), s * (w / 2 - 0.08 - k * 0.12), -h / 2, 0.05 + (k % 2) * 0.04, g, { cast: false });
  add(cyl(0.025, 0.025, w + 0.3, 6), M.brass, 0, 0.02, 0.04, g).rotation.z = Math.PI / 2; return g; };

// ----- furniture and clutter -----
const mkTable = (G, x, z, w = 1.6, d = 0.9, h = 0.78, m = M.wood, cloth) => { const g = new THREE.Group(); g.position.set(x, 0, z); G.add(g);
  add(box(w, 0.07, d), cloth || m, 0, h, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.07, h, 0.07), m, sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08), g);
  if (cloth) add(box(w + 0.04, 0.3, d + 0.04), cloth, 0, h - 0.15, 0, g); return g; };
const mkChair = (G, x, z, ry = 0, m = M.woodDark, seat) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(0.48, 0.06, 0.46), seat || m, 0, 0.46, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.05, 0.46, 0.05), m, sx * 0.2, 0.23, sz * 0.19, g);
  add(box(0.48, 0.55, 0.05), m, 0, 0.76, -0.21, g); return g; };
const mkCrate = (G, x, z, s = 0.6, y = 0, ry = 0) => { const m = add(tbox(s, s, s, 0.6), M.plank, x, y + s / 2, z, G); m.rotation.y = ry;
  for (const k of [-1, 1]) add(box(s + 0.02, 0.06, 0.04), M.woodDark, x, y + s / 2 + k * s * 0.3, z + s / 2, G); return m; };
const mkBarrel = (G, x, z, s = 1, y = 0) => { const m = add(cyl(0.3 * s, 0.26 * s, 0.85 * s, 14), M.wood, x, y + 0.425 * s, z, G);
  for (const h of [0.15, 0.7]) add(cyl(0.305 * s, 0.305 * s, 0.05, 14), M.iron, x, y + h * s, z, G); return m; };
const BOOKC = ['#b5463a', '#2f5f9a', '#3f8f4f', '#d9a441', '#7a4fa0', '#e0e0d8', '#2b2f3d'];
const mkShelf = (G, x, y, z, w = 2, ry = 0, rows = 1, seed = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
  const r = P.rng(seed); for (let k = 0; k < rows; k++) { add(box(w, 0.05, 0.3), M.woodDark, 0, k * 0.42, 0, g);
    for (let bx = -w / 2 + 0.06; bx < w / 2 - 0.08;) { const bw = 0.05 + r() * 0.05, bh = 0.24 + r() * 0.12; add(box(bw, bh, 0.22), C(BOOKC[Math.floor(r() * BOOKC.length)]), bx + bw / 2, k * 0.42 + 0.025 + bh / 2, 0, g); bx += bw + 0.01; } }
  return g; };
const mkLamp = (G, x, y, z, shade = '#3f8f4f') => { add(cyl(0.08, 0.1, 0.03, 10), M.brass, x, y + 0.015, z, G); add(cyl(0.012, 0.012, 0.35, 6), M.brass, x, y + 0.19, z, G);
  add(new THREE.ConeGeometry(0.13, 0.12, 12, 1, true), C(shade), x, y + 0.38, z, G); return add(sph(0.05), M.bulb, x, y + 0.34, z, G, { cast: false }); };
const mkCandle = (G, x, y, z) => { add(cyl(0.025, 0.025, 0.16, 8), M.cream, x, y + 0.08, z, G); const fl = add(sph(0.022, 8, 6), glow('#ffd27a', '#ffb02a', 1.4), x, y + 0.19, z, G, { cast: false });
  fl.scale.y = 1.6; anim((W, f) => { fl.scale.set(1 + 0.15 * Math.sin(f * 0.7 + x * 9), 1.5 + 0.3 * Math.sin(f * 0.9 + z * 7), 1); });
  G.updateMatrixWorld(true); if (typeof fireLight === 'function') fireLight(G.localToWorld(V3(x, y + 0.22, z)).toArray(), '#ffb060', 0.22, 2.6); return fl; };   // a candle lights the table
const mkHangLamp = (G, x, y, z, len = 0.8) => { add(cyl(0.008, 0.008, len, 4), M.black, x, y - len / 2, z, G, { cast: false }); add(new THREE.ConeGeometry(0.22, 0.18, 14, 1, true), M.iron, x, y - len, z, G, { cast: false });
  const b = add(sph(0.07), M.bulb, x, y - len - 0.05, z, G, { cast: false }); return b; };
const mkRug = (G, x, z, w, d, col = '#b5463a', border = '#f2c14e') => { add(box(w, 0.012, d), C(border), x, 0.006, z, G, { cast: false }); add(box(w - 0.2, 0.014, d - 0.2), C(col), x, 0.008, z, G, { cast: false }); };
const mkPlant = (G, x, z, s = 1, y = 0) => { add(cyl(0.16 * s, 0.12 * s, 0.3 * s, 10), M.copper, x, y + 0.15 * s, z, G);
  for (let k = 0; k < 7; k++) { const a = k * 0.9; const l = add(new THREE.ConeGeometry(0.06 * s, 0.5 * s, 5), M.green, x + Math.cos(a) * 0.08 * s, y + 0.5 * s, z + Math.sin(a) * 0.08 * s, G); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } };
const mkRopePosts = (G, pts, h = 0.95) => { pts.forEach(([x, z]) => { add(cyl(0.05, 0.07, h, 10), M.brass, x, h / 2, z, G); add(sph(0.07), M.brass, x, h + 0.04, z, G); });
  for (let i = 0; i < pts.length - 1; i++) tube(sagPts(V3(pts[i][0], h - 0.05, pts[i][1]), V3(pts[i + 1][0], h - 0.05, pts[i + 1][1]), 0.18), 0.03, M.velvet, G, 12); };
const mkBunting = (G, a, b, n = 10, cols = ['#d63a32', '#f2c14e', '#3a6fd1', '#f7f7f4']) => { tube(sagPts(a, b, 0.35), 0.012, M.black, G, 16);
  for (let i = 1; i < n; i++) { const t = i / n, p = V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 0.35 * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
    const fl = add(new THREE.ConeGeometry(0.12, 0.26, 3), C(cols[i % cols.length]), p.x, p.y - 0.14, p.z, G, { cast: false }); fl.rotation.z = Math.PI; } };
const mkBench = (G, x, z, w = 2, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  add(box(w, 0.07, 0.4), M.wood, 0, 0.45, 0, g); for (const s of [-1, 1]) add(box(0.07, 0.45, 0.36), M.woodDark, s * (w / 2 - 0.15), 0.225, 0, g); return g; };
const mkPapers = (G, x, y, z, n = 5, seed = 3) => { const r = P.rng(seed); for (let k = 0; k < n; k++) { const m = add(box(0.21, 0.004, 0.29), M.cream, x + (r() - 0.5) * 0.3, y + 0.003 + k * 0.004, z + (r() - 0.5) * 0.2, G, { cast: false }); m.rotation.y = (r() - 0.5) * 1.2; } };

// ----- outdoor -----
const mkGround = (G, w, d, m = C('#8fbf6a'), y = 0) => add(tbox(w, 0.2, d, 3), m, 0, y - 0.1, 0, G, { cast: false });
const mkTree = (G, x, z, s = 1, leaf = '#3f8f4f') => { add(cyl(0.12 * s, 0.18 * s, 2.2 * s, 8), M.wood, x, 1.1 * s, z, G);
  for (const [dx, dy, dz, r] of [[0, 2.5, 0, 0.9], [0.5, 2.2, 0.2, 0.6], [-0.45, 2.3, -0.2, 0.65], [0.1, 3.0, -0.1, 0.6]]) add(sph(r * s, 10, 8), C(leaf), x + dx * s, dy * s, z + dz * s, G); };
const mkBush = (G, x, z, s = 1, col = '#4f9f4a') => { for (const [dx, dz, r] of [[0, 0, 0.45], [0.35, 0.1, 0.32], [-0.3, -0.05, 0.34]]) add(sph(r * s, 9, 7), C(col), x + dx * s, r * s * 0.8, z + dz * s, G); };
const mkRock = (G, x, z, s = 1, col = '#9a948a') => { const m = add(new THREE.DodecahedronGeometry(0.5 * s, 0), C(col), x, 0.25 * s, z, G); m.rotation.set(x, z, x * z); m.scale.y = 0.6; return m; };
const mkFence = (G, x0, x1, z, h = 0.9) => { for (let x = x0; x <= x1 + 1e-6; x += 1.2) add(box(0.09, h, 0.09), M.wood, x, h / 2, z, G); for (const y of [h * 0.4, h * 0.85]) add(box(x1 - x0, 0.07, 0.05), M.woodLight, (x0 + x1) / 2, y, z, G); };
const mkHut = (G, x, z, s = 1, ry = 0, wall = M.plank, roof = C('#c9a25a')) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); G.add(g);
  add(tbox(2.4, 1.8, 2, 1), wall, 0, 0.9, 0, g); const r = add(new THREE.ConeGeometry(2.1, 1.3, 4), roof, 0, 2.45, 0, g); r.rotation.y = Math.PI / 4; add(box(0.6, 1.2, 0.05), M.woodDark, 0, 0.6, 1.01, g); return g; };
/** a sailing ship (hull, deck, 1-2 masts, sails); returns the group so it can be registered with obj() */
const mkShip = (G, x, z, s = 1, ry = 0, hullCol = '#5a3a24', sailCol = '#f3ead6', masts = 2) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); G.add(g);
  const sh = new THREE.Shape(); sh.moveTo(-3, 0.6); sh.lineTo(3.4, 0.6); sh.quadraticCurveTo(3.0, -0.3, 1.8, -0.8); sh.lineTo(-2.6, -0.8); sh.quadraticCurveTo(-3.1, -0.3, -3, 0.6);
  const hull = add(new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false }), C(hullCol), 0, 0, -0.9, g); hull.position.z = -0.9;
  add(box(6.2, 0.08, 1.7), M.plank, 0.1, 0.6, 0, g); add(box(6.4, 0.12, 0.06), M.woodLight, 0.1, 0.78, 0.88, g); add(box(6.4, 0.12, 0.06), M.woodLight, 0.1, 0.78, -0.88, g);
  for (let k = 0; k < masts; k++) { const mx = masts === 1 ? 0 : -1.2 + k * 2.4; add(cyl(0.07, 0.09, 4.4, 8), M.wood, mx, 2.8, 0, g);
    const sail = add(new THREE.PlaneGeometry(1.9, 1.6, 6, 4), C(sailCol), mx + 0.05, 3.35, 0, g);   // sail bottom at 2.55 m: passengers' heads stay clear sail.rotation.y = Math.PI / 2; sail.material.side = THREE.DoubleSide;
    add(cyl(0.035, 0.035, 2.2, 6), M.wood, mx, 4.15, 0, g).rotation.x = Math.PI / 2; }
  return g; };

// ----- generic FX pools -----
const kRingMat = new THREE.MeshBasicMaterial({ color: '#7fe6ff', transparent: true, opacity: 0.85 }); kRingMat.userData = {};
const kRings = Array.from({ length: 10 }, () => { const m = add(new THREE.TorusGeometry(1, 0.06, 6, 40), kRingMat, 0, -50, 0, world, { cast: false }); m.visible = false; m.userData.noCheck = true; return m; });   // effects: never a clash
const kPuffMat = mat('#f4efe6');
const kPuffs = Array.from({ length: 14 }, () => { const m = add(new THREE.IcosahedronGeometry(1, 1), kPuffMat, 0, -50, 0, world, { cast: false }); m.visible = false; m.userData.noCheck = true; return m; });
const kBoltMat = new THREE.MeshBasicMaterial({ color: '#e8f6ff' }); kBoltMat.userData = {};
const kBoltG = new THREE.Group(); world.add(kBoltG);
const runAnims = (W, f) => {
  for (const [k, m] of Object.entries(OBJ)) { const d = W.obj && W.obj[k], h = m.userData.home;
    if (!d) { m.visible = true; m.position.copy(h.p); m.rotation.copy(h.r); m.scale.copy(h.s); continue; }
    m.visible = d.vis ?? true; m.position.set(d.x ?? h.p.x, d.y ?? h.p.y, d.z ?? h.p.z); m.rotation.set(d.rx ?? h.r.x, d.ry ?? h.r.y, d.rz ?? h.r.z);
    if (d.s != null) m.scale.setScalar(d.s); else m.scale.copy(h.s); if (d.sx != null) m.scale.x = d.sx; if (d.sy != null) m.scale.y = d.sy; if (d.sz != null) m.scale.z = d.sz; }
  kRings.forEach((r, i) => { const d = W.rings && W.rings[i]; r.visible = !!d; if (d) { r.position.set(d.x, d.y, d.z); r.scale.setScalar(d.s); if (d.tx != null) r.quaternion.copy(camera.quaternion); else r.rotation.set(Math.PI / 2, 0, 0); } });   // emphasis rings always face the lens: true circles, never ovals
  if (W.ringColor) kRingMat.color.set(W.ringColor); else kRingMat.color.set('#7fe6ff');
  kPuffs.forEach((p, i) => { const d = W.puffs && W.puffs[i]; p.visible = !!d; if (d) { p.position.set(d.x, d.y, d.z); p.scale.setScalar(d.s); } });
  if (W.puffColor) kPuffMat.color.set(W.puffColor); else kPuffMat.color.set('#f4efe6');
  while (kBoltG.children.length) kBoltG.children.pop().geometry.dispose();
  for (const pts of W.bolts || []) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), pts.length * 3, 0.018, 5, false), kBoltMat); kBoltG.add(m); }
  ANIM.forEach((a) => a(W, f));
};
/** tall outdoor palm (curved trunk, drooping fronds) */
const mkPalmTree = (G, x, z, s = 1, lean = 0.2) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = lean * 7; G.add(g);
  const pts = [V3(0, 0, 0), V3(lean * 0.6, 1.6, 0), V3(lean * 1.6, 3.2, 0), V3(lean * 2.6, 4.4, 0)]; tube(pts, 0.14, M.wood, g, 12).castShadow = true;
  const top = pts[3]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, l = add(sph(0.9, 10, 6), C(i % 2 ? '#3f8f4f' : '#4fa04a'), top.x + Math.cos(a) * 0.75, top.y - 0.25, top.z + Math.sin(a) * 0.75, g);
    l.scale.set(1.25, 0.1, 0.32); l.rotation.set(0, -a, -0.5); } add(sph(0.22, 8, 6), M.woodDark, top.x, top.y - 0.1, top.z, g); return g; };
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
// ---------- ready-made scenes, second batch: office, control room, battleship, bank, gallery, parlour ----------
// Same contract as 37_scenes.js: setX(x, z, opts) here, K.place('x', x, z, opts) in story.js. Each set has its own palette, a named story object,
// and foreground pieces close to the lens, so low cameras never look at a bare floor.
const lac = (col, gloss = 0.35, wear = 0.9) => toon({ color: col }, { gloss, wear });
const gild = toon({ color: '#d9a845' }, { gloss: 0.7, metal: 1, wear: 0.5 });
/** flat picture on any plane: draw(g, W, H) */
const decal = (G, x, y, z, w, h, draw, ry = 0, px = 512, basic = false) => { const [c, g] = mkCanvas(px, Math.round(px * h / w)); draw(g, c.width, c.height);
  const m = add(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: ctex(c), toneMapped: false }) : toon({ map: ctex(c) }), x, y, z, G, { cast: false }); m.rotation.y = ry; return m; };
/** wall clock, faces +z (rotate with ry); hands turn at `speed` rad per frame from hour h0 */
const wallClock = (G, x, y, z, r = 0.45, o = {}) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; G.add(g);
  add(cyl(r, r, 0.1, 28), o.rim || M.woodDark, 0, 0, 0, g, { cast: false }).rotation.x = Math.PI / 2;
  const f_ = decal(g, 0, 0, 0.055, r * 1.72, r * 1.72, (c, W, H) => { c.fillStyle = '#f7f2e4'; c.fillRect(0, 0, W, H); c.translate(W / 2, H / 2); c.fillStyle = '#26262c';
    for (let k = 0; k < 12; k++) { c.save(); c.rotate(k * Math.PI / 6); c.fillRect(-7, -W * 0.46, 14, k % 3 ? 26 : 52); c.restore(); } }, 0, 256); f_.geometry = new THREE.CircleGeometry(r * 0.86, 28);
  for (const [len, w, k] of [[0.42, 0.055, 1 / 12], [0.68, 0.035, 1]]) { const p = new THREE.Group(); p.position.z = 0.07 + w * 0.2; g.add(p); add(box(r * w * 2, r * len, 0.012), M.black, 0, r * len / 2, 0, p, { cast: false });
    anim((W, f) => { p.rotation.z = -((o.h0 ?? 10) / 12 * Math.PI * 2 * (k === 1 ? 12 : 1)) - f * (o.speed ?? 0.004) * k; }); }
  return g; };
/** candlestick telephone (period 1900-1930) or a desk set; col sets the colour */
const mkPhone = (G, x, y, z, col = '#1f1c20', old = true) => { const g = new THREE.Group(); g.position.set(x, y, z); G.add(g); const m = lac(col, 0.7, 0.3);
  if (old) { add(cyl(0.09, 0.11, 0.05, 14), m, 0, 0.025, 0, g); add(cyl(0.022, 0.03, 0.3, 8), m, 0, 0.2, 0, g); const c = add(new THREE.ConeGeometry(0.06, 0.09, 12, 1, true), M.brass, 0, 0.37, 0.05, g); c.rotation.x = -Math.PI / 2; add(cyl(0.03, 0.035, 0.18, 10), m, 0.09, 0.27, 0, g).rotation.z = 0.15; }
  else { add(box(0.24, 0.09, 0.2), m, 0, 0.045, 0, g); add(cyl(0.065, 0.065, 0.03, 16), M.white, 0, 0.105, 0.02, g); const h = add(box(0.3, 0.05, 0.06), m, 0, 0.15, -0.05, g); for (const s of [-1, 1]) add(cyl(0.045, 0.05, 0.05, 10), m, s * 0.13, 0.12, -0.05, g); }
  return g; };
const mkTypewriter = (G, x, y, z, ry = 0, col = '#23262b') => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); const m = lac(col, 0.6, 0.5);
  add(box(0.44, 0.12, 0.4), m, 0, 0.06, 0, g); add(box(0.4, 0.12, 0.16), m, 0, 0.16, -0.12, g); add(cyl(0.045, 0.045, 0.52, 12), M.black, 0, 0.26, -0.13, g).rotation.z = Math.PI / 2;
  add(box(0.24, 0.26, 0.008), M.white, 0, 0.38, -0.16, g).rotation.x = -0.15; const ks = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) ks.push([0.032, 0.02, 0.03, -0.16 + k * 0.04, 0.13 + r * 0.012, 0.17 - r * 0.05]);
  add(mergeBoxes(ks), M.cream, 0, 0, 0, g, { cast: false }); return g; };
/** pale scrubbed boards (ship decks, plywood): bg colour, seam colour */
const boards = (bg, seam, n = 8, seed = 1) => { const [c, g] = mkCanvas(512, 512), r = P.rng(seed); for (let k = 0; k < n; k++) { g.fillStyle = bg; g.fillRect(0, k * 512 / n, 512, 512 / n); g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,60,30'},${0.05 + r() * 0.1})`; g.fillRect(0, k * 512 / n, 512, 512 / n); g.fillStyle = seam; g.fillRect(0, k * 512 / n, 512, 4); g.fillRect(((k * 197) % 512), k * 512 / n, 4, 512 / n); for (let j = 0; j < 3; j++) { g.fillStyle = 'rgba(110,80,50,0.18)'; g.fillRect(r() * 400, (k + 0.2 + r() * 0.6) * 512 / n, 60 + r() * 120, 2); } } return c; };
/** in-tray with a leaning paper stack */
const mkStack = (G, x, y, z, n = 14, seed = 1) => { const r = P.rng(seed * 17 + 3), l = []; for (let k = 0; k < n; k++) l.push([0.24 + r() * 0.02, 0.022, 0.32, (r() - 0.5) * 0.03, 0.011 + k * 0.023, (r() - 0.5) * 0.03, (r() - 0.5) * 0.18]);
  return add(mergeBoxes(l), M.cream, x, y, z, G); };

// ===== 13. OFFICE: a records office, sea-green walls, a wall of card drawers and pigeonholes, public counter, desks with typewriters =====
// o: { name: sign over the counter, desk: sign on the desk, wall: '#7fb0a4' }
const setOffice = (x, z, o = {}) => {
  const G = grp(x, z), W = 11, D = 9, H = 3.9, oak = lac('#a8703a', 0.4, 0.8), oakD = lac('#6a4024', 0.35, 1.0), wall = texM(P.plaster(8, 42), 4, 3, o.wall || '#8cc0b2'), low = lac(o.dado || '#2f6a62', 0.3, 0.9);
  const lino = [mkCanvas(256, 256)].map(([c, g]) => { for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.fillStyle = (i + k) % 2 ? '#e9dcc0' : '#4f7f8a'; g.fillRect(i * 64, k * 64, 64, 64); } return c; })[0];
  const fl = texM(lino, 3, 2.5); fl.userData.lk = { gloss: 0.4, wear: 1.2 };
  mkRoom(G, { w: W, d: D, h: H, floor: fl, wall, skirt: oakD, ceiling: C('#efe6d2') }); frontWall(G, W, D, H, wall, '#6a4024');
  for (const [px, pz, ry, len] of [[0, -D / 2 + 0.13, 0, W], [-W / 2 + 0.13, 0, Math.PI / 2, D], [W / 2 - 0.13, 0, Math.PI / 2, D]]) { add(box(len, 1.15, 0.05), low, px, 0.6, pz, G, { cast: false }).rotation.y = ry; add(box(len, 0.07, 0.09), oak, px, 1.2, pz, G, { cast: false }).rotation.y = ry; }
  // the wall of drawers: carcass, fronts, brass pulls, labels (four draw calls)
  { const f = [], pull = [], lab = [], rg = rngOf(o, 5); add(box(6.2, 2.7, 0.5), oakD, -0.6, 1.4, -D / 2 + 0.4, G); add(box(6.4, 0.12, 0.6), oak, -0.6, 2.8, -D / 2 + 0.4, G);
    for (let i = 0; i < 14; i++) for (let k = 0; k < 7; k++) { const out_ = rg() < 0.06 ? 0.16 : 0, X = -3.46 + i * 0.44, Y = 0.3 + k * 0.36; f.push([0.4, 0.32, 0.05 + out_ * 2, X, Y, -D / 2 + 0.67 + out_]); lab.push([0.2, 0.09, 0.01, X, Y + 0.06, -D / 2 + 0.7 + out_ * 2]); pull.push([0.1, 0.03, 0.03, X, Y - 0.07, -D / 2 + 0.71 + out_ * 2]); }
    add(mergeBoxes(f), oak, 0, 0, 0, G, { cast: false }); add(mergeBoxes(lab), M.cream, 0, 0, 0, G, { cast: false }); add(mergeBoxes(pull), M.brass, 0, 0, 0, G, { cast: false }); }
  books(G, -2.6, 2.86, -D / 2 + 0.45, 5); books(G, 1.2, 2.86, -D / 2 + 0.45, 4, 0.2); mkStack(G, 0.2, 2.86, -D / 2 + 0.45, 12, 4); add(sph(0.2, 18, 12), lac('#3a7fb0', 0.6), -1.2, 3.12, -D / 2 + 0.5, G); add(cyl(0.1, 0.12, 0.08, 10), M.brass, -1.2, 2.9, -D / 2 + 0.5, G);
  // public counter with a brass rail, bell and forms: the clerk stands behind it
  add(box(4.4, 1.0, 0.6), oak, -0.6, 0.5, -1.9, G); add(box(4.6, 0.07, 0.8), oakD, -0.6, 1.03, -1.9, G); add(mergeBoxes([-1.65, -0.55, 0.55, 1.65].map((k) => [0.95, 0.7, 0.03, k - 0.6, 0.5, -1.585])), oakD, 0, 0, 0, G, { cast: false });
  sign([[o.name || 'REGISTRAR', 1]], 2.6, 0.5, G, -0.6, 3.35, -D / 2 + 0.16, 0, { bg: '#8a2f2a', fg: '#f7e6b8', border: '#f2c14e' });
  mkStack(G, -2.3, 1.07, -1.9, 16, 2); mkStack(G, 1.1, 1.07, -1.95, 9, 6); add(cyl(0.09, 0.1, 0.02, 14), M.black, -0.1, 1.08, -1.7, G); add(new THREE.SphereGeometry(0.075, 14, 8, 0, 7, 0, Math.PI / 2), M.brass, -0.1, 1.09, -1.7, G); mkLamp(G, 0.6, 1.07, -2.0);
  // two working desks, one near the lens
  for (const [dx, dz, s] of [[2.9, 0.9, 1], [-3.4, 1.0, 2]]) { mkTable(G, dx, dz, 1.7, 0.9, 0.78, oakD); add(box(0.5, 0.66, 0.8), oak, dx + 0.52, 0.42, dz, G); mkTypewriter(G, dx - 0.15, 0.815, dz + 0.05, Math.PI, s === 1 ? '#23262b' : '#5a2a2a'); mkLamp(G, dx + 0.62, 0.815, dz - 0.2, '#2f8f5a'); mkStack(G, dx - 0.62, 0.815, dz, 8 + s * 5, s); mkPhone(G, dx + 0.4, 0.815, dz + 0.22); mkChair(G, dx, dz - 0.95, 0, oakD); }
  sign([[o.desk || 'FORMS', 1]], 0.5, 0.16, G, 2.55, 0.9, 1.38, 0, { bg: '#26262c', fg: '#f7e6b8', border: '#d9a845' });
  // steel filing cabinets with an open drawer
  for (let k = 0; k < 3; k++) { const cx = W / 2 - 0.5, cz = -3.4 + k * 0.85; add(box(0.7, 1.5, 0.75), lac(['#5a7a5a', '#6a8a6a', '#5a7a5a'][k], 0.4, 1), cx, 0.75, cz, G); for (let j = 0; j < 4; j++) { const op = k === 1 && j === 2 ? 0.4 : 0; add(box(0.05 + op, 0.32, 0.66), lac('#7a9a78', 0.4), cx - 0.37 - op / 2, 0.22 + j * 0.365, cz, G, { cast: false }); add(box(0.03, 0.04, 0.2), M.brass, cx - 0.41 - op, 0.28 + j * 0.365, cz, G, { cast: false }); }
    if (k === 1) for (let j = 0; j < 6; j++) add(box(0.02, 0.3, 0.55), j % 2 ? M.cream : C('#d9a86a'), cx - 0.46 - j * 0.055, 1.02, cz, G, { cast: false }); }
  mkPlant(G, W / 2 - 0.5, -0.4, 1.3); wallClock(G, 3.6, 3.0, -D / 2 + 0.16, 0.42, { h0: 9 });
  for (const wz of [-1.5, 1.7]) { mkWindow(G, -W / 2 + 0.12, 2.35, wz, Math.PI / 2, 1.5, 1.7, true); sunShaft(G, [-W / 2 + 0.3, 2.4, wz], 6, 0.6, 1.2, '#fff2d0', 0.07, [1, 0, 0]); }
  mkFrame(G, W / 2 - 0.13, 2.4, 1.6, -Math.PI / 2, 1.5, 1.0, (g, w, h) => { g.fillStyle = '#f0e2bc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a3a'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#8a2f2a'; g.fillRect(w * 0.42, h * 0.28, w * 0.16, h * 0.44); g.fillStyle = '#6a4a2a'; for (let k = 0; k < 5; k++) g.fillRect(w * 0.12, h * (0.3 + k * 0.1), w * 0.22, 5), g.fillRect(w * 0.66, h * (0.3 + k * 0.1), w * 0.22, 5); });
  { const fan = new THREE.Group(); fan.position.set(0.6, H - 0.55, 0.6); G.add(fan); add(cyl(0.03, 0.03, 0.5, 6), M.brass, 0.6, H - 0.27, 0.6, G, { cast: false }); add(cyl(0.12, 0.12, 0.12, 12), M.brass, 0, 0, 0, fan, { cast: false }); for (let k = 0; k < 4; k++) { const b = add(box(0.9, 0.02, 0.18), oak, Math.cos(k * Math.PI / 2) * 0.55, 0, -Math.sin(k * Math.PI / 2) * 0.55, fan, { cast: false }); b.rotation.y = k * Math.PI / 2; } fan.userData.noCheck = true; anim((W, f) => { fan.rotation.y = f * 0.09; }); }
  add(cyl(0.16, 0.13, 0.36, 12), M.steelDark, 1.9, 0.18, 1.7, G); for (let k = 0; k < 5; k++) add(new THREE.IcosahedronGeometry(0.07, 0), M.cream, 1.9 + (k - 2) * 0.09, k < 3 ? 0.38 : 0.05, 1.7 + (k % 2) * 0.12 + (k > 2 ? 0.3 : 0), G);   // paper bin
  for (const [wx, wz] of [[-0.6, -0.8], [0, 2.4], [0.4, 0.8]]) lkWear(x + wx, z + wz, 1.2, 0.8);
  return sceneHandle('office', G, o); };

// ===== 14. CONTROL ROOM: a dark blue-green war room, one huge lit world map, rows of consoles, clocks, alarm level lights, a red phone =====
// o: { title: 'MISSILE WARNING', clocks: [...], level: name }   The story lights the alarm with W.level = 0..5, W.alarm = true and draws tracks with W.tracks = 0..1
const setControl = (x, z, o = {}) => {
  const G = grp(x, z), W = 14, D = 12, H = 5.6, pan = lac('#3a7386', 0.35, 0.6), con = lac('#d8dccb', 0.4, 0.7), conD = lac('#7f9a98', 0.35), wall = lac('#4f8fa0', 0.15, 0.6);
  const fl = texM(P.stone(163, 96, 6, 88, 128, 128), 6, 5, '#b8d4d6'); fl.userData.lk = { gloss: 0.55, wear: 0.6 };
  mkRoom(G, { w: W, d: D, h: H, floor: fl, wall, skirt: M.black, ceiling: C('#5f8a98') }); frontWall(G, W, D, H, wall, '#6a7a80');
  { const l = []; for (let k = -6; k <= 6; k += 1.0) l.push([0.07, H, 0.05, k, H / 2, -D / 2 + 0.12]); for (const s of [-1, 1]) for (let k = -5; k <= 5; k += 1.0) l.push([0.05, H, 0.07, s * (W / 2 - 0.12), H / 2, k]); add(mergeBoxes(l), pan, 0, 0, 0, G, { cast: false }); }
  // the big map, polar view, drawn once; sweep, tracks and alarm lights are live
  const mw = 7.2, mh = 3.4, my = 3.35, mz = -D / 2 + 0.3; add(box(mw + 0.35, mh + 0.35, 0.2), M.black, 0, my, mz - 0.08, G, { cast: false });
  decal(G, 0, my, mz + 0.04, mw, mh, (g, w, h) => { const cx = w / 2, cy = h * 0.52; g.fillStyle = '#062a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,230,210,0.4)'; g.lineWidth = 3;
    for (let k = 1; k < 8; k++) { g.beginPath(); g.arc(cx, cy, k * h * 0.13, 0, 7); g.stroke(); } for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(k * Math.PI / 6) * w, cy + Math.sin(k * Math.PI / 6) * w); g.stroke(); }
    const land = (pts, col) => { g.fillStyle = col; g.strokeStyle = '#bff7e0'; g.lineWidth = 5; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a * w, b * h) : g.moveTo(a * w, b * h))); g.closePath(); g.fill(); g.stroke(); };
    land([[0.03, 0.5], [0.1, 0.38], [0.2, 0.36], [0.3, 0.44], [0.36, 0.55], [0.33, 0.68], [0.28, 0.78], [0.22, 1.0], [0.05, 1.0]], '#2f8f6a');   // North America
    land([[0.43, 0.56], [0.49, 0.52], [0.53, 0.6], [0.5, 0.75], [0.455, 0.74]], '#e6f0ea');                                                             // Greenland
    land([[0.42, 0.0], [0.45, 0.16], [0.56, 0.24], [0.66, 0.3], [0.74, 0.42], [0.8, 0.6], [0.92, 0.7], [1.0, 0.66], [1.0, 0.0]], '#c05a3a');              // Eurasia
    g.fillStyle = '#eafff6'; g.font = 'bold 30px monospace'; g.fillText('THULE', w * 0.515, h * 0.8); g.fillText('U.S.A.', w * 0.12, h * 0.86); g.fillText('U.S.S.R.', w * 0.74, h * 0.18); g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(w * 0.475, h * 0.68, 12, 0, 7); g.fill(); }, 0, 1536, true).userData.noCheck = true;
  sign([[o.title || 'MISSILE WARNING', 1]], 3.4, 0.36, G, 0, my + mh / 2 + 0.3, mz + 0.05, 0, { bg: '#0b1a24', fg: '#7dffd8', border: '#7dffd8' });
  const trM = new THREE.MeshBasicMaterial({ color: '#ff5040', toneMapped: false }), tracks = []; for (let k = 0; k < 9; k++) { const a = V3(0.6 + k * 0.32, my + 1.45 - (k % 3) * 0.25, mz + 0.08), b = V3(-2.7 + k * 0.17, my - 0.7 - (k % 4) * 0.18, mz + 0.08), g_ = new THREE.Group(); G.add(g_);
    const ln = add(new THREE.PlaneGeometry(1, 0.035), trM, 0, 0, 0, g_, { cast: false }), hd = add(new THREE.CircleGeometry(0.07, 12), trM, 0, 0, 0.01, g_, { cast: false }); ln.userData.noCheck = hd.userData.noCheck = true; tracks.push([g_, ln, hd, a, b]); }
  anim((W, f) => tracks.forEach(([g_, ln, hd, a, b], k) => { const u = Math.max(0, Math.min(1, (W.tracks || 0) * 1.5 - k * 0.055)); g_.visible = u > 0.01; const e = a.clone().lerp(b, u), dx = e.x - a.x, dy = e.y - a.y; ln.position.set((a.x + e.x) / 2, (a.y + e.y) / 2, a.z); ln.scale.x = Math.max(0.001, Math.hypot(dx, dy)); ln.rotation.z = Math.atan2(dy, dx); hd.position.copy(e); hd.scale.setScalar(1 + 0.3 * Math.sin(f * 0.4 + k)); }));
  // side screens: a round radar scope (sweeping) and the alarm level board
  { const sw = new THREE.Group(); sw.position.set(-5.35, 3.5, mz + 0.05); G.add(sw); add(cyl(1.05, 1.05, 0.14, 36), M.black, 0, 0, -0.06, sw, { cast: false }).rotation.x = Math.PI / 2; const d = decal(sw, 0, 0, 0.03, 1.9, 1.9, (g, w) => { g.fillStyle = '#083024'; g.fillRect(0, 0, w, w); g.strokeStyle = '#3ad08a'; g.lineWidth = 4; for (let k = 1; k < 5; k++) { g.beginPath(); g.arc(w / 2, w / 2, k * w * 0.115, 0, 7); g.stroke(); } g.fillStyle = '#b8ffd8'; for (const [a, b] of [[0.3, 0.35], [0.62, 0.3], [0.7, 0.66]]) { g.beginPath(); g.arc(a * w, b * w, 9, 0, 7); g.fill(); } }, 0, 512, true); d.geometry = new THREE.CircleGeometry(0.95, 36); d.userData.noCheck = true;
    const s_ = add(new THREE.CircleGeometry(0.93, 20, 0, 0.6), new THREE.MeshBasicMaterial({ color: '#5affa8', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }), 0, 0, 0.05, sw, { cast: false }); s_.userData.ndSkip = s_.userData.noCheck = true; anim((W, f) => { s_.rotation.z = -f * 0.06; }); }
  { const lb = new THREE.Group(); lb.position.set(5.35, 3.45, mz); G.add(lb); add(box(1.9, 2.7, 0.12), M.black, 0, 0, 0, lb, { cast: false }); sign([['ALARM LEVEL', 1]], 1.7, 0.26, lb, 0, 1.15, 0.08, 0, { bg: '#8a1f1a', fg: '#fff4dc', border: '#fff4dc' });
    const cols = ['#4ad06a', '#b8d84a', '#f2c14e', '#ff8a2a', '#ff3a2a']; cols.forEach((c, k) => { const yy = -1.05 + k * 0.42, on = glow(c, c, 1.3), off = lac('#3a4a4f', 0.3), m = add(box(1.2, 0.32, 0.1), off, 0.2, yy, 0.1, lb, { cast: false }), num = decal(lb, -0.66, yy, 0.075, 0.3, 0.32, (g, w, h) => { g.fillStyle = '#0b1a24'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4dc'; g.font = `bold ${h * 0.95}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k + 1, w / 2, h * 0.55); }, 0, 128);
      anim((W, f) => { const lv = W.level ?? 1, lit = k < lv && !(k === lv - 1 && lv > 2 && f % 14 < 5); m.material = lit ? on : off; }); }); }
  const clocks = o.clocks || ['THULE', 'COLORADO', 'NEW YORK', 'MOSCOW']; clocks.forEach((n, k) => { const cx = -4.6 + k * 3.07; for (const s of [-1]) wallClock(G, s * (W / 2 - 0.16), 3.9, -3.2 + k * 2.1, 0.4, { ry: Math.PI / 2, h0: 3 + k * 2, rim: M.black }); sign([[n, 1]], 1.1, 0.22, G, -W / 2 + 0.17, 3.25, -3.2 + k * 2.1, Math.PI / 2, { bg: '#0b1a24', fg: '#ffd84a', border: '#ffd84a' }); });
  // consoles in two stepped rows facing the map; the back row stands on a platform
  add(box(11, 0.36, 4.0), conD, 0, 0.18, 2.6, G, { cast: false }); add(box(11, 0.05, 0.12), M.yellow, 0, 0.37, 0.62, G, { cast: false });
  const btn = [[], [], [], []]; const console_ = (cx, cy, cz, i) => { add(box(1.9, 0.6, 0.8), con, cx, cy + 0.3, cz, G); const top = add(box(1.9, 0.08, 0.62), conD, cx, cy + 0.66, cz + 0.14, G); top.rotation.x = 0.22; add(box(1.9, 0.44, 0.26), con, cx, cy + 0.8, cz - 0.28, G);
    for (const s of [-1, 0, 1]) { const sc = add(box(0.46, 0.3, 0.04), s === (i % 3) - 1 ? glow('#e0923a', '#8a4a10', 0.5) : glow('#3fb88a', '#0f5a3a', 0.5), cx + s * 0.58, cy + 0.83, cz - 0.14, G, { cast: false }); sc.userData.noCheck = true; }
    const rg = P.rng(i * 7 + 5); for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++) btn[Math.floor(rg() * 4)].push([0.08, 0.04, 0.07, cx - 0.8 + k * 0.16, cy + 0.73 - r * 0.035, cz + r * 0.16]);
    { const l = []; for (let k = 0; k < 9; k++) l.push([1.5, 0.03, 0.03, cx, cy + 0.12 + k * 0.05, cz - 0.42]); add(mergeBoxes(l), M.black, 0, 0, 0, G, { cast: false }); } };
  [-3.3, 0, 3.3].forEach((c, i) => console_(c, 0, -1.0, i)); [-3.3, 0, 3.3].forEach((c, i) => console_(c, 0.36, 2.3, i + 3));
  [M.lampRed, M.yellow, M.lampGreen, M.white].forEach((m, k) => { const b = add(mergeBoxes(btn[k]), m, 0, 0, 0, G, { cast: false }); b.userData.noCheck = true; if (k !== 3) anim((W, f) => { b.visible = k === 0 ? !W.alarm || f % 12 < 8 : (f + k * 9) % 40 > 3; }); });
  const swivel = (cx, cy, cz) => { add(cyl(0.05, 0.05, 0.4, 8), M.steel, cx, cy + 0.25, cz, G); add(cyl(0.26, 0.28, 0.07, 5), M.black, cx, cy + 0.04, cz, G); add(box(0.5, 0.09, 0.48), lac('#d9703a', 0.2), cx, cy + 0.48, cz, G); add(box(0.48, 0.42, 0.08), lac('#d9703a', 0.2), cx, cy + 0.82, cz + 0.24, G); };
  for (const c of [-4.5, 4.5]) swivel(c, 0, 0.1); for (const c of [-1.65, 1.65]) swivel(c, 0.36, 3.9);
  const rp = mkPhone(G, 0.62, 1.09, 2.42, '#d8261e', false); obj('redphone', rp); add(cyl(0.06, 0.05, 0.12, 10), M.white, -2.6, 1.12, 2.42, G); mkPapers(G, 3.0, 1.1, 2.45, 4, 5);
  const bcn = new THREE.Group(); bcn.position.set(0, H - 0.35, -1.2); G.add(bcn); add(cyl(0.2, 0.22, 0.12, 14), M.black, 0, 0.14, 0, bcn, { cast: false }); const bl = add(sph(0.18, 14, 10), M.lampRed, 0, 0, 0, bcn, { cast: false }), hl = halo(bcn, 0, 0, 0, 0.9, '#ff5040', 0.55); anim((W, f) => { hl.visible = !!W.alarm && f % 16 < 10; bl.scale.setScalar(hl.visible ? 1.15 : 1); });
  { const l = []; for (const lx of [-4, 0, 4]) for (const lz of [0.6, 3.6]) l.push([2.2, 0.06, 0.35, lx, H - 0.1, lz]); const t = add(mergeBoxes(l), glow('#f4fbff', '#dff2ff', 0.9), 0, 0, 0, G, { cast: false }); t.userData.noCheck = true; }
  for (const s of [-1, 1]) { const rk = new THREE.Group(); rk.position.set(W / 2 - 0.55, 0, -2.6 + (s + 1) * 1.5); G.add(rk); add(box(0.8, 2.3, 1.3), conD, 0, 1.15, 0, rk); for (const yy of [1.75, 1.05]) { const r_ = add(cyl(0.3, 0.3, 0.06, 20), M.cream, -0.43, yy, s * 0.02, rk, { cast: false }); r_.rotation.z = Math.PI / 2; const sp = add(box(0.03, 0.5, 0.07), M.black, -0.47, yy, 0, rk, { cast: false }); add(box(0.031, 0.07, 0.5), M.black, 0, 0, 0, sp, { cast: false }); anim((W, f) => { sp.rotation.x = Math.floor(f / 5) * 0.5 * s; }); } add(mergeBoxes(Array.from({ length: 8 }, (_, k) => [0.02, 0.05, 0.08, -0.41, 0.55, -0.45 + k * 0.13])), M.lampGreen, 0, 0, 0, rk, { cast: false }); }
  return sceneHandle('control', G, o); };

// ===== 15. BATTLESHIP: a grey dreadnought at sea, twin turrets, bridge, tripod mast, smoking funnels. fake: true shows the plywood and canvas behind the guns =====
// o: { fake, name, flag }   objects: turretA, turretB (rotation ry), gunsA, gunsB (rx lifts the barrels, x slides them off)
const setBattleship = (x, z, o = {}) => {
  const G = grp(x, z), grey = lac(o.hull || '#9fb4c2', 0.35, 1.2), greyD = lac('#71879a', 0.35, 1.2), red = lac('#a8382e', 0.25, 1.1), deck = texM(boards('#f0dcb8', '#8a7352', 8, 3), 10, 2.5), L = 34, hw = 4.1;
  const plan = (inset) => { const w = hw - inset, sh = new THREE.Shape(); sh.moveTo(L / 2 - inset, -w * 0.6); sh.quadraticCurveTo(L / 2 + 1.6 - inset, 0, L / 2 - inset, w * 0.6); sh.lineTo(L / 2 - 4, w); sh.lineTo(-L / 2 + 8, w); sh.quadraticCurveTo(-L / 2 + 1, w * 0.72, -L / 2 - 2.5 + inset * 2, 0); sh.quadraticCurveTo(-L / 2 + 1, -w * 0.72, -L / 2 + 8, -w); sh.lineTo(L / 2 - 4, -w); sh.closePath(); return sh; };
  const ext = (sh, d, y, m) => { const e = add(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 14 }), m, 0, y, 0, G, { cast: false }); e.rotation.x = Math.PI / 2; return e; };
  ext(plan(0), 2.3, -0.12, grey); ext(plan(-0.06), 0.35, -1.95, red); add(tbox(L - 6, 0.12, hw * 2 - 0.5, 1.6), deck, 1.5, -0.06, 0, G, { cast: false }); { const dk = ext(plan(0.18), 0.1, 0, deck); }
  // guard rail on both sides: stanchions and two wires
  { const st = []; for (let k = -8; k <= 15; k += 1.5) for (const s of [-1, 1]) st.push([0.05, 0.95, 0.05, k, 0.47, s * (hw - 0.22) * (k > 13 ? 0.93 : 1)]); add(mergeBoxes(st), M.white, 0, 0, 0, G); for (const s of [-1, 1]) for (const yy of [0.55, 0.92]) { add(box(21, 0.03, 0.03), M.white, 2.5, yy, s * (hw - 0.22), G, { cast: false }); rope(G, [-8, yy, s * (hw - 0.22)], [-16.2, yy + 0.05, s * 0.35], { sag: 0.05, amp: 0.02, r: 0.014, mat: M.white }); } }
  // a twin turret: real armour or a wooden box with its frame showing
  const turret = (tx, ty, ry, id) => { const T = new THREE.Group(); T.position.set(tx, ty, 0); T.rotation.y = ry; G.add(T); const ply = texM(boards('#e8b064', '#6a4420', 5, 7), 0.7, 0.7), body = o.fake ? ply : grey;
    add(cyl(1.45, 1.55, ty + 0.5, 24), greyD, 0, -ty / 2 + 0.05, 0, T); const sh = new THREE.Shape(); sh.moveTo(-1.75, -0.95); sh.lineTo(-1.2, -1.4); sh.lineTo(1.5, -1.25); sh.lineTo(1.9, 0); sh.lineTo(1.5, 1.25); sh.lineTo(-1.2, 1.4); sh.lineTo(-1.75, 0.95); sh.closePath();
    const b = add(new THREE.ExtrudeGeometry(sh, { depth: 1.05, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }), body, 0, 1.38, 0, T); b.rotation.x = Math.PI / 2;
    if (o.fake) { const bt = []; for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) bt.push([0.09, 1.1, 0.07, k * 0.9, 0.85, s * 1.42]); add(mergeBoxes(bt), M.woodDark, 0, 0, 0, T); const cv = add(new THREE.PlaneGeometry(1.5, 0.95, 8, 5), toon({ color: '#8fa0ac', side: THREE.DoubleSide }), 0.3, 0.92, 1.5, T, { cast: false }); cloth(cv, { pin: 'top', amp: 0.07, freq: 0.9, k: 0.8 }); }   // grey canvas flapping over bare planks
    add(box(0.5, 0.16, 0.4), greyD, 0.6, 1.5, 0.6, T); const g_ = new THREE.Group(); g_.position.set(-1.6, 0.9, 0); T.add(g_); const bar = o.fake ? lac('#8a94a0', 0.1, 1.3) : lac('#66788a', 0.5, 0.9);
    for (const s of [-1, 1]) { add(cyl(0.17, 0.26, 3.9, 16), bar, -1.95, 0, s * 0.55, g_).rotation.z = Math.PI / 2; add(cyl(0.21, 0.21, 0.22, 16), bar, -3.85, 0, s * 0.55, g_).rotation.z = Math.PI / 2; add(new THREE.CircleGeometry(0.13, 16), o.fake ? M.woodLight : M.black, -3.97, 0, s * 0.55, g_, { cast: false }).rotation.y = -Math.PI / 2; }
    obj('turret' + id, T); obj('guns' + id, g_); return T; };
  turret(-6.6, 0.55, 0, 'A'); turret(10.6, 0.55, Math.PI, 'B');
  // superstructure: deckhouse, bridge with windows and wings, conning tower, tripod mast, two funnels, boats
  add(tbox(8.6, 1.9, 4.6, 2), grey, 2.6, 0.95, -0.9, G); add(box(8.9, 0.1, 4.9), greyD, 2.6, 1.93, -0.9, G); add(tbox(3.0, 1.9, 3.6, 2), grey, -0.3, 2.9, -0.9, G); add(box(3.2, 0.1, 6.2), greyD, -0.5, 3.88, -0.9, G); add(box(2.2, 1.35, 3.0), grey, -0.2, 4.6, -0.9, G); add(box(2.5, 0.1, 3.3), greyD, -0.2, 5.3, -0.9, G);
  { const win = [], fr = []; for (let k = 0; k < 4; k++) win.push([0.04, 0.55, 0.5, -1.33, 4.8, -1.95 + k * 0.7]); for (let k = 0; k < 3; k++) win.push([0.45, 0.55, 0.04, -0.85 + k * 0.65, 4.8, 0.62]); add(mergeBoxes(win), glassOf('#2e4f62'), 0, 0, 0, G, { cast: false }); }
  for (let k = 0; k < 5; k++) { const p_ = add(cyl(0.2, 0.2, 0.06, 16), M.brass, -0.9 + k * 1.55, 1.25, 1.42, G, { cast: false }); p_.rotation.x = Math.PI / 2; const q_ = add(new THREE.CircleGeometry(0.14, 16), glassOf('#2e4f62'), -0.9 + k * 1.55, 1.25, 1.46, G, { cast: false }); }
  add(box(0.8, 1.6, 0.06), greyD, 6.2, 0.85, 1.43, G, { cast: false }); add(sph(0.05), M.brass, 6.48, 0.9, 1.5, G);
  add(cyl(0.13, 0.17, 9.5, 10), greyD, 1.5, 6.2, -0.9, G); for (const s of [-1, 1]) { const lg = add(cyl(0.09, 0.12, 8.2, 8), greyD, 2.4, 5.6, -0.9 + s * 0.8, G); lg.rotation.set(-s * 0.18, 0, 0.2); } add(cyl(0.75, 0.6, 0.6, 14), grey, 1.4, 8.7, -0.9, G); add(box(0.08, 0.08, 4.4), greyD, 1.5, 10.2, -0.9, G);
  for (const [k, s] of [[3.9, 1], [6.0, 0.9]]) { add(cyl(0.72 * s, 0.78 * s, 4.4, 20), grey, k, 4.0, -0.9, G); add(cyl(0.75 * s, 0.75 * s, 0.7, 20), M.black, k, 6.0, -0.9, G); add(cyl(0.79 * s, 0.79 * s, 0.16, 20), red, k, 4.9, -0.9, G); emitter([x + k, 6.4, z - 0.9], 'smoke', { col: '#4a4e56', size: 0.9, alpha: 0.5, vel: [1.2, 1.7, 0], n: 60 }); }
  for (const s of [0, 1]) { const b = new THREE.Group(); b.position.set(5.4 + s * 2.9 - 2.2, 2.6, 1.9); G.add(b); const hul = add(sph(0.5, 16, 10), M.white, 0, 0, 0, b); hul.scale.set(2.1, 0.75, 0.8); add(box(1.9, 0.08, 0.7), M.woodLight, 0, 0.27, 0, b, { cast: false }); for (const e of [-1, 1]) tube([V3(e * 0.75, -0.6, -0.5), V3(e * 0.75, 0.9, -0.45), V3(e * 0.75, 1.05, 0)], 0.04, greyD, b, 10); }
  add(box(3.0, 0.42, 0.05), greyD, 3.0, 0.62, 1.42, G, { cast: false }); sign([[o.name || 'H.M.S. TIGER', 1]], 2.6, 0.42, G, 2.6, 0.55, 1.47, 0, { bg: '#26303a', fg: '#f7e6b8', border: '#d9a845' });
  // deck clutter: bollards, ventilators, a capstan with its chain, coiled hawsers, shells or paint pots near the lens
  for (const [bx, bz] of [[-10.5, 2.2], [-3.2, 3.2], [8.2, 3.2], [-10.5, -2.2]]) for (const k of [0, 0.5]) { add(cyl(0.14, 0.17, 0.5, 12), greyD, bx + k, 0.25, bz, G); add(cyl(0.2, 0.2, 0.08, 12), greyD, bx + k, 0.5, bz, G); }
  for (const [vx, vz] of [[-2.9, -2.6], [7.8, -2.4], [7.6, 2.3]]) { add(cyl(0.2, 0.22, 1.2, 14), grey, vx, 0.6, vz, G); const h_ = add(new THREE.SphereGeometry(0.36, 16, 12, 0, 7, 0, 1.75), grey, vx - 0.1, 1.35, vz, G); h_.rotation.z = Math.PI / 2; add(new THREE.CircleGeometry(0.33, 18), red, vx - 0.17, 1.35, vz, G, { cast: false }).rotation.y = -Math.PI / 2; }
  add(cyl(0.42, 0.5, 0.75, 16), M.iron, -12.2, 0.37, 0, G); { const l = []; for (let k = 0; k < 14; k++) l.push([0.22, k % 2 ? 0.05 : 0.12, k % 2 ? 0.14 : 0.05, -12.8 - k * 0.2, 0.06, 0.3 - k * 0.012]); add(mergeBoxes(l), M.black, 0, 0, 0, G, { cast: false }); }
  for (const [cx, cz] of [[-2.2, 2.9], [-9.0, 2.6]]) for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(0.36 - k * 0.07, 0.045, 6, 20), C('#d9b46a'), cx, 0.05 + k * 0.07, cz, G, { cast: false }).rotation.x = Math.PI / 2;
  if (o.fake) { for (const [px, pz, c] of [[-4.0, 2.6, '#7f93a3'], [-3.65, 2.9, '#d63a32'], [-4.3, 2.95, '#f2c14e']]) { add(cyl(0.13, 0.12, 0.28, 14), M.steel, px, 0.14, pz, G); add(cyl(0.12, 0.12, 0.02, 14), C(c), px, 0.285, pz, G, { cast: false }); } mkCrate(G, -4.9, 3.0, 0.5); const pl = add(box(2.2, 0.05, 0.3), M.woodLight, -5.4, 0.55, 2.95, G); pl.rotation.z = 0.12; }
  else for (let k = 0; k < 4; k++) { add(cyl(0.13, 0.13, 0.55, 14), M.brass, -4.6 + k * 0.34, 0.27, 2.9, G); add(new THREE.ConeGeometry(0.13, 0.3, 14), red, -4.6 + k * 0.34, 0.7, 2.9, G); }
  const fl_ = add(new THREE.PlaneGeometry(1.9, 1.15, 14, 5), toon({ map: ctex((() => { const [c, g] = mkCanvas(512, 310); g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, 512, 310); g.fillStyle = '#c8242c'; g.fillRect(228, 0, 56, 310); g.fillRect(0, 127, 512, 56); g.fillStyle = '#26408a'; g.fillRect(0, 0, 228, 127); g.strokeStyle = '#fff'; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 0); g.lineTo(228, 127); g.moveTo(228, 0); g.lineTo(0, 127); g.moveTo(114, 0); g.lineTo(114, 127); g.moveTo(0, 63); g.lineTo(228, 63); g.stroke(); g.strokeStyle = '#c8242c'; g.lineWidth = 12; g.beginPath(); g.moveTo(114, 0); g.lineTo(114, 127); g.moveTo(0, 63); g.lineTo(228, 63); g.stroke(); return c; })()), side: THREE.DoubleSide }), 16.55, 3.1, 0, G, { cast: false }); cloth(fl_, { pin: 'left', amp: 0.18, freq: 1.1 }); add(cyl(0.05, 0.06, 3.9, 8), M.woodLight, 15.55, 1.9, 0, G);
  for (const s of [-1, 1]) rope(G, [1.5, 10.2, -0.9 + s * 2.1], [-15.5, 1.0, s * 0.3], { sag: 0.12, amp: 0.06, r: 0.012 }); rope(G, [1.5, 10.6, -0.9], [15.5, 3.8, 0], { sag: 0.12, amp: 0.06, r: 0.012 });
  foamAt(x, z, 18.5, 4.8); for (const s of [-1, 1]) emitter([x - 18.6, -1.7, z + s * 0.8], 'spray', {});
  waterPlane(2400, 2400, x, -2.15, z, world).userData.noCheck = true;
  return sceneHandle('battleship', G, o); };

// ===== 16. BANK: green marble hall, brass teller grilles, a great round vault door standing open on stacked gold =====
// o: { name, vault: 1 (open) | 0 }   objects: vaultDoor (ry: 0 shut, -1.9 open), goldpile
const setBank = (x, z, o = {}) => {
  const G = grp(x, z), W = 13, D = 11, H = 5.8, green = texM(P.marble(191), 3, 2, '#7fb8a0'), cream = texM(P.marble(192), 3, 2, '#fbeed2'), steel = lac('#a8b4be', 0.75, 0.5); steel.userData.lk.metal = 1; green.userData.lk = { gloss: 0.6, wear: 0.3 }; cream.userData.lk = { gloss: 0.4, wear: 0.4 };
  const chk = [mkCanvas(256, 256)].map(([c, g]) => { g.fillStyle = '#fdf3da'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#2f5f52'; g.save(); g.translate(128, 128); g.rotate(Math.PI / 4); g.fillRect(-52, -52, 104, 104); g.restore(); g.strokeStyle = '#c9a25a'; g.lineWidth = 8; g.strokeRect(0, 0, 256, 256); return c; })[0], fl = texM(chk, 2, 2); fl.userData.lk = { gloss: 0.65, wear: 0.5 };
  mkRoom(G, { w: W, d: D, h: H, floor: fl, wall: cream, skirt: green, ceiling: lac('#fffaf0', 0, 0.2) }); frontWall(G, W, D, H, cream, '#3a5a4a');
  for (const [px, pz, ry, len] of [[0, -D / 2 + 0.14, 0, W], [-W / 2 + 0.14, 0, Math.PI / 2, D], [W / 2 - 0.14, 0, Math.PI / 2, D]]) { add(box(len, 1.3, 0.06), green, px, 0.65, pz, G, { cast: false }).rotation.y = ry; add(box(len, 0.08, 0.1), gild, px, 1.33, pz, G, { cast: false }).rotation.y = ry; add(box(len, 0.3, 0.2), gild, px, H - 0.35, pz, G, { cast: false }).rotation.y = ry; }
  // teller line on the left: counter, brass bars, windows, name plates
  const tx = -2.5, tz = -2.5; add(box(6.4, 1.05, 0.7), green, tx, 0.525, tz, G); add(box(6.6, 0.08, 0.95), cream, tx, 1.09, tz, G);
  { const bars = [], posts = []; for (let k = 0; k <= 4; k++) posts.push([0.12, 1.6, 0.12, tx - 3.2 + k * 1.6, 1.93, tz]); for (let k = 0; k < 40; k++) { const bx = tx - 3.12 + k * 0.16, m = ((k * 0.16) % 1.6); const hole = m > 0.42 && m < 1.12; bars.push([0.025, hole ? 0.9 : 1.5, 0.025, bx, hole ? 2.23 : 1.9, tz]); } bars.push([6.5, 0.07, 0.07, tx, 2.7, tz], [6.5, 0.04, 0.04, tx, 1.78, tz]); add(mergeBoxes(bars), gild, 0, 0, 0, G, { cast: false }); add(mergeBoxes(posts), M.woodDark, 0, 0, 0, G);
    ['LOANS', 'PAYING', 'SAVINGS', 'GOLD'].forEach((n, k) => sign([[n, 1]], 1.0, 0.24, G, tx - 2.4 + k * 1.6, 2.9, tz + 0.05, 0, { bg: '#2f5f52', fg: '#f7e6b8', border: '#d9a845' })); }
  for (const k of [-2.4, 0.8]) { mkStack(G, tx + k + 0.45, 1.13, tz - 0.1, 7, k + 9); add(mergeBoxes([0, 1, 2].map((j) => [0.26, 0.05, 0.13, tx + k - 0.4, 1.16 + j * 0.052, tz + 0.12, j * 0.1])), C('#7fbf7a'), 0, 0, 0, G); }
  // the vault: steel frame, thick round door on a hinge, spoked wheel, gold inside
  const vx = 3.9, vy = 1.75, vz = -D / 2 + 0.12; add(box(4.1, 3.9, 0.3), lac('#5f6f7c', 0.6, 0.6), vx, 1.95, vz, G); add(cyl(1.5, 1.5, 0.05, 40), lac('#1c2a30', 0.2, 0), vx, vy, vz + 0.17, G, { cast: false }).rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(1.55, 0.13, 10, 44), gild, vx, vy, vz + 0.2, G);
  { const gb = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 6 - r; k++) gb.push([0.34, 0.16, 0.2, vx - 0.9 + k * 0.36 + r * 0.18, vy - 1.0 + r * 0.17, vz + 0.3]); const g_ = add(mergeBoxes(gb), toon({ color: '#ffcf4a', emissive: '#c88a1a', emissiveIntensity: 0.35 }, { gloss: 0.85, metal: 1 }), 0, 0, 0, G); obj('goldpile', g_); for (let k = 0; k < 14; k++) add(cyl(0.02, 0.02, 0.05, 6), M.brass, vx + Math.cos(k * 0.449) * 1.8, vy + Math.sin(k * 0.449) * 1.8, vz + 0.17, G, { cast: false }); }
  { const h_ = new THREE.Group(); h_.position.set(vx + 1.6, vy, vz + 0.35); h_.rotation.y = o.vault === 0 ? 0 : 1.75; G.add(h_); const d = new THREE.Group(); d.position.set(-1.6, 0, 0.14); h_.add(d); add(cyl(1.42, 1.5, 0.42, 40), steel, 0, 0, 0, d).rotation.x = Math.PI / 2; add(cyl(1.1, 1.1, 0.06, 36), lac('#7f8f9c', 0.7), 0, 0, 0.23, d, { cast: false }).rotation.x = Math.PI / 2;
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; add(cyl(0.065, 0.065, 0.3, 10), gild, Math.cos(a) * 1.44, Math.sin(a) * 1.44, 0, d, { cast: false }).rotation.z = a - Math.PI / 2; }
    const wh = new THREE.Group(); wh.position.z = 0.42; d.add(wh); add(new THREE.TorusGeometry(0.44, 0.05, 8, 28), gild, 0, 0, 0, wh); add(cyl(0.09, 0.09, 0.3, 12), gild, 0, 0, -0.08, wh).rotation.x = Math.PI / 2; for (let k = 0; k < 5; k++) { const s = add(cyl(0.028, 0.028, 0.95, 8), gild, 0, 0, 0, wh, { cast: false }); s.rotation.z = k * Math.PI / 5; } obj('vaultWheel', wh); obj('vaultDoor', h_); }
  sign([[o.name || 'NATIONAL BANK', 1]], 4.2, 0.62, G, -2.5, 4.5, -D / 2 + 0.16, 0, { bg: '#2f5f52', fg: '#f7e6b8', border: '#d9a845' }); wallClock(G, 0.95, 4.35, -D / 2 + 0.18, 0.5, { rim: gild, h0: 2 });
  for (const s of [-1, 1]) for (const cz of [-0.9, 3.0]) { const cx = s * 5.3; add(cyl(0.34, 0.38, H - 0.8, 20), green, cx, H / 2, cz, G); for (const [yy, r] of [[0.2, 0.52], [H - 0.55, 0.52]]) add(box(r * 2, 0.3, r * 2), gild, cx, yy, cz, G); }
  // writing desk with pens and blotter close to the lens, rope queue, palms, globe lamps
  add(box(1.7, 0.08, 0.7), cream, 0.6, 1.04, 1.7, G); add(cyl(0.12, 0.3, 1.0, 14), green, 0.6, 0.5, 1.7, G); add(cyl(0.34, 0.4, 0.1, 18), gild, 0.6, 0.05, 1.7, G); add(cyl(0.05, 0.07, 0.1, 10), lac('#26408a', 0.8), 0.3, 1.13, 1.65, G); add(cyl(0.008, 0.008, 0.32, 5), M.white, 0.32, 1.28, 1.65, G).rotation.z = -0.4; mkPapers(G, 0.85, 1.08, 1.7, 5, 3); mkLamp(G, 1.25, 1.08, 1.65, '#2f8f5a');
  mkRopePosts(G, [[-4.2, -0.4], [-2.6, -0.4], [-1.0, -0.4]]); for (const [px, pz] of [[-5.7, 1.2], [5.8, 1.0], [1.35, -4.9]]) mkPlant(G, px, pz, 1.7);
  for (const lx of [-3, -0.4]) for (const lz of [-0.6, 2.8]) { add(cyl(0.02, 0.02, 1.3, 6), M.brass, lx, H - 0.65, lz, G, { cast: false }); const b = add(sph(0.24, 18, 12), glow('#fff6dc', '#ffe0a0', 0.9), lx, H - 1.45, lz, G, { cast: false }); add(cyl(0.12, 0.2, 0.1, 14), gild, lx, H - 1.24, lz, G, { cast: false }); halo(G, lx, H - 1.45, lz, 0.45, '#ffe6b0', 0.3); }
  for (const s of [-1, 1]) for (const wz of [-3.2, 1.0]) { mkWindow(G, s * (W / 2 - 0.12), 3.3, wz, -s * Math.PI / 2, 1.3, 2.4, true); sunShaft(G, [s * (W / 2 - 0.3), 3.6, wz], 7, 0.6, 1.3, '#fff4d8', 0.07, [-s, 0, 0]); }
  add(box(2.4, 0.02, 5.6), lac('#a8302e', 0, 1.3), 1.9, 0.012, 1.0, G, { cast: false }); add(box(2.6, 0.012, 5.8), gild, 1.9, 0.008, 1.0, G, { cast: false });
  return sceneHandle('bank', G, o); };

// ===== 17. GALLERY: plum walls hung to the ceiling with gilded pictures, a skylight, one easel in the middle for the story's picture =====
const PAINT = {   // original little paintings: draw(g, w, h)
  sea: (g, w, h) => { g.fillStyle = '#f2c890'; g.fillRect(0, 0, w, h * 0.5); g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(w * 0.68, h * 0.36, h * 0.1, 0, 7); g.fill(); g.fillStyle = '#2f7f9a'; g.fillRect(0, h * 0.5, w, h); g.fillStyle = '#7fc8d0'; for (let k = 0; k < 14; k++) g.fillRect((k * 97) % w, h * (0.54 + (k % 7) * 0.06), w * 0.14, 6); g.fillStyle = '#5a3a24'; g.fillRect(w * 0.28, h * 0.5, w * 0.2, h * 0.06); g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(w * 0.38, h * 0.18); g.lineTo(w * 0.38, h * 0.48); g.lineTo(w * 0.24, h * 0.48); g.fill(); },
  hills: (g, w, h) => { g.fillStyle = '#a8d4e8'; g.fillRect(0, 0, w, h); for (const [c, y, a] of [['#7fb87a', 0.45, 0.1], ['#4f9a5a', 0.6, 0.07], ['#2f7a4a', 0.78, 0.05]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 20; i++) g.lineTo(i * w / 20, h * (y + a * Math.sin(i * 0.7 + y * 9))); g.lineTo(w, h); g.fill(); } g.fillStyle = '#c8402e'; g.fillRect(w * 0.6, h * 0.52, w * 0.14, h * 0.12); g.fillStyle = '#6a2f22'; g.beginPath(); g.moveTo(w * 0.57, h * 0.52); g.lineTo(w * 0.67, h * 0.42); g.lineTo(w * 0.77, h * 0.52); g.fill(); },
  lady: (g, w, h) => { g.fillStyle = '#3a4a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b0503a'; g.beginPath(); g.ellipse(w / 2, h * 1.02, w * 0.4, h * 0.42, 0, 0, 7); g.fill(); g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(w / 2, h * 0.37, h * 0.2, 0, 7); g.fill(); g.fillStyle = '#f4d8b8'; g.beginPath(); g.ellipse(w / 2, h * 0.41, h * 0.125, h * 0.16, 0, 0, 7); g.fill(); g.fillStyle = '#26262c'; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * h * 0.05, h * 0.4, h * 0.013, 0, 7); g.fill(); } g.fillRect(w / 2 - h * 0.03, h * 0.49, h * 0.06, 4); g.fillStyle = '#f7ecd8'; g.fillRect(w * 0.36, h * 0.6, w * 0.28, h * 0.05); },
  fruit: (g, w, h) => { g.fillStyle = '#5a3a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6dcc4'; g.fillRect(0, h * 0.66, w, h); for (const [a, b, r, c] of [[0.32, 0.6, 0.12, '#d84a2e'], [0.48, 0.62, 0.11, '#f2b23a'], [0.62, 0.6, 0.12, '#7fa83a'], [0.42, 0.45, 0.1, '#e0803a'], [0.55, 0.46, 0.1, '#a83a4a']]) { g.fillStyle = c; g.beginPath(); g.arc(a * w, b * h, r * h, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(a * w - r * h * 0.3, b * h - r * h * 0.3, r * h * 0.2, 0, 7); g.fill(); } g.fillStyle = '#3a6a8a'; g.fillRect(w * 0.26, h * 0.7, w * 0.48, h * 0.08); },
  ship: (g, w, h) => { PAINT.sea(g, w, h); g.fillStyle = 'rgba(30,40,70,0.45)'; g.fillRect(0, 0, w, h); }, abstract: (g, w, h) => { const c = ['#e0583a', '#f2c14e', '#2f7f9a', '#26262c', '#f7f2e4', '#5f9a5a']; for (let k = 0; k < 16; k++) { g.fillStyle = c[k % 6]; g.fillRect((k * 131) % w, (k * 77) % h, w * 0.3, h * 0.22); } } };
// o: { wall: '#6a2f4a', title: sign over the door, hero: draw(g, w, h) for the easel, heroW, heroH }   objects: easel (the whole easel)
const setGallery = (x, z, o = {}) => {
  const G = grp(x, z), W = 13, D = 11, H = 5.6, col = o.wall || '#8a3f5c', wall = texM(P.plaster(18, 200), 3, 2, col), parq = relief(texM(P.planks(201), 7, 6, '#e8b878'), 0.012, 0.45);
  mkRoom(G, { w: W, d: D, h: H, floor: parq, wall, skirt: M.cream }); frontWall(G, W, D, H, wall, '#4a2434');
  // coved ceiling with a long glass roof light
  for (const s of [-1, 1]) { add(box(4.2, 0.14, D), C('#f3e6ce'), s * 4.4, H, 0, G, { cast: false }); } for (const s of [-1, 1]) add(box(4.7, 0.14, 1.6), C('#f3e6ce'), 0, H, s * (D / 2 - 0.8), G, { cast: false });
  { const rl = add(box(4.6, 0.05, D - 3.2), glow('#eaf6ff', '#dff0ff', 0.75), 0, H + 0.1, 0, G, { cast: false }); rl.userData.noCheck = true; const b = []; for (let k = -3; k <= 3; k++) b.push([4.6, 0.12, 0.08, 0, H, k * 1.2]); for (let k = -1; k <= 1; k++) b.push([0.08, 0.12, D - 3.2, k * 1.5, H, 0]); add(mergeBoxes(b), M.white, 0, 0, 0, G, { cast: false }); }
  for (const [px, pz, ry, len] of [[0, -D / 2 + 0.14, 0, W], [-W / 2 + 0.14, 0, Math.PI / 2, D], [W / 2 - 0.14, 0, Math.PI / 2, D]]) { for (const [yy, hh, m] of [[H - 0.3, 0.35, M.cream], [0.95, 0.09, gild], [4.85, 0.05, gild]]) add(box(len, hh, 0.12), m, px, yy, pz, G, { cast: false }).rotation.y = ry; add(box(len, 0.8, 0.05), lac('#4a2434', 0.3), px, 0.5, pz, G, { cast: false }).rotation.y = ry; }
  const K_ = ['sea', 'hills', 'lady', 'fruit', 'ship', 'abstract'], hang = (hx, hy, hz, ry, w, h, k) => { const f = mkFrame(G, hx, hy, hz, ry, w, h, PAINT[K_[k % 6]], '#c8963a'); add(box(w + 0.26, h + 0.26, 0.04), gild, 0, 0, -0.02, f, { cast: false }); return f; };
  [[-5.2, 1.95, 1.3, 1.0], [-5.2, 3.7, 1.3, 1.6], [-3.2, 2.9, 1.9, 2.5], [-0.0, 3.9, 2.6, 1.2], [3.2, 2.9, 1.9, 2.5], [5.2, 1.95, 1.3, 1.0], [5.2, 3.7, 1.3, 1.6]].forEach(([a, b, w, h], k) => hang(a, b, -D / 2 + 0.17, 0, w, h, h > w * 1.2 ? 2 : [0, 1, 3, 4][k % 4]));
  add(box(2.4, 1.5, 0.05), M.black, 0, 2.15, -D / 2 + 0.13, G, { cast: false }); hang(0, 2.15, -D / 2 + 0.18, 0, 2.2, 1.3, 1);
  for (const s of [-1, 1]) [[-3.2, 2.1, 1.6, 1.2], [-3.2, 3.8, 1.6, 1.1], [-0.9, 2.9, 1.8, 2.4], [1.4, 2.1, 1.5, 1.1], [1.4, 3.8, 1.5, 1.2], [3.6, 2.9, 1.6, 2.2]].forEach(([a, b, w, h], k) => hang(s * (W / 2 - 0.17), b, a, -s * Math.PI / 2, w, h, h > w * 1.2 ? (k % 4 === 1 ? 5 : 2) : [1, 0, 3, 4][(k + (s > 0 ? 1 : 0)) % 4]));
  const E = new THREE.Group(); E.position.set(0, 0, -1.6); G.add(E); const ew = o.heroW || 1.3, eh = o.heroH || 1.6; for (const s of [-1, 1]) { const l = add(box(0.07, 2.7, 0.06), M.wood, s * 0.45, 1.33, 0, E); l.rotation.z = s * 0.13; l.rotation.x = -0.08; } const bk = add(box(0.06, 2.5, 0.06), M.wood, 0, 1.2, -0.55, E); bk.rotation.x = 0.32; add(box(1.5, 0.08, 0.16), M.woodDark, 0, 0.92, 0.12, E);
  const hf = mkFrame(E, 0, 0.98 + eh / 2, 0.12, 0, ew, eh, o.hero || PAINT.abstract, '#c8963a'); hf.rotation.x = -0.08; add(box(ew + 0.24, eh + 0.24, 0.04), gild, 0, 0, -0.02, hf, { cast: false }); add(box(ew + 0.02, eh + 0.02, 0.02), C('#e6d6b4'), 0, 0, -0.05, hf, { cast: false }); add(box(ew, 0.06, 0.03), M.woodLight, 0, 0, -0.07, hf, { cast: false }); obj('easel', E); if (hf.children[1]) text(hf.children[1]);
  mkRopePosts(G, [[-1.5, -0.7], [0, -0.45], [1.5, -0.7]]); if (o.title) sign([[o.title, 1]], 3.4, 0.4, G, 0, 5.1, -D / 2 + 0.24, 0, { bg: '#4a2434', fg: '#f7e6b8', border: '#d9a845' });
  // buttoned velvet bench, marble bust and vase on plinths, palms, a catalogue table near the lens
  add(box(2.6, 0.22, 0.9), lac('#2f7f78', 0, 0.7), -2.3, 0.45, 1.7, G); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(cyl(0.05, 0.03, 0.34, 8), gild, -2.3 + sx * 1.15, 0.17, 1.7 + sz * 0.33, G); add(mergeBoxes(Array.from({ length: 10 }, (_, k) => [0.05, 0.02, 0.05, -3.3 + (k % 5) * 0.5, 0.565, 1.5 + Math.floor(k / 5) * 0.4])), gild, 0, 0, 0, G, { cast: false });
  const mar = lac('#f4efe4', 0.5, 0.3); for (const [px, pz, t] of [[-4.6, -3.6, 0], [4.6, -3.6, 1]]) { add(box(0.7, 1.15, 0.7), M.cream, px, 0.575, pz, G); add(box(0.82, 0.09, 0.82), gild, px, 1.18, pz, G); if (!t) { add(cyl(0.14, 0.2, 0.16, 12), mar, px, 1.3, pz, G); const ch = add(sph(0.32, 16, 10), mar, px, 1.52, pz, G); ch.scale.set(1.15, 0.6, 0.7); add(cyl(0.09, 0.11, 0.24, 10), mar, px, 1.75, pz, G); const hd = add(sph(0.19, 16, 12), mar, px, 1.98, pz, G); hd.scale.y = 1.2; add(new THREE.ConeGeometry(0.035, 0.1, 6), mar, px, 1.96, pz + 0.2, G).rotation.x = 1.2; for (let k = 0; k < 9; k++) add(sph(0.075, 8, 6), mar, px + Math.cos(k * 0.7) * 0.15, 2.13 + (k % 2) * 0.04, pz + Math.sin(k * 0.7) * 0.14 - 0.03, G); }
    else { add(new THREE.LatheGeometry([[0.12, 0], [0.3, 0.25], [0.32, 0.5], [0.13, 0.8], [0.2, 0.95]].map(([a, b]) => new THREE.Vector2(a, b)), 22), lac('#2f6fae', 0.85, 0.2), px, 1.22, pz, G); add(new THREE.TorusGeometry(0.315, 0.02, 6, 24), gild, px, 1.68, pz, G).rotation.x = Math.PI / 2; } }
  mkPlant(G, -5.8, 3.4, 1.8); mkPlant(G, 5.8, 3.4, 1.8); mkTable(G, 3.5, 1.9, 1.3, 0.7, 0.8, M.woodDark, lac('#2f7f78', 0)); mkStack(G, 3.2, 0.84, 1.9, 8, 5); books(G, 3.75, 0.84, 1.9, 4); { const s_ = sign([['CATALOGUE', 1]], 0.55, 0.16, G, 3.5, 0.55, 2.28, 0, { bg: '#f7e6b8', fg: '#4a2434', border: '#4a2434' }); }
  for (const k of [-2, 1.4]) sunShaft(G, [0, H - 0.1, k], 6, 1.0, 1.7, '#f4fbff', 0.07);
  for (const [a, b] of [[0, 0.4], [-3, 0], [3, 0]]) lkWear(x + a, z + b, 1.3, 0.6);
  return sceneHandle('gallery', G, o); };

// ===== 18. PARLOUR: a townhouse drawing room, patterned blue paper, fire in the grate, mirror and mantel clock, piano, tea table, door to the hall =====
const paperCanvas = (bg, fg, s = 128) => { const [c, g] = mkCanvas(256, 256); g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = fg; const m = (cx, cy) => { for (let k = 0; k < 6; k++) { g.save(); g.translate(cx, cy); g.rotate(k * Math.PI / 3); g.beginPath(); g.ellipse(0, -26, 10, 22, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.fillRect(cx - 3, cy + 44, 6, 40); }; m(64, 60); m(192, 188); m(192, -68); m(64, 316); return c; };
// o: { paper: [bg, fg], sofa, view: true (street window) }   objects: clock (mantel), tea (tray), door (leaf)
const setParlour = (x, z, o = {}) => {
  const G = grp(x, z), W = 10, D = 9, H = 4.1, [pb, pf] = o.paper || ['#5f93b8', '#86b4d0'], wall = texM(paperCanvas(pb, pf), 3, 2.2), mah = lac('#7a3a22', 0.6, 0.5), sofa = lac(o.sofa || '#c8503a', 0, 0.6), wh = lac('#f7f0e0', 0.3, 0.5);
  mkRoom(G, { w: W, d: D, h: H, floor: relief(texM(P.planks(211), 5, 5, '#d9a066'), 0.012, 0.35), wall, skirt: wh, ceiling: C('#fbf4e4') }); frontWall(G, W, D, H, wall, '#f4ead6');
  for (const [px, pz, ry, len] of [[0, -D / 2 + 0.13, 0, W], [-W / 2 + 0.13, 0, Math.PI / 2, D], [W / 2 - 0.13, 0, Math.PI / 2, D]]) { add(box(len, 0.85, 0.05), wh, px, 0.43, pz, G, { cast: false }).rotation.y = ry; add(box(len, 0.07, 0.1), wh, px, 0.88, pz, G, { cast: false }).rotation.y = ry; add(box(len, 0.22, 0.18), wh, px, H - 0.16, pz, G, { cast: false }).rotation.y = ry; }
  // fireplace: marble surround, iron grate, live fire, mirror, clock, candlesticks
  const fz = -D / 2 + 0.3, mar = texM(P.marble(212), 1, 1, '#f7efe2'); for (const s of [-1, 1]) add(box(0.34, 1.35, 0.42), mar, s * 0.88, 0.675, fz, G); add(box(2.1, 0.3, 0.42), mar, 0, 1.4, fz, G); add(box(2.4, 0.09, 0.6), mar, 0, 1.6, fz + 0.04, G); add(box(1.44, 1.25, 0.06), C('#1f1a1c'), 0, 0.63, fz - 0.14, G, { cast: false }); add(box(2.6, 0.06, 0.9), mar, 0, 0.03, fz + 0.5, G, { cast: false });
  add(mergeBoxes([-0.4, -0.2, 0, 0.2, 0.4].map((k) => [0.04, 0.3, 0.04, k, 0.27, fz + 0.24]).concat([[1.0, 0.04, 0.05, 0, 0.42, fz + 0.24], [1.0, 0.04, 0.05, 0, 0.14, fz + 0.24]])), M.black, 0, 0, 0, G); for (let k = 0; k < 6; k++) add(new THREE.IcosahedronGeometry(0.09, 0), k % 2 ? M.black : glow('#ff8a3a', '#ff5a1a', 1.2), -0.35 + k * 0.14, 0.22, fz + 0.08, G, { cast: false }); flame(G, 0, 0.26, fz + 0.06, 0.75, { sparks: 1 });
  const mf = add(box(1.7, 1.5, 0.08), gild, 0, 2.6, -D / 2 + 0.15, G, { cast: false }); decal(G, 0, 2.6, -D / 2 + 0.2, 1.5, 1.3, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#a8cbd8'); gr.addColorStop(1, '#6f9fb4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.4)'; for (const [a, b] of [[0.18, 0.12], [0.36, 0.05], [0.7, 0.16]]) { g.beginPath(); g.moveTo(w * a, h); g.lineTo(w * (a + 0.3), 0); g.lineTo(w * (a + 0.3 + b), 0); g.lineTo(w * (a + b), h); g.fill(); } }, 0, 512);
  { const c = new THREE.Group(); c.position.set(0, 1.645, fz + 0.05); G.add(c); add(box(0.46, 0.1, 0.24), mah, 0, 0.05, 0, c); add(box(0.36, 0.36, 0.2), mah, 0, 0.27, 0, c); add(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 20, 1, false, 0, Math.PI), mah, 0, 0.45, 0, c).rotation.set(Math.PI / 2, -Math.PI / 2, 0, 'YXZ'); wallClock(c, 0, 0.32, 0.09, 0.14, { rim: gild, h0: o.hour ?? 5 }); obj('clock', c); } for (const s of [-1, 1]) { add(cyl(0.05, 0.08, 0.2, 10), gild, s * 0.75, 1.74, fz + 0.05, G); mkCandle(G, s * 0.75, 1.84, fz + 0.05); }
  // seating round a rug, tea table with china
  mkRug(G, 0, 0.3, 4.6, 3.4, '#2f5a6a', '#e6c27a'); add(box(3.7, 0.016, 2.5), C('#b5463a'), 0, 0.01, 0.3, G, { cast: false }); add(box(2.9, 0.018, 1.8), C('#2f5a6a'), 0, 0.012, 0.3, G, { cast: false });
  const seat = (sx, sz, w, ry) => { const g = new THREE.Group(); g.position.set(sx, 0, sz); g.rotation.y = ry; G.add(g); add(box(w, 0.26, 0.74), sofa, 0, 0.4, 0, g); add(box(w, 0.62, 0.2), sofa, 0, 0.8, -0.32, g); add(cyl(0.07, 0.07, w + 0.1, 10), mah, 0, 1.13, -0.34, g).rotation.z = Math.PI / 2; for (const s of [-1, 1]) { add(cyl(0.14, 0.14, 0.72, 14), sofa, s * (w / 2 - 0.05), 0.68, 0.02, g).rotation.x = Math.PI / 2; for (const e of [-1, 1]) add(cyl(0.05, 0.03, 0.28, 8), mah, s * (w / 2 - 0.1), 0.14, e * 0.28, g); } const n = Math.round(w / 0.4); add(mergeBoxes(Array.from({ length: n }, (_, k) => [0.05, 0.05, 0.03, -w / 2 + (k + 0.5) * w / n, 0.86, -0.21])), gild, 0, 0, 0, g, { cast: false }); return g; };
  seat(-2.75, 0.2, 2.2, Math.PI / 2); seat(2.8, -0.9, 1.0, -Math.PI / 2 + 0.25); mkTable(G, -1.0, 0.4, 0.95, 0.65, 0.62, mah);
  { const t = new THREE.Group(); t.position.set(-1.0, 0.66, 0.4); G.add(t); add(cyl(0.34, 0.34, 0.02, 24), M.steel, 0, 0.01, 0, t); const ch = lac('#f4f8fb', 0.8, 0); const pot = add(sph(0.12, 16, 12), ch, 0, 0.13, 0, t); add(cyl(0.05, 0.07, 0.04, 12), lac('#2f6fae', 0.8), 0, 0.25, 0, t); const sp = add(cyl(0.015, 0.03, 0.16, 8), ch, 0.15, 0.16, 0, t); sp.rotation.z = -0.8; add(new THREE.TorusGeometry(0.06, 0.012, 6, 14), ch, -0.14, 0.14, 0, t); for (const [a, b] of [[0.2, 0.17], [-0.2, 0.17], [0.05, -0.22]]) { add(cyl(0.05, 0.03, 0.06, 12), ch, a, 0.06, b, t); add(cyl(0.075, 0.075, 0.01, 14), ch, a, 0.025, b, t); } obj('tea', t); emitter([x - 0.85, 0.95, z + 0.4], 'smoke', { col: '#ffffff', size: 0.12, alpha: 0.25, n: 14 }); }
  // upright piano, grandfather clock, bookcase, sideboard
  { const g = new THREE.Group(); g.position.set(3.1, 0, -D / 2 + 0.5); G.add(g); add(box(1.8, 1.25, 0.5), mah, 0, 0.625, 0, g); add(box(1.9, 0.07, 0.6), mah, 0, 1.28, 0, g); add(box(1.8, 0.12, 0.4), mah, 0, 0.72, 0.4, g); add(box(1.55, 0.03, 0.2), M.white, 0, 0.8, 0.46, g, { cast: false }); add(mergeBoxes(Array.from({ length: 22 }, (_, k) => [0.03, 0.03, 0.11, -0.74 + k * 0.07, 0.82, 0.42]).filter((_, k) => k % 7 !== 2 && k % 7 !== 6)), M.black, 0, 0, 0, g, { cast: false }); for (const s of [-1, 1]) { add(box(0.09, 0.66, 0.09), mah, s * 0.82, 0.33, 0.54, g); mkCandle(G, 3.1 + s * 0.7, 1.32, -D / 2 + 0.5); } add(box(0.6, 0.4, 0.02), M.cream, 0, 1.08, 0.3, g, { cast: false }).rotation.x = -0.15; add(cyl(0.24, 0.24, 0.1, 18), sofa, 0, 0.52, 1.05, g); add(cyl(0.05, 0.16, 0.46, 10), mah, 0, 0.24, 1.05, g); }
  mkFrame(G, 3.1, 2.55, -D / 2 + 0.16, 0, 1.4, 1.0, PAINT.hills, '#c8963a'); mkFrame(G, -2.0, 2.6, -D / 2 + 0.16, 0, 0.9, 1.2, PAINT.lady, '#c8963a');
  { const g = new THREE.Group(); g.position.set(-3.6, 0, -D / 2 + 0.45); G.add(g); add(box(0.7, 0.5, 0.45), mah, 0, 0.25, 0, g); add(box(0.5, 1.3, 0.34), mah, 0, 1.1, 0, g); add(box(0.7, 0.66, 0.42), mah, 0, 2.05, 0, g); add(new THREE.ConeGeometry(0.42, 0.25, 4), mah, 0, 2.5, 0, g).rotation.y = Math.PI / 4; add(box(0.3, 0.95, 0.02), glassOf('#2a2018'), 0, 1.1, 0.18, g, { cast: false }); wallClock(g, 0, 2.05, 0.2, 0.25, { rim: gild, h0: o.hour ?? 5 }); const pn = new THREE.Group(); pn.position.set(0, 1.5, 0.21); g.add(pn); add(box(0.02, 0.6, 0.01), gild, 0, -0.3, 0, pn, { cast: false }); add(cyl(0.08, 0.08, 0.02, 16), gild, 0, -0.62, 0, pn, { cast: false }).rotation.x = Math.PI / 2; pn.children.forEach((m) => { m.userData.noCheck = true; }); anim((W, f) => { pn.rotation.z = 0.13 * Math.sin(f * 0.105); }); }
  mkShelf(G, W / 2 - 0.3, 1.3, 1.5, 1.8, -Math.PI / 2, 3, 5);
  // tall sash windows to the street on the left with heavy curtains; front door leaf at the right front
  for (const wz of [-1.9, 1.7]) { mkWindow(G, -W / 2 + 0.12, 2.3, wz, Math.PI / 2, 1.3, 2.3, !!o.city); mkCurtains(G, -W / 2 + 0.24, 3.62, wz, 2.0, 2.9, '#e0a83a', Math.PI / 2); sunShaft(G, [-W / 2 + 0.4, 2.5, wz], 6, 0.6, 1.2, '#fff2d0', 0.08, [1, 0, 0]); }
  { const d = mkDoor(G, W / 2 - 0.13, -2.7, -Math.PI / 2, '#f4ead6', 1.1, 2.5); obj('door', d); } mkPlant(G, 4.4, 3.4, 1.7); mkPlant(G, -4.4, 3.3, 1.5);
  { const c = new THREE.Group(); c.position.set(0, H - 1.0, 0.3); G.add(c); add(cyl(0.02, 0.02, 1.0, 6), gild, 0, 0.5, 0, c, { cast: false }); add(sph(0.13, 14, 10), gild, 0, 0, 0, c, { cast: false }); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; tube([V3(0, 0, 0), V3(Math.cos(a) * 0.35, -0.15, Math.sin(a) * 0.35), V3(Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55)], 0.02, gild, c, 12); add(cyl(0.025, 0.025, 0.14, 8), M.cream, Math.cos(a) * 0.55, 0.16, Math.sin(a) * 0.55, c, { cast: false }); const f_ = add(sph(0.035, 8, 6), glow('#ffd27a', '#ffb02a', 1.4), Math.cos(a) * 0.55, 0.27, Math.sin(a) * 0.55, c, { cast: false }); f_.scale.y = 1.6; add(new THREE.OctahedronGeometry(0.045), M.glass, Math.cos(a) * 0.36, -0.24, Math.sin(a) * 0.36, c, { cast: false }); } halo(c, 0, 0.2, 0, 0.8, '#ffe0a0', 0.22); }
  return sceneHandle('parlour', G, o); };
// The worlds of the website: one living set per story, for a fixed wide camera. The page asks for one with ?w=<slug>; only that one is built. Folk, cameras and lights: web/story.js. Videos: tools/site_loops.mjs
const LOOP = 150, WK = new URLSearchParams(location.search).get('w') || 'berners_street', TAU = Math.PI * 2;
const ph = (f, k = 1, o = 0) => ((f / LOOP * k + o) % 1 + 1) % 1, sn = (f, k = 1, o = 0) => Math.sin(TAU * (f / LOOP * k + o));   // everything big repeats every LOOP frames: k = times per loop
const live = (g, fn) => (anim((W, f) => fn(g, f)), g), at = (x, y, z, s = 1, ry = 0, p = world) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = ry; p.add(g); return g; };
const lit = (c, k = 1.3) => glow(c, c, k), NC = { cast: false }, two = (c) => toon({ color: c, side: THREE.DoubleSide });

/* ---- living props ---- */
const bird = (col = '#f7f4ec', s = 1) => { const g = new THREE.Group(); g.scale.setScalar(s); add(sph(0.12, 8, 6), C(col), 0, 0, 0, g, NC).scale.set(1.7, 0.8, 0.8); add(new THREE.ConeGeometry(0.05, 0.14, 6), C('#f2a03a'), 0.24, 0, 0, g, NC).rotation.z = -Math.PI / 2;
  g.wings = [-1, 1].map((k) => { const w = new THREE.Group(); g.add(w); const sh = new THREE.Shape(); sh.moveTo(-0.12, 0); sh.quadraticCurveTo(-0.16, 0.36, -0.3, 0.52); sh.quadraticCurveTo(0.12, 0.4, 0.13, 0); const m = add(new THREE.ShapeGeometry(sh), two(col), 0, 0.03, 0, w, NC); m.rotation.x = k * Math.PI / 2; w.k = k; return w; }); return g; };
/** n birds crossing the view, off screen at both ends */
const birds = (n, y, z, o = {}) => { for (let i = 0; i < n; i++) { const b = bird(o.col, (o.s || 1) * (0.85 + (i % 3) * 0.15)), w = o.w || 16, oy = ((i * 37) % 10) / 10, off = i / n * 0.5; world.add(b);
    live(b, (g, f) => { const u = ph(f, 1, off), d = o.dir || 1; g.position.set(d * (u * 2 - 1) * w, y + oy * 1.6 + 0.3 * sn(f, 3, off), z - oy * 3); g.rotation.y = d > 0 ? 0 : Math.PI; g.wings.forEach((q) => { q.rotation.x = q.k * 0.75 * sn(f, 14 + i % 3, off); }); }); } };
const perched = (x, y, z, col, s = 1, ry = 0) => { const b = bird(col, s); b.position.set(x, y, z); b.rotation.y = ry; world.add(b); return live(b, (g, f) => { const h = Math.max(0, sn(f, 5, x)) > 0.92 ? 0.06 : 0; g.position.y = y + h; g.rotation.y = ry + (sn(f, 2, z) > 0.2 ? 0.7 : 0); g.wings.forEach((q) => { q.rotation.x = q.k * (1.25 + h * 4); }); }); };
const butterfly = (x, y, z, col, i = 0) => { const g = at(x, y, z, 0.32), W2 = [-1, 1].map((k) => { const w = new THREE.Group(); g.add(w); add(new THREE.CircleGeometry(0.28, 14), two(col), 0.1, 0, k * 0.25, w, NC).rotation.x = -Math.PI / 2; add(new THREE.CircleGeometry(0.19, 14), two(col), -0.18, 0, k * 0.19, w, NC).rotation.x = -Math.PI / 2; w.k = k; return w; });
  add(cyl(0.03, 0.03, 0.5, 6), M.black, 0, 0, 0, g, NC).rotation.z = Math.PI / 2; return live(g, (q, f) => { q.position.set(x + 0.8 * sn(f, 1, i * 0.3), y + 0.3 * sn(f, 3, i * 0.2), z + 0.4 * sn(f, 2, i * 0.4)); q.rotation.y = i + 1.2 * sn(f, 1, i * 0.3 + 0.2); q.rotation.z = 0.5; W2.forEach((w) => { w.rotation.x = w.k * -0.9 * (0.5 + 0.5 * sn(f, 26, i * 0.17)); }); }); };
/** horse, cow, dog ... : body length, height, colours; looks along +x */
const beast = (x, z, o = {}) => { const g = at(x, o.y || 0, z, o.s || 1, o.ry || 0), c = C(o.col || '#8a5a32'), d = C(o.dark || '#3a2418'), i = x + z; const bd = add(cyl(0.34, 0.36, 1.3, 14), c, 0, 1.15, 0, g); bd.rotation.z = Math.PI / 2; for (const k of [-1, 1]) add(sph(0.36, 12, 9), c, k * 0.6, 1.15, 0, g);
  if (o.spots) for (const [a, b, e] of [[-0.3, 1.25, 0.3], [0.3, 1.1, 0.32], [0.6, 1.35, 0.26]]) add(sph(0.2, 10, 7), C(o.spots), a, b, e, g, NC).scale.z = 0.35;
  const L = [[-0.6, -0.2], [-0.6, 0.2], [0.6, -0.2], [0.6, 0.2]].map(([a, b]) => { const l = at(a, 0.95, b, 1, 0, g); add(cyl(0.09, 0.07, 0.9, 8), c, 0, -0.42, 0, l); add(cyl(0.09, 0.1, 0.13, 8), d, 0, -0.88, 0, l); return l; });
  const H = at(0.72, 1.35, 0, 1, 0, g); const nk = add(cyl(0.15, 0.24, 0.8, 10), c, 0.2, 0.3, 0, H); nk.rotation.z = -0.6; const hd = at(0.45, 0.68, 0, 1, 0, H); add(sph(0.2, 12, 9), c, 0, 0, 0, hd); add(box(0.42, 0.22, 0.22), c, 0.22, -0.08, 0, hd); add(box(0.1, 0.2, 0.23), d, 0.42, -0.09, 0, hd);
  for (const k of [-1, 1]) { add(sph(0.045, 8, 6), M.white, 0.12, 0.08, k * 0.16, hd, NC); add(sph(0.025, 6, 5), M.black, 0.14, 0.08, k * 0.195, hd, NC); add(new THREE.ConeGeometry(0.06, 0.2, 6), o.horn ? M.cream : c, -0.05, 0.25, k * 0.11, hd); }
  if (!o.horn) for (let k = 0; k < 6; k++) add(sph(0.11, 8, 6), d, 0.28 - k * 0.075, 0.82 - k * 0.12, 0, H); const T_ = at(-0.92, 1.35, 0, 1, 0, g); add(cyl(0.05, 0.1, 0.75, 7), d, -0.1, -0.32, 0, T_).rotation.z = -0.2;
  if (o.saddle) { add(box(0.6, 0.1, 0.8), C(o.saddle), 0, 1.5, 0, g); }
  return live(g, (q, f) => { H.rotation.z = (o.graze ? -0.9 : 0) + 0.12 * sn(f, 2, i * 0.3); T_.rotation.x = 0.4 * sn(f, 3, i * 0.2); if (o.trot) L.forEach((l, k) => { l.rotation.z = 0.5 * sn(f, o.trot, (k % 3 ? 0.5 : 0)); }); else L[3].rotation.z = Math.max(0, sn(f, 2, i)) * 0.35; }); };
const dog = (x, z, col = '#c98a4a', s = 0.5, ry = 0) => { const g = at(x, 0, z, s, ry), c = C(col); add(cyl(0.25, 0.28, 1.0, 10), c, 0, 0.7, 0, g).rotation.z = Math.PI / 2; for (const [a, b] of [[-0.4, -0.14], [-0.4, 0.14], [0.4, -0.14], [0.4, 0.14]]) add(cyl(0.07, 0.07, 0.6, 6), c, a, 0.3, b, g);
  const h = at(0.62, 1.1, 0, 1, 0, g); add(sph(0.26, 12, 9), c, 0, 0, 0, h); add(box(0.3, 0.18, 0.2), c, 0.26, -0.06, 0, h); add(sph(0.06, 8, 6), M.black, 0.42, 0, 0, h); for (const k of [-1, 1]) { add(box(0.1, 0.3, 0.05), C('#5a3a24'), -0.05, 0.02, k * 0.26, h); add(sph(0.035, 6, 5), M.black, 0.17, 0.09, k * 0.13, h, NC); }
  const t = at(-0.5, 0.85, 0, 1, 0, g); add(cyl(0.03, 0.06, 0.5, 6), c, -0.1, 0.2, 0, t).rotation.z = 0.4; return live(g, (q, f) => { t.rotation.x = 0.8 * sn(f, 16); h.rotation.z = 0.14 * Math.max(0, sn(f, 6)); q.position.y = 0.05 * Math.max(0, sn(f, 6)); }); };
const flagOn = (x, z, h, col, w = 1.5, y0 = 0, band, up) => { add(cyl(0.04, 0.05, h, 8), M.woodDark, x, y0 + h / 2, z, world); add(sph(0.08), M.brass, x, y0 + h + 0.05, z, world); const hh = w * 0.6, m = band ? toon({ map: ctex((() => { const [c, g] = mkCanvas(96, 60); band.forEach((b, i) => { g.fillStyle = b; up ? g.fillRect(i * 96 / band.length, 0, 96 / band.length + 1, 60) : g.fillRect(0, i * 60 / band.length, 96, 60 / band.length + 1); }); return c; })()), side: THREE.DoubleSide }) : two(col);
  cloth(add(new THREE.PlaneGeometry(w, hh, 12, 5), m, x + w / 2 + 0.05, y0 + h - hh / 2 - 0.05, z, world, NC), { pin: 'left', amp: 0.22, freq: 1.1 }); };
const flowerBox = (x, y, z, w = 0.8) => { add(box(w, 0.16, 0.2), M.woodDark, x, y, z, world, NC); for (let k = 0; k < 7; k++) add(sph(0.08, 7, 5), C(['#e8453a', '#f2c14e', '#f3a6c8', '#ffffff'][k % 4]), x - w / 2 + 0.07 + k * w / 7.2, y + 0.13 + (k % 2) * 0.05, z + 0.04, world, NC); };
const flowers = (n, x0, x1, z0, z1, seed = 1) => { const r = P.rng(seed); for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), h = 0.16 + r() * 0.2, g = at(x, 0, z); add(cyl(0.012, 0.016, h, 5), C('#3f7f3a'), 0, h / 2, 0, g, NC); add(sph(0.055, 7, 5), C(['#ffffff', '#ffd23a', '#f3a6c8', '#e8453a', '#b08ae8'][Math.floor(r() * 5)]), 0, h, 0, g, NC); live(g, (q, f) => { q.rotation.z = 0.16 * sn(f, 2, x * 0.1); }); } };
const smoke = (x, y, z, o = {}) => emitter([x, y, z], 'smoke', { n: 60, vel: [0.12, 0.65, 0], size: 0.5, alpha: 0.34, col: '#8c8680', ...o });
const cloudsOf = (n, y, z) => { for (let i = 0; i < n; i++) { const g = at(0, y + (i % 3) * 1.6, z - (i % 2) * 4, 1.2 + (i % 3) * 0.5); for (const [a, b, r] of [[-1.3, 0, 0.8], [-0.4, 0.45, 1.05], [0.7, 0.3, 0.9], [1.5, -0.05, 0.65]]) { const m = add(sph(r, 16, 12), lit('#ffffff', 0.35), a, b, 0, g, NC); m.scale.z = 0.4; } live(g, (q, f) => { q.position.x = (i / n * 2 - 1) * 24 + 0.8 * sn(f, 1, i * 0.3); }); } };
/** a cart crossing the street once per loop, pulled by a horse */
const cartRun = (z, col, load, dir = 1, off = 0) => { const g = at(0, 0, z, 0.78, dir > 0 ? 0 : Math.PI); add(box(2.2, 0.16, 1.2), M.wood, -1.6, 0.85, 0, g); for (const k of [-1, 1]) add(box(2.2, 0.5, 0.08), C(col), -1.6, 1.15, k * 0.58, g); add(box(0.08, 0.5, 1.2), C(col), -2.66, 1.15, 0, g);
  const wh = []; for (const a of [-2.3, -0.9]) for (const k of [-1, 1]) { const w = at(a, 0.55, k * 0.72, 1, 0, g); add(new THREE.TorusGeometry(0.5, 0.06, 8, 22), M.woodDark, 0, 0, 0, w); for (let s = 0; s < 4; s++) add(box(0.05, 0.95, 0.04), M.woodDark, 0, 0, 0, w).rotation.z = s * Math.PI / 4; wh.push(w); }
  for (const k of [-1, 1]) add(cyl(0.035, 0.035, 2.2, 6), M.wood, 0.5, 0.95, k * 0.4, g).rotation.z = Math.PI / 2; const h = beast(1.5, 0, { trot: 10, saddle: col }); g.add(h); load && load(g);
  return live(g, (q, f) => { const u = ph(f, 1, off); q.position.x = dir * (u * 2 - 1) * 17; q.position.y = 0.03 * Math.abs(sn(f, 10)); wh.forEach((w) => { w.rotation.z = -u * 2 * 34 / 0.5 / TAU * TAU / 2; }); }); };
const snowOn = (z = -2.9, w = 34) => { add(box(w, 0.09, 2.5), C('#f4f8fc'), 0, 0.17, z, world, NC); add(box(w, 0.05, 12), C('#e6eef8'), 0, 0.01, 4.8, world, NC); const r = P.rng(5); for (let k = 0; k < 16; k++) { const m = add(sph(0.5 + r() * 0.6, 12, 8), C('#ffffff'), -14 + k * 1.9, 0.08, -4.1 + r() * 0.3, world, NC); m.scale.y = 0.4; } };
const snowman = (x, z, s = 1) => { const g = at(x, 0, z, s); for (const [y, r] of [[0.42, 0.5], [1.12, 0.37], [1.68, 0.26]]) add(sph(r, 18, 14), C('#ffffff'), 0, y, 0, g); add(new THREE.ConeGeometry(0.05, 0.3, 8), C('#f2882a'), 0, 1.68, 0.36, g).rotation.x = Math.PI / 2; for (const k of [-1, 1]) { add(sph(0.035, 6, 5), M.black, k * 0.1, 1.76, 0.23, g, NC); const a = add(cyl(0.02, 0.03, 0.7, 5), M.woodDark, k * 0.6, 1.3, 0, g); a.rotation.z = k * -1.0; } add(cyl(0.2, 0.2, 0.3, 14), M.black, 0, 2.02, 0, g); add(cyl(0.33, 0.33, 0.04, 16), M.black, 0, 1.88, 0, g); add(new THREE.TorusGeometry(0.27, 0.07, 8, 18), C('#c8242c'), 0, 1.42, 0, g).rotation.x = Math.PI / 2; };
const flyPaper = (n, tex, x0, x1, y0, z0, w = 0.5, h = 0.26) => { for (let i = 0; i < n; i++) { const m = add(new THREE.PlaneGeometry(w, h), tex, 0, 0, 0, world, NC); live(m, (q, f) => { const u = ph(f, 1, i / n); q.position.set(mix(x0, x1, ((i * 0.37) % 1)) + 0.7 * sn(f, 2, i * 0.21), y0 * (1 - u), z0 + ((i * 0.53) % 1) * 3); q.rotation.set(u * 9 + i, i, u * 6); q.visible = u < 0.97; }); } };
const mix = (a, b, t) => a + (b - a) * t, starSky = (n = 260, r = 90) => { const rr = P.rng(8), g = at(0, 0, 0); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (rr() - 0.5) * 2.4, e = 0.06 + rr() * 0.9, m = add(sph(0.12 + rr() * 0.16, 6, 5), new THREE.MeshBasicMaterial({ color: '#fff6da', fog: false, toneMapped: false }), Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r, g, NC); m.userData.ndSkip = true; if (i % 3 === 0) live(m, (q, f) => { q.scale.setScalar(0.6 + 0.6 * Math.abs(sn(f, 3, i * 0.13))); }); } };
const moonAt = (x, y, z, r, col = '#fff3cf') => { const m = add(sph(r, 32, 24), new THREE.MeshBasicMaterial({ color: col, fog: false, toneMapped: false }), x, y, z, world, NC); m.userData.ndSkip = true; halo(world, x, y, z, r * 1.5, col, 0.5); };
const bill = toon({ map: ctex((() => { const [c, g] = mkCanvas(256, 128); g.fillStyle = '#dff0d6'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#2f6a3f'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 112); g.fillStyle = '#8fc09a'; g.beginPath(); g.arc(128, 64, 34, 0, 7); g.fill(); g.fillStyle = '#2f6a3f'; g.font = 'bold 42px Georgia'; g.textAlign = 'center'; g.fillText('500', 58, 80); g.fillText('500', 198, 80); return c; })()), side: THREE.DoubleSide });
const envl = toon({ map: ctex((() => { const [c, g] = mkCanvas(128, 80); g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 128, 80); g.strokeStyle = '#8a7a5a'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 76); g.beginPath(); g.moveTo(2, 2); g.lineTo(64, 46); g.lineTo(126, 2); g.stroke(); g.fillStyle = '#c8242c'; g.beginPath(); g.arc(64, 46, 9, 0, 7); g.fill(); return c; })()), side: THREE.DoubleSide });

/* ---- the 24 sets ---- */
const SETS = {
  christmas_ban() { setStreet(0, 0, { seed: 21, names: ['CHANDLER', 'TAVERN', 'BAKER', 'COOPER'] }); snowOn(); xmasLights(world, [-10, 3.7, -4.05], [10, 3.7, -4.05], 26); for (const x of [-7, -2.6, 2, 6.6]) wreath(world, x, 2.5, -4.1); xmasTree(world, -5.4, -2.6, 3.0, 0.15); giftPile(world, -4.4, -2.2, 6, 0.2); cartRun(2.3, '#6a3f24', (g) => { for (let k = 0; k < 3; k++) xmasTree(g, -2.3 + k * 0.7, 0, 1.5, 0.95); }); smoke(-6, 7.5, -4.6); smoke(3, 8, -4.6); snowman(6.8, -2.3, 0.9); dog(5.2, 0.6, '#8a6a4a', 0.55, 2.6); birds(5, 6.4, -6, { col: '#3a3440' }); },
  crown_jewels() { setCastle(0, 0, { banner: ['#8a1f2a', '#e6c25a'] }); for (const x of [-14, 14]) flagOn(x, -10, 3, '#c8242c', 2.2, 13.6); flagOn(-2.6, -9.6, 2.6, '#f2c14e', 1.9, 9.4); flagOn(2.6, -9.6, 2.6, '#f2c14e', 1.9, 9.4); birds(9, 9.5, -8, { col: '#2a2630', s: 1.5, w: 20 }); cloudsOf(5, 13, -38);
    for (const [x, z] of [[-3.4, 0.2], [3.0, 0.6], [4.0, 1.4], [-5.2, 1.2]]) perched(x, 0.12, z, '#26222c', 1.5, x); const b = at(0, -0.25, -5.0, 0.9); { const s = new THREE.Shape(); s.moveTo(-1.6, 0.5); s.lineTo(1.6, 0.5); s.quadraticCurveTo(1.2, -0.2, 0.7, -0.2); s.lineTo(-0.9, -0.2); s.quadraticCurveTo(-1.5, -0.1, -1.6, 0.5); add(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false }), M.wood, 0, 0, -0.45, b); mkBarrel(b, 0.6, 0, 0.7, 0.3); } live(b, (q, f) => { q.position.x = -7.4 + 1.4 * sn(f, 1); q.rotation.z = 0.05 * sn(f, 3); }); flowers(50, -11, 11, -1.6, 4, 3); beast(7.4, 0.4, { col: '#e8e0d0', dark: '#8a7a68', ry: 2.7, saddle: '#8a1f2a', graze: 1 }); },
  chess_turk() { setThrone(0, 0, { banner: ['#26408a', '#e6c25a'], carpet: '#a01f34' }); const t = at(0, 0, -1.4, 1.25); add(box(1.9, 0.95, 0.95), M.wood, 0, 0.5, 0, t); for (const k of [-1, 1]) { add(box(0.8, 0.7, 0.04), M.woodDark, k * 0.45, 0.48, 0.49, t); add(sph(0.05), M.brass, k * 0.14, 0.5, 0.54, t); } for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) add(box(0.15, 0.03, 0.12), (a + b) % 2 ? C('#3a2418') : M.cream, -0.37 + a * 0.15, 1.0, -0.2 + b * 0.12, t, NC);
    for (let a = 0; a < 10; a++) add(cyl(0.02, 0.045, 0.17, 8), a % 2 ? M.cream : M.black, -0.32 + (a % 5) * 0.16, 1.1, a < 5 ? -0.14 : 0.34, t, NC); const gr = (x, y, r, k) => { const g = at(x, y, 0.56, 1, 0, t); add(cyl(r, r, 0.05, 18), M.brass, 0, 0, 0, g, NC).rotation.x = Math.PI / 2; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; add(box(0.05, 0.05, 0.05), M.brass, Math.cos(a) * r, Math.sin(a) * r, 0, g, NC); } live(g, (q, f) => { q.rotation.z = k * f / LOOP * TAU / 5; }); }; gr(-0.45, 0.55, 0.24, 1); gr(-0.72, 0.32, 0.14, -2); gr(0.5, 0.45, 0.2, -1);
    for (const x of [-4.6, 4.6]) for (const z of [-5, -1, 3]) { add(cyl(0.05, 0.16, 1.7, 10), M.brass, x, 0.85, z, world); flame(world, x, 1.7, z, 0.6); halo(world, x, 2.0, z, 0.7, '#ffd890', 0.4); fireLight([x, 2.1, z], '#ffb060', 0.6, 6); } },
  berners_street() { setStreet(0, 0, { seed: 9, names: ['TEA', 'MAPS', 'HATTER', 'BOOKS', 'BAKER'] }); add(box(2.6, 4.2, 0.3), C('#5f9ac8'), 0, 2.1, -4.05, world); add(box(1.25, 2.5, 0.16), C('#d8343a'), 0, 1.4, -3.84, world); add(sph(0.06), M.brass, 0.42, 1.4, -3.72, world); sign([['54', 1]], 0.6, 0.34, world, 0, 2.95, -3.84, 0, { bg: '#14233f', fg: '#ffe440', border: '#ffe440' }); for (const k of [-1, 1]) add(box(0.24, 3.4, 0.24), M.cream, k * 0.92, 1.75, -3.76, world); add(box(2.4, 0.3, 0.5), M.cream, 0, 3.5, -3.7, world);
    cartRun(2.3, '#3f6f4a', (g) => { for (let k = 0; k < 7; k++) add(sph(0.32, 9, 7), M.black, -2.3 + (k % 4) * 0.46, 1.35 + Math.floor(k / 4) * 0.32, (k % 2 - 0.5) * 0.5, g); }); const p = at(-7.2, 0, -0.4, 1, 0.35); add(box(1.9, 1.35, 0.7), M.woodDark, 0, 0.75, 0, p); add(box(1.7, 0.1, 0.4), M.cream, 0, 0.82, 0.5, p); for (let k = 0; k < 10; k++) add(box(0.06, 0.06, 0.22), M.black, -0.75 + k * 0.165, 0.89, 0.42, p); for (const x of [4.0, 4.6, 4.3]) mkBarrel(world, x, x === 4.3 ? -0.1 : -0.8, 0.9); mkCrate(world, 5.6, -0.4, 0.7);
    flyPaper(14, envl, -7, 7, 7.5, -3.2, 0.42, 0.26); for (const x of [-7.4, -4.2, 4.4, 7.6]) flowerBox(x, 3.75, -3.95); smoke(-5, 8, -4.6); smoke(5, 8.5, -4.6); birds(5, 6.8, -3, { col: '#d8dce4' }); dog(2.6, 1.7, '#c98a4a', 0.55, 2.4); buntingRope(world, [-8, 5.6, -4], [0, 5.2, -3.8], 14); buntingRope(world, [0, 5.2, -3.8], [8, 5.6, -4], 14); },
  poyais() { add(tbox(90, 0.2, 14, 3), toon({ color: '#f2d79a' }, { wear: 0.6 }), 0, -0.1, 0, world, NC); waterPlane(160, 80, 0, -0.12, -46, world); for (const [x, h, r] of [[-26, 13, 14], [-10, 9, 12], [22, 15, 16]]) { const m = add(new THREE.ConeGeometry(r, h, 9), C('#4f9a55'), x, h / 2 - 1.2, -62, world, NC); m.rotation.y = x; }
    const s = mkShip(world, 8.5, -15, 1.5, 0.2, '#6a3f24', '#fff4dc', 2); live(s, (q, f) => { q.position.y = 0.35 + 0.18 * sn(f, 2); q.rotation.z = 0.05 * sn(f, 2, 0.2); }); const b = at(-5.5, 0, -8.5, 0.8); { const q = new THREE.Shape(); q.moveTo(-1.6, 0.55); q.lineTo(1.6, 0.55); q.quadraticCurveTo(1.2, -0.2, 0.7, -0.2); q.lineTo(-0.9, -0.2); q.quadraticCurveTo(-1.5, -0.1, -1.6, 0.55); add(new THREE.ExtrudeGeometry(q, { depth: 1, bevelEnabled: false }), C('#c8402e'), 0, 0, -0.5, b); } live(b, (q, f) => { q.position.y = 0.05 + 0.1 * sn(f, 3); q.rotation.z = 0.08 * sn(f, 3, 0.3); });
    for (const [x, z, k] of [[-8.6, -2.6, 1.5], [-6.6, -4.2, 1.25], [8.2, -3.6, 1.45], [10.4, -1.6, 1.7], [5.9, -4.6, 1.1], [-11, -0.6, 1.8]]) sway(mkPalmTree(world, x, z, k, x * 0.1) || at(x, 0, z), 0.03); mkHut(world, 6.6, -1.9, 1.05, -0.3); sign([['POYAIS', 1], ['CAPITAL CITY', 0.55]], 2.4, 1.0, world, -3.6, 1.75, -2.6, 0.12, { bg: '#f3ead6', fg: '#b5243a', border: '#5a3a24' }); add(cyl(0.07, 0.08, 1.4, 7), M.woodDark, -3.6, 0.65, -2.62, world);
    campfire(world, 3.4, 0.4); for (const [x, z, a] of [[-6.2, 0.4, 0.6], [-5.4, 0.7, 0.5], [-5.8, 1.3, 0.7]]) mkCrate(world, x, z, a, 0, x); mkBarrel(world, -6.9, 1.2, 0.9); perched(-5.7, 0.7, 0.5, '#e8453a', 1.5); perched(6.5, 3.05, -1.7, '#3fae5a', 1.5); perched(-3.2, 2.35, -2.6, '#3a7fe0', 1.4); birds(6, 7, -14, { w: 20, s: 1.4 }); cloudsOf(6, 11, -52);
    for (let i = 0; i < 4; i++) { const c = at(-2 + i * 1.8, 0.1, 1.9 - (i % 2) * 0.8, 0.5); add(sph(0.22, 12, 8), C('#e8502e'), 0, 0.08, 0, c).scale.y = 0.55; for (const k of [-1, 1]) { add(sph(0.09, 8, 6), C('#e8502e'), k * 0.32, 0.14, 0.14, c); add(sph(0.035, 6, 5), M.black, k * 0.08, 0.27, 0.08, c, NC); } live(c, (q, f) => { q.position.x = -2 + i * 1.8 + 0.7 * sn(f, 2, i * 0.3); q.rotation.y = 0.3 * sn(f, 12, i); }); } },
  moon_hoax() { add(tbox(90, 0.2, 60, 3), toon({ color: '#7f9ad0' }, { wear: 0.8 }), 0, -0.1, -20, world, NC); starSky(300); const e = add(sph(8, 40, 30), new THREE.MeshBasicMaterial({ color: '#4a9ae0', fog: false }), 15, 21, -62, world, NC); for (const [a, b, r] of [[-2, 2, 3.2], [3, -1, 2.8], [-4, -3, 2.2], [2, 5, 2]]) { const m = add(sph(r, 16, 12), new THREE.MeshBasicMaterial({ color: '#6fc06a', fog: false }), 15 + a, 21 + b, -62 + Math.sqrt(Math.max(0, 64 - a * a - b * b)) - r * 0.82, world, NC); } halo(world, 15, 21, -62, 11, '#8fd0ff', 0.5);
    waterPlane(16, 5, -1, 0.02, -7.5, world); const cr = P.rng(4); for (let i = 0; i < 26; i++) { const x = -13 + cr() * 26, z = -13 + cr() * 9, h = 0.8 + cr() * 2.6, m = add(new THREE.ConeGeometry(0.22 + h * 0.09, h, 5), lit(['#b07af0', '#5ad0e8', '#f07ac0'][i % 3], 0.55), x, h / 2, z, world); m.rotation.set((cr() - 0.5) * 0.4, cr() * 3, (cr() - 0.5) * 0.5); if (i % 4 === 0) halo(world, x, h * 0.7, z, 0.9, '#d8a8ff', 0.35); }
    for (const [x, z, s] of [[-9, -5, 1.9], [-6, -9.4, 2.2], [6.4, -8.4, 2.3], [9.6, -4.4, 2], [2.4, -12, 2.4], [-2.6, -12.6, 2.2]]) mkTree(world, x, z, s, ['#c05ac8', '#4ab8a8', '#7a6ae0'][Math.abs(Math.round(x)) % 3]); for (const [x, z, r] of [[-3.6, 0.8, 0.9], [4.4, 0.2, 1.2], [7.4, 2, 0.8]]) { add(new THREE.TorusGeometry(r, 0.16, 8, 26), C('#a8b8e0'), x, 0.02, z, world, NC).rotation.x = Math.PI / 2; add(new THREE.CircleGeometry(r, 26), C('#5a70a8'), x, 0.03, z, world, NC).rotation.x = -Math.PI / 2; }
    emitter([-1, 0.1, -9.5], 'fountain', { vel: [0, 4.6, 0], n: 260, life: 1.7, size: 0.08, spread: [0.7, 0.4, 0.4], grav: -5.4 }); emitter([0, 0.2, -3], 'embers', { n: 90, spread: [6, 0.4, 3], col: '#a8f0ff', life: 5, size: 0.06, vel: [0, 0.45, 0] }); beast(-4.6, -2.2, { col: '#6f8ae8', dark: '#f2c14e', s: 0.8, graze: 1 }); beast(5.4, -3, { col: '#8fd0c8', dark: '#e87ab0', s: 0.75, ry: Math.PI }); },
  christmas_carol() { setStreet(0, 0, { seed: 31, night: true, names: ['BOOKSELLER', 'POULTERER', 'CHAPMAN & HALL', 'TAILOR'] }); snowOn(); xmasLights(world, [-10, 3.7, -4.05], [10, 3.7, -4.05], 28); for (const x of [-6, -2, 3.2, 7]) wreath(world, x, 2.45, -4.1); xmasTree(world, 5.6, -2.7, 3.1, 0.15); giftPile(world, 4.6, -2.3, 6, 0.2); snowman(-7.2, -2.2, 0.95); smoke(-6, 8, -4.6, { col: '#6a6f90' }); smoke(4, 8.4, -4.6, { col: '#6a6f90' }); cartRun(2.3, '#3a2a4a', (g) => { add(box(1.6, 1.2, 1.1), C('#7a2f3a'), -1.6, 1.7, 0, g); add(box(0.5, 0.5, 1.14), lit('#ffd27a', 1.1), -1.6, 1.85, 0, g, NC); }, -1); moonAt(-7, 12.5, -30, 1.7); },
  christmas_card() { setParlour(0, 0, { paper: ['#2f6f5a', '#4f9a7a'], sofa: '#c8343a', hour: 7 }); xmasTree(world, 3.2, -2.5, 3.1); giftPile(world, 2.4, -1.6, 9); giftPile(world, 3.7, -1.3, 6); wreath(world, -0.1, 3.0, -3.35, 0.42); xmasLights(world, [-4.3, 3.35, -3.3], [4.3, 3.35, -3.3], 24); buntingRope(world, [-4.3, 2.8, -3.2], [-1.5, 2.9, -3.2], 8, ['#c8242c', '#fbf3dc', '#2f6f3a']); flyPaper(12, envl, -3.6, 3.6, 3.6, -2.4, 0.4, 0.26); dog(-1.7, -1.0, '#e8dcc8', 0.5, 0.4); },
  cardiff_giant() { setCamp(0, 0, { flag: '#c8242c', farm: true }); add(box(90, 0.02, 40), toon({ color: '#9fbf5a' }, { wear: 1 }), 0, 0.0, 2, world, NC); add(box(6.6, 0.7, 2.6), M.plank, 0.4, 0.35, -2.6, world); add(box(6.7, 0.12, 2.7), C('#c8242c'), 0.4, 0.7, -2.6, world); const g = at(0.2, 0.76, -2.5, 1.6), m = toon({ color: '#d8cfbc' }, { wear: 1.2 }); add(box(1.3, 0.42, 0.8), m, 0, 0.21, 0, g); add(sph(0.32, 16, 12), m, -1.0, 0.28, 0, g); for (const k of [-1, 1]) { add(box(1.25, 0.3, 0.3), m, 1.2, 0.17, k * 0.21, g); add(box(0.2, 0.42, 0.26), m, 1.9, 0.28, k * 0.21, g); add(box(0.95, 0.22, 0.22), m, 0, 0.15, k * 0.54, g); }
    for (let k = 0; k < 9; k++) { const q = add(sph(0.55 + (k % 3) * 0.2, 12, 8), C('#7a5a3c'), -2.9 + k * 0.8, 0, -4.1 - (k % 2) * 0.3, world, NC); q.scale.y = 0.55; } mkRopePosts(world, [[-3.2, -0.9], [-1.1, -0.8], [1.1, -0.8], [3.4, -0.9]]); sign([['STONE GIANT', 1], ['50 CENTS', 0.7]], 2.4, 0.95, world, -4.7, 1.9, -1.7, 0.25, { bg: '#b5243a', fg: '#ffe440', border: '#ffe440' }); add(cyl(0.06, 0.07, 1.5, 7), M.woodDark, -4.7, 0.72, -1.75, world); beast(7.6, -1.0, { col: '#f4efe4', spots: '#3a2a22', horn: 1, ry: 2.6, graze: 1 }); beast(-8.6, 0.4, { ry: 0.3 }); birds(7, 6.5, -9, { col: '#3a3440', w: 18 }); cloudsOf(5, 11, -42); flowers(46, -10, 10, 0.6, 4.4, 7); buntingRope(world, [-6, 3.6, -5], [2.6, 4.2, -6], 16); smoke(5.8, 2.9, -4.8, { alpha: 0.24 }); },
  diamond_hoax() { setMountain(0, 0, { flag: '#3a6fd1' }); const r = P.rng(14); for (let i = 0; i < 46; i++) { const m = add(new THREE.OctahedronGeometry(0.09 + r() * 0.12), lit(['#dff6ff', '#8fe0ff', '#ff6a8a', '#ffffff'][i % 4], 0.7), -8 + r() * 16, 0.08, -4 + r() * 6, world); m.rotation.set(r() * 3, r() * 3, 0); if (i % 2) live(m, (q, f) => { const s = 0.8 + 0.9 * Math.max(0, sn(f, 4, i * 0.17)) ** 6; q.scale.setScalar(s); }); if (i % 6 === 0) { const h = halo(world, m.position.x, 0.18, m.position.z, 0.45, '#dff6ff', 0.6); live(h, (q, f) => { q.scale.setScalar(0.2 + Math.max(0, sn(f, 4, i * 0.17)) ** 4); }); } }
    campfire(world, -5.2, 0.6); beast(6.6, -0.6, { col: '#8f8478', dark: '#4a4038', ry: 2.8, s: 0.9, saddle: '#c8402e' }); add(box(0.6, 0.5, 1.1), C('#8a5a32'), 6.6, 1.4, -0.6, world); for (const [x, z, s] of [[-9, -5, 2.4], [-7.2, -7.6, 2.9], [9.4, -5.6, 2.7], [11, -8, 3.2], [7.4, -9, 2.6]]) { for (let k = 0; k < 3; k++) { add(new THREE.ConeGeometry(s * (0.5 - k * 0.12), s * 0.6, 9), C('#2f6a4a'), x, s * (0.45 + k * 0.36), z, world); add(new THREE.ConeGeometry(s * (0.3 - k * 0.07), s * 0.26, 9), C('#ffffff'), x, s * (0.63 + k * 0.36), z, world, NC); } add(cyl(0.12, 0.16, 0.8, 7), M.wood, x, 0.3, z, world); } birds(4, 8, -12, { col: '#4a3a30', s: 2, w: 18 }); cloudsOf(5, 14, -46); mkCrate(world, 3.7, 0.2, 0.7); mkBarrel(world, 4.6, 0.4, 0.8); },
  clever_hans() { setMarket(0, 0, { seed: 7 }); const p = at(0, 0, 1.0, 1); add(box(7.4, 0.3, 2.4), M.plank, 0, 0.15, -1.6, p); add(box(7.5, 0.12, 0.12), C('#c8242c'), 0, 0.3, -0.36, p); const h = beast(0.4, -0.7, { col: '#a8683a', saddle: '#c8242c', s: 1.1, y: 0.3 }); const b = at(-2.5, 0.3, -1.1, 1, 0.25); add(box(1.9, 1.25, 0.08), M.woodDark, 0, 1.55, 0, b); add(box(1.75, 1.1, 0.1), C('#23503f'), 0, 1.55, 0.02, b); sign([['3 + 2 = ?', 1]], 1.6, 0.7, b, 0, 1.6, 0.06, 0, { bg: '#23503f', fg: '#ffffff', border: '#23503f' }); for (const k of [-1, 1]) add(box(0.07, 2.2, 0.07), M.wood, k * 0.8, 1.05, -0.06, b);
    sign([['CLEVER HANS', 1]], 3.4, 0.62, world, 0.4, 4.0, -1.9, 0, { bg: '#b5243a', fg: '#ffe440', border: '#ffe440' }); for (const k of [-1, 1]) add(cyl(0.05, 0.06, 4.2, 8), M.woodDark, 0.4 + k * 1.85, 2.1, -1.95, world); mkRopePosts(world, [[-4.2, 1.2], [-1.6, 1.4], [1.6, 1.4], [4.2, 1.2]]); birds(8, 5.2, -5, { col: '#dfe3ea', w: 15 }); for (const x of [-4.4, 4.6, 5.4]) perched(x, 0.1, 0.4, '#b8bcc8', 1, x); flagOn(-6.6, -3, 5, '', 1.6, 0, ['#26221f', '#f4f4f0', '#c8242c']); flagOn(6.6, -3, 5, '', 1.6, 0, ['#26221f', '#f4f4f0', '#c8242c']); smoke(-7, 7.6, -10); smoke(6, 7.6, -10); cloudsOf(4, 12, -40); },
  fake_heiress() { setBank(0, 0, { name: 'OHIO BANK', vault: 1 }); flyPaper(26, bill, -5, 5, 4.8, -3.0); for (let i = 0; i < 24; i++) add(box(0.5, 0.2, 0.28), toon({ color: '#ffd23a' }, { gloss: 0.9, metal: 1 }), 2.2 + (i % 4) * 0.54, 0.12 + Math.floor(i / 8) * 0.21, -2.9 + (Math.floor(i / 4) % 2) * 0.34, world); emitter([3.0, 0.9, -2.6], 'embers', { n: 40, col: '#fff0a0', vel: [0, 0.3, 0], spread: [0.9, 0.3, 0.4], life: 2.4, size: 0.05 }); mkPlant(world, -5.3, 1.6, 1.5); mkPlant(world, 5.2, 1.4, 1.5); mkHangLamp(world, -2.4, 5, -0.6, 1.3); mkHangLamp(world, 2.4, 5, -0.6, 1.3); dog(-3.6, 1.6, '#f4efe4', 0.36, 0.5); },
  koepenick() { setMarket(0, 0, { seed: 12 }); add(box(7, 7.4, 0.8), C('#c85a3a'), 0, 3.7, -8.6, world); add(box(7.4, 0.3, 1.1), M.cream, 0, 7.4, -8.5, world); for (const x of [-2.4, 0, 2.4]) for (const y of [2.6, 5.2]) if (x || y > 3) facadeWin(world, x, y, -8.18, 1.0, 1.6, { frame: M.cream }); add(box(1.7, 2.7, 0.2), M.woodDark, 0, 1.35, -8.15, world); add(box(2.2, 4.6, 2.2), C('#b84a2e'), 0, 9.4, -9.0, world); add(new THREE.ConeGeometry(2.0, 2.8, 4), C('#3f7a68'), 0, 13.1, -9.0, world).rotation.y = Math.PI / 4; wallClock(world, 0, 10.2, -7.86, 0.75); sign([['RATHAUS', 1]], 2.6, 0.5, world, 0, 3.4, -8.1, 0, { bg: '#26304d', fg: '#f2c14e', border: '#f2c14e' });
    flagOn(-3.4, -8.0, 9.4, '', 2.0, 0, ['#26221f', '#f4f4f0', '#c8242c']); flagOn(3.4, -8.0, 9.4, '', 2.0, 0, ['#26221f', '#f4f4f0', '#c8242c']); birds(9, 6.4, -6, { col: '#d8dce4', w: 16 }); cloudsOf(5, 14, -44); smoke(-9, 7.6, -10); dog(5.4, 0.8, '#6a4a34', 0.5, 2.9); },
  dreadnought_hoax() { setBattleship(0, 0, { name: 'H.M.S. DREADNOUGHT' }); birds(9, 7.5, 1, { w: 17, s: 1.3 }); smoke(3.9, 6.6, -0.9, { n: 90, vel: [-0.8, 1.1, 0], size: 1.0, col: '#5a5a62', alpha: 0.5 }); smoke(6.0, 6.4, -0.9, { n: 90, vel: [-0.8, 1.1, 0], size: 0.9, col: '#5a5a62', alpha: 0.5 }); buntingRope(world, [-9.5, 1.6, -0.6], [1.5, 9.6, -0.9], 26); buntingRope(world, [1.5, 9.6, -0.9], [13, 2.2, -0.8], 26); cloudsOf(6, 12, -60); const s = mkShip(world, -20, -34, 2.2, 0.3, '#3a4a5a', '#f3ead6', 2); live(s, (q, f) => { q.position.y = -1 + 0.3 * sn(f, 2); q.rotation.z = 0.04 * sn(f, 2); }); },
  fake_warship() { setBattleship(0, 0, { name: 'H.M.S. TIGER', fake: 1 }); birds(7, 7, 1, { w: 17, s: 1.3 }); for (const [x, y] of [[-3.4, 2.6], [4.4, 3.1]]) { for (const k of [-0.9, 0.9]) add(cyl(0.05, 0.05, y, 6), M.wood, x + k, y / 2, 2.0, world); add(box(2.2, 0.08, 0.6), M.plank, x, y - 0.4, 2.0, world); } for (let k = 0; k < 7; k++) add(box(2.6, 0.07, 0.22), M.plank, -9.8 + (k % 2) * 0.1, 0.06 + k * 0.08, 2.2, world); mkBarrel(world, 1.2, 2.4, 0.8); mkCrate(world, 7.4, 2.4, 0.7);
    const u = at(-15, -2.2, 14.5, 1.5, 0.3); add(cyl(0.12, 0.12, 2.2, 10), C('#4a5a52'), 0, 1.1, 0, u); add(cyl(0.14, 0.14, 0.5, 10), C('#4a5a52'), 0.18, 2.2, 0, u).rotation.z = Math.PI / 2; add(sph(0.12), lit('#ffe440', 0.9), 0.44, 2.2, 0, u); live(u, (q, f) => { q.position.set(-9.5 + 1.2 * sn(f, 1), -2.7 + 0.4 * sn(f, 1, 0.25), 8.6); q.rotation.y = -0.6 + 0.6 * sn(f, 1, 0.1); }); cloudsOf(6, 12, -60); },
  cottingley_fairies() { add(tbox(90, 0.2, 60, 3), toon({ map: P.tex(P.grass(103), 40, 26), color: '#a8d878' }, { wear: 0.5 }), 0, -0.1, -18, world, NC); cloudsOf(6, 11, -46); waterPlane(60, 2.6, 0, 0.03, -3.4, world); const r = P.rng(31); for (let i = 0; i < 40; i++) mkRock(world, -14 + i * 0.72, i % 2 ? -1.95 + r() * 0.2 : -4.9 - r() * 0.3, 0.35 + r() * 0.4, ['#a8a49a', '#8f8a84'][i % 2]); for (let i = 0; i < 9; i++) mkTree(world, -14 + i * 3.5 + r() * 1.2, -8 - r() * 4, 1.7 + r() * 0.7, ['#4fa050', '#6ab84a', '#3f8f5a'][i % 3]); for (let i = 0; i < 14; i++) mkBush(world, -13 + i * 2, -6 - r() * 1.2, 1 + r() * 0.6, ['#5ab050', '#78c050'][i % 2]);
    for (const [x, y, s] of [[4.7, 0, 2.2], [6.6, 0, 2.4], [5.5, 0.6, 2.2], [6.0, 0.9, 1.8]]) mkRock(world, x, -6 - y * 0.4, s, '#9a948a'); for (let k = 0; k < 7; k++) { const wf = add(box(0.13, 1.5, 0.05), C(k % 2 ? '#e8f8ff' : '#9fd8f0'), 5.2 + k * 0.14, 0.75, -4.75, world, NC); live(wf, (q, f) => { q.scale.y = 1 + 0.1 * sn(f, 9, k * 0.31); q.position.z = -4.75 + 0.05 * sn(f, 11, k * 0.17); }); } emitter([5.6, 0.1, -4.5], 'fountain', { vel: [0, 1.0, 0.3], n: 160, spread: [1.0, 0.4, 0.4], size: 0.05 }); flowers(120, -11, 11, -1.4, 3.4, 9); ['#ffb03a', '#ff7ab0', '#7ab8ff', '#fff07a', '#c890ff'].forEach((c, i) => butterfly(-6 + i * 3, 1.4 + (i % 2) * 0.9, -0.4 - (i % 3) * 0.7, c, i));
    [['#f7a8cc', -4.6, 2.5, -2.2], ['#a8dcff', -2.6, 3.0, -2.8], ['#ffe07a', 2.6, 2.9, -2.6], ['#c8a8ff', 4.4, 2.3, -1.9], ['#a8f0b8', 0, 3.3, -3.2]].forEach(([col, x, y, z], i) => { const g = at(x, y, z, 1.1), w = [-1, 1].map((k) => { const q = new THREE.Group(); g.add(q); const a = add(new THREE.CircleGeometry(0.24, 18), new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.8, side: THREE.DoubleSide }), k * 0.24, 0.1, -0.04, q, NC); a.scale.y = 1.5; q.k = k; return q; }); add(new THREE.ConeGeometry(0.2, 0.46, 12), C(col), 0, -0.05, 0, g, NC); add(sph(0.15, 14, 11), M.white, 0, 0.3, 0, g, NC); for (const k of [-1, 1]) { add(sph(0.022, 6, 5), M.black, k * 0.055, 0.32, 0.14, g, NC); add(cyl(0.016, 0.016, 0.22, 5), M.black, k * 0.06, -0.38, 0, g, NC); } add(sph(0.16, 12, 9), C(['#6b4226', '#e0b050', '#2b211c', '#c8602a', '#8a5a32'][i]), 0, 0.36, -0.04, g, NC);
      halo(g, 0, 0.1, -0.3, 0.6, col, 0.22); live(g, (q, f) => { q.position.set(x + 0.5 * sn(f, 1, i * 0.21), y + 0.22 * sn(f, 3, i * 0.3), z + 0.3 * sn(f, 2, i * 0.4)); q.rotation.z = 0.2 * sn(f, 2, i * 0.2); w.forEach((s) => { s.rotation.y = s.k * 0.9 * (0.5 + 0.5 * sn(f, 30, i * 0.1)); }); }); }); emitter([0, 1.6, -2], 'embers', { n: 80, col: '#fff6b0', spread: [6, 0.8, 1.4], vel: [0, 0.15, 0], life: 4, size: 0.045 }); for (const [x, o] of [[-3, 0], [-2.2, 0.06], [-1.6, 0.1]]) { const d = at(x, 0.08, -3.4, 0.8); add(sph(0.26, 12, 9), C(o ? '#ffd23a' : '#ffffff'), 0, 0.1, 0, d).scale.set(1.4, 0.8, 0.9); add(sph(0.15, 10, 8), C(o ? '#ffd23a' : '#3f8f5a'), 0.3, 0.38, 0, d); add(box(0.16, 0.05, 0.12), C('#f2882a'), 0.48, 0.36, 0, d); d.scale.setScalar(o ? 0.5 : 0.95); live(d, (q, f) => { q.position.x = x + 1.2 * sn(f, 1, -o); q.position.y = 0.06 + 0.03 * sn(f, 6, o); q.rotation.y = sn(f, 1, 0.25 - o) > 0 ? 0 : Math.PI; }); } },
  banana_art() { const ban = (g, w, h) => { g.fillStyle = '#2f9a86'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8402e'; g.fillRect(0, h * 0.74, w, h); g.fillStyle = '#7a4fb0'; g.strokeStyle = '#26201c'; g.lineWidth = w * 0.018; g.beginPath(); g.moveTo(w * 0.2, h); g.bezierCurveTo(w * 0.1, h * 0.5, w * 0.35, h * 0.2, w * 0.55, h * 0.3); g.bezierCurveTo(w * 0.8, h * 0.4, w * 0.7, h * 0.7, w * 0.8, h); g.fill(); g.stroke(); g.fillStyle = '#fff'; for (const [x, y, r] of [[0.42, 0.42, 0.07], [0.58, 0.44, 0.05]]) { g.beginPath(); g.arc(x * w, y * h, r * w, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#26201c'; g.beginPath(); g.arc(x * w, y * h, r * w * 0.4, 0, 7); g.fill(); g.fillStyle = '#fff'; } g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(w * 0.62, h * 0.28); g.quadraticCurveTo(w * 0.66, h * 0.08, w * 0.9, h * 0.07); g.quadraticCurveTo(w * 0.86, h * 0.26, w * 0.62, h * 0.28); g.fill(); g.stroke(); };
    setGallery(0, 0, { hero: ban, wall: '#8a2f5a' }); for (const [x, z] of [[-3.8, 0.6], [4.0, 0.2]]) { add(box(0.8, 1.1, 0.8), M.white, x, 0.55, z, world); for (let k = 0; k < 5; k++) { const b = add(new THREE.TorusGeometry(0.34, 0.07, 8, 14, 2), C('#ffd23a'), x, 1.35, z, world); b.rotation.set(0.2, k * 1.25, 2.1); } } mkHangLamp(world, -2.6, 5, -1, 1.2); mkHangLamp(world, 2.6, 5, -1, 1.2); lightShaft(world, [0, 5, 0], [0, 0.2, -1.8], 0.3, 1.8, '#fff2d0', 0.16); flyPaper(12, toon({ map: ctex(newsCanvas('ART REVIEW')), side: THREE.DoubleSide }), -5, 5, 4.8, -3, 0.42, 0.55); },
  bank_portugal() { setPress(0, 0, { paper: 'O SÉCULO' }); flyPaper(34, bill, -6, 6, 4.8, -3.2, 0.55, 0.28); for (let i = 0; i < 60; i++) { const m = add(box(0.55, 0.09, 0.28), bill, 3.0 + (i % 5) * 0.62, 0.05 + Math.floor(i / 10) * 0.1, -1.4 + (Math.floor(i / 5) % 2) * 0.34, world, NC); m.rotation.y = (i % 7 - 3) * 0.03; } for (let k = 0; k < 9; k++) { const b = add(new THREE.PlaneGeometry(0.6, 0.3), bill, 0, 0, 0, world, NC); live(b, (q, f) => { const u = ph(f, 3, k / 9); q.position.set(-1.9 + u * 3.6, 1.55 - u * 0.4 + 0.12 * Math.sin(u * 9), -1.4 + u * 0.4); q.rotation.set(-1.2, 0, 0.2 * sn(f, 6, k)); }); } const bt = add(box(3.8, 0.12, 0.7), M.black, 0, 1.0, -1.2, world); emitter([-3.2, 2.9, -2.4], 'steam', { n: 60, size: 0.35 }); fireLight([-3.2, 3.6, -0.6], '#ffd08a', 0.8, 7); },
  fake_student() { setOffice(0, 0, { name: 'GEORGIA TECH' }); buntingRope(world, [-4.8, 3.25, -2.9], [4.8, 3.25, -2.9], 18, ['#f2c14e', '#ffffff', '#26304d']); flyPaper(16, toon({ color: '#fffaf0', side: THREE.DoubleSide }), -4.4, 4.4, 3.4, -2.4, 0.3, 0.4); dog(3.2, 0.9, '#e8dcc8', 0.55, 2.6); mkHangLamp(world, -2, 3.9, -0.8, 0.8); mkHangLamp(world, 2, 3.9, -0.8, 0.8); mkPlant(world, -4.4, -1.6, 1.3); const gl = at(1.8, 1.25, -1.8, 1); const s = add(sph(0.28, 20, 14), C('#4a90d0'), 0, 0.32, 0, gl); for (const [a, b] of [[0.4, 0.3], [2.4, -0.2], [4.2, 0.2]]) add(sph(0.15, 10, 8), C('#5ab050'), Math.cos(a) * 0.17, b * 0.4, Math.sin(a) * 0.17, s, NC); add(cyl(0.1, 0.14, 0.06, 12), M.brass, 0, 0, 0, gl); live(s, (q, f) => { q.rotation.y = f / LOOP * TAU; }); },
  rudolph() { setStreet(0, 0, { seed: 24, night: true, names: ['TOYS', 'CANDY', 'DEPARTMENT STORE', 'SHOES'] }); snowOn(); xmasLights(world, [-10, 3.7, -4.05], [10, 3.7, -4.05], 30); xmasLights(world, [-10, 5.6, -4.05], [10, 5.6, -4.05], 30); xmasTree(world, -5.8, -2.6, 3.6, 0.15); giftPile(world, -4.6, -2.2, 8, 0.2); giftPile(world, 7.2, -2.4, 7, 0.2); snowman(4.9, -2.3, 0.9); for (let i = 0; i < 4; i++) { const r = reindeer(world, 0, 0, 0.75, i === 3), sl = i; live(r, (g, f) => { const u = ph(f, 1); g.position.set((u * 2 - 1) * 19 + i * 1.7, 5.7 + 0.5 * sn(f, 2, -i * 0.05), -3.0); g.rotation.z = 0.12 * sn(f, 2, 0.25 - i * 0.05); }); }
    const s = at(0, 0, 0, 1); { const q = new THREE.Shape(); q.moveTo(-0.9, 0.2); q.lineTo(0.8, 0.2); q.quadraticCurveTo(1.2, 0.6, 1.0, 0.9); q.lineTo(-0.5, 0.7); q.lineTo(-0.9, 1.3); q.lineTo(-1.1, 1.2); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: 0.9, bevelEnabled: false }), C('#c8242c'), 0, 0, -0.45, s); for (const k of [-0.5, 0.5]) add(box(2.3, 0.07, 0.07), XM.gold, 0, 0, k, s); add(sph(0.5, 14, 10), C('#8a5a32'), -0.2, 1.1, 0, s); } live(s, (g, f) => { const u = ph(f, 1); g.position.set((u * 2 - 1) * 19 - 2.0, 5.5 + 0.5 * sn(f, 2, 0.06), -3.0); }); moonAt(8, 13, -30, 1.9); },
  norad_santa() { setControl(0, 0, { title: 'TRACK SANTA', clocks: ['COLORADO', 'LONDON', 'TOKYO', 'NORTH POLE'] }); xmasLights(world, [-6.8, 5.2, -5.6], [6.8, 5.2, -5.6], 30); xmasTree(world, -5.6, -3.6, 3.0); giftPile(world, -4.6, -3.2, 7); xmasTree(world, 5.7, -3.4, 2.6); giftPile(world, 4.9, -2.9, 6); const m = at(0, 3.3, -5.45, 1.1); { add(box(0.8, 0.26, 0.05), new THREE.MeshBasicMaterial({ color: '#ff4a3a', toneMapped: false }), 0, 0, 0, m, NC); for (let k = 0; k < 3; k++) add(sph(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: k === 2 ? '#ff2a1a' : '#ffd8a0', toneMapped: false }), 0.65 + k * 0.28, 0.05, 0.02, m, NC); } live(m, (q, f) => { q.position.set(-2.9 + 5.8 * (0.5 - 0.5 * Math.cos(TAU * ph(f))), 3.4 + 1.0 * sn(f, 2), -5.42); q.scale.x = sn(f, 1) > 0 ? 1.1 : -1.1; }); flyPaper(14, envl, -6, 6, 5.2, -4, 0.42, 0.27); },
  moon_alarm() { setControl(0, 0, { title: 'MISSILE WARNING' }); const m = at(1.6, 3.35, -5.5, 1); const d = add(new THREE.CircleGeometry(0.85, 40), new THREE.MeshBasicMaterial({ color: '#fff3cf', toneMapped: false }), 0, 0, 0, m, NC); for (const [x, y, r] of [[-0.3, 0.25, 0.17], [0.3, -0.2, 0.22], [0.1, 0.45, 0.1], [-0.35, -0.35, 0.12]]) add(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: '#d8c898', toneMapped: false }), x, y, 0.01, m, NC); live(m, (q, f) => { q.position.y = 2.9 + 0.5 * sn(f, 1); }); flyPaper(16, toon({ color: '#fffaf0', side: THREE.DoubleSide }), -6, 6, 5, -4, 0.3, 0.42); for (const x of [-6.3, 6.3]) { const h = halo(world, x, 4.6, -4.6, 1.3, '#ff3a2a', 0.8); live(h, (q, f) => { q.scale.setScalar(0.3 + 1.1 * Math.max(0, sn(f, 7))); }); } },
  roulette_computer() { mkRoom(world, { w: 18, d: 12, h: 5.6, floor: toon({ color: '#8a1f3f' }, { wear: 0.6 }), wall: toon({ color: '#4a2470' }, { wear: 0.4 }), skirt: M.brass, ceiling: C('#2a1640') }); for (let k = 0; k < 40; k++) add(new THREE.CircleGeometry(0.3, 4), C(k % 2 ? '#d8a040' : '#b03a5a'), -8 + (k % 10) * 1.8, 0.012, -5 + Math.floor(k / 10) * 2.6, world, NC).rotation.x = -Math.PI / 2;
    const neon = (t, x, y, z, w, h, c, k) => { const s = sign([[t, 1]], w, h, world, x, y, z, 0, { bg: '#1a0f2c', fg: c, border: c }); halo(world, x, y, z + 0.1, w * 0.45, c, 0.25); for (let i = 0; i < 22; i++) { const u = i / 22 * (2 * w + 2 * h), q = u < w ? [u - w / 2, h / 2] : u < w + h ? [w / 2, h / 2 - (u - w)] : u < 2 * w + h ? [w / 2 - (u - w - h), -h / 2] : [-w / 2, -h / 2 + (u - 2 * w - h)], on = lit('#fff2a0', 1.6), off = C('#7a5a2a'), b = add(sph(0.055, 8, 6), on, x + q[0] * 1.05, y + q[1] * 1.15, z + 0.08, world, NC); live(b, (p, f) => { p.material = (i + Math.floor(ph(f) * 60)) % 3 ? on : off; }); } }; neon('LAS VEGAS', 0, 4.35, -5.8, 5.6, 1.05, '#ff5aa8'); neon('BAR', -6.6, 3.7, -5.8, 1.7, 0.7, '#5ad8ff'); neon('JACKPOT', 6.4, 3.7, -5.8, 2.6, 0.7, '#ffe440');
    for (let i = 0; i < 8; i++) { const g = at((i < 4 ? -8 : 3.4) + (i % 4) * 1.15, 0, -5.1); add(box(1.0, 1.9, 0.8), C(['#d8343a', '#2f7fd0', '#2f9a6a', '#e0903a'][i % 4]), 0, 0.95, 0, g); add(box(0.8, 0.5, 0.06), M.white, 0, 1.35, 0.42, g, NC); const R3 = [-0.25, 0, 0.25].map((x, k) => add(sph(0.1, 10, 8), C('#d8343a'), x, 1.35, 0.46, g, NC)); add(sph(0.12, 12, 9), lit('#ffe440', 1.4), 0, 2.0, 0, g, NC); const a = at(0.58, 1.1, 0.1, 1, 0, g); add(cyl(0.03, 0.03, 0.6, 6), M.steel, 0, 0.3, 0, a); add(sph(0.08), C('#d8343a'), 0, 0.62, 0, a); live(g, (q, f) => { R3.forEach((s, k) => { const u = Math.floor(ph(f, 1, i * 0.13) * 40) + k * i; s.material = [M.yellow, M.lampRed, M.lampGreen][u % 3]; }); a.rotation.x = 1.0 * Math.max(0, sn(f, 2, i * 0.27)); }); }
    const t = at(0.3, 0, -1.2, 1.25); add(box(4.4, 0.85, 1.7), M.wood, 0, 0.42, 0, t); add(box(4.5, 0.1, 1.8), M.woodDark, 0, 0.88, 0, t); add(box(4.2, 0.04, 1.5), C('#1f9a5a'), 0, 0.94, 0, t, NC); for (let a = 0; a < 12; a++) for (let b = 0; b < 3; b++) add(box(0.18, 0.02, 0.28), (a + b) % 2 ? C('#d8343a') : M.black, -0.35 + a * 0.2, 0.97, -0.36 + b * 0.32, t, NC); for (let k = 0; k < 14; k++) add(cyl(0.07, 0.07, 0.05 + (k % 4) * 0.05, 14), C(['#ffe440', '#3a7fe0', '#ff5aa8', '#ffffff'][k % 4]), 0.1 + (k % 7) * 0.27, 1.0, -0.3 + (k % 3) * 0.3, t);
    const w = at(-1.35, 0.98, 0, 1, 0, t); add(cyl(0.72, 0.76, 0.16, 36), M.woodDark, 0, 0.04, 0, w); const sp = at(0, 0.13, 0, 1, 0, w); for (let k = 0; k < 24; k++) { const m = add(new THREE.CircleGeometry(0.64, 4, k / 24 * TAU, TAU / 24), k ? (k % 2 ? C('#d8343a') : M.black) : C('#2f9a5a'), 0, 0, 0, sp, NC); m.rotation.x = -Math.PI / 2; } add(cyl(0.36, 0.42, 0.06, 26), M.brass, 0, 0.03, 0, sp, NC); add(cyl(0.05, 0.08, 0.26, 10), M.brass, 0, 0.14, 0, sp); for (let k = 0; k < 4; k++) { const b = add(box(0.62, 0.03, 0.04), M.brass, 0, 0.2, 0, sp); b.rotation.y = k * Math.PI / 4; } const bl = add(sph(0.05, 10, 8), M.white, 0, 0.2, 0, w); live(sp, (q, f) => { q.rotation.y = -ph(f, 2) * TAU; bl.position.set(Math.cos(ph(f, 5) * TAU) * 0.6, 0.2, Math.sin(ph(f, 5) * TAU) * 0.6); });
    for (const x of [-4.6, 0, 4.6]) { const c = at(x, 4.9, -1.2, 1); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = add(sph(0.09, 8, 6), lit('#fff0b0', 1.5), Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6, c, NC); } add(new THREE.TorusGeometry(0.6, 0.03, 6, 26), M.brass, 0, -0.05, 0, c, NC).rotation.x = Math.PI / 2; add(cyl(0.02, 0.02, 0.8, 5), M.brass, 0, 0.4, 0, c, NC); halo(world, x, 4.8, -1.2, 1.0, '#ffe0a0', 0.5); sway(c, 0.05); lightShaft(world, [x, 4.8, -1.2], [x, 0.2, -1.2], 0.4, 1.9, '#ffe0a0', 0.09); } for (const x of [-8, 8]) mkPalmTree(world, x, -3.4, 0.9, 0.1); flyPaper(16, bill, -7, 7, 5, -4); },
  gemini_jingle() { const sp = spaceSet(0, 0); sp.children.forEach((c) => { c.visible = false; }); const ea = at(0, -68, -20); add(sph(60, 90, 60), C('#2f86d8'), 0, 0, 0, ea, NC); for (let k = 0; k < 26; k++) { const a = k * 2.4, e = 0.95 + (k * 0.37 % 1) * 0.55, r = k % 3 ? 7 : 5, m = add(sph(r, 20, 14), C(k % 3 ? '#5cb85a' : '#f4f8fc'), Math.cos(a) * Math.cos(e) * 60, Math.sin(e) * 60, Math.sin(a) * Math.cos(e) * 60, ea, NC); m.scale.setScalar(1); m.lookAt(0, -68, -20); m.scale.z = 0.12; } live(ea, (q, f) => { q.rotation.y = 0.05 * sn(f, 1); }); starSky(420, 120); const c = capsule(world, -3.6, 1.6, -3, 'g6'), d = capsule(world, 4.4, 3.0, -7, 'g7'); live(c, (q, f) => { q.position.set(-3.6 + 0.4 * sn(f, 1), 1.6 + 0.3 * sn(f, 2), -3); q.rotation.set(0.15 * sn(f, 1), 0.35, 0.1 * sn(f, 1, 0.2)); }); live(d, (q, f) => { q.position.set(4.6 + 0.4 * sn(f, 1, 0.4), 2.7 + 0.3 * sn(f, 2, 0.3), -7); q.rotation.set(0.1, Math.PI + 0.3, 0.12 * sn(f, 1)); }); add(cyl(0.24, 0.24, 0.02, 10), M.black, 0, 0, -400, world);
    const s = at(0, 0, 0, 1); for (let i = 0; i < 4; i++) { const r = reindeer(s, 2 + i * 1.7, 0, 0.75, i === 3); live(r, (g, f) => { g.position.y = 0.18 * sn(f, 4, i * 0.2); g.rotation.z = 0.12 * sn(f, 4, i * 0.2 + 0.2); }); } { const q = new THREE.Shape(); q.moveTo(-0.9, 0.2); q.lineTo(0.8, 0.2); q.quadraticCurveTo(1.2, 0.6, 1.0, 0.9); q.lineTo(-0.5, 0.7); q.lineTo(-0.9, 1.3); q.lineTo(-1.1, 1.2); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: 0.9, bevelEnabled: false }), C('#c8242c'), 0, 0.2, -0.45, s); for (const k of [-0.5, 0.5]) add(box(2.3, 0.07, 0.07), XM.gold, 0, 0.2, k, s); add(sph(0.5, 14, 10), C('#8a5a32'), -0.2, 1.3, 0, s); }
    live(s, (g, f) => { const u = ph(f); g.position.set((u * 2 - 1) * 20 - 3, 4.4 + 2.2 * Math.sin(u * Math.PI), -9); g.rotation.z = 0.35 * Math.cos(u * Math.PI); }); emitter([0, 2, -6], 'embers', { n: 70, col: '#fff2b0', spread: [7, 2.5, 3], vel: [-0.3, 0, 0], life: 4, size: 0.06 }); for (let i = 0; i < 3; i++) { const m = add(cyl(0.03, 0.004, 3.2, 6), new THREE.MeshBasicMaterial({ color: '#fff6da', toneMapped: false, transparent: true, opacity: 0.9 }), 0, 0, 0, world, NC); m.userData.ndSkip = true; m.rotation.z = 1.0; live(m, (q, f) => { const u = ph(f, 1, i / 3) * 4; q.visible = u < 1; q.position.set(9 - i * 7 - u * 9, 11 - u * 5.6, -22); }); } },
};
// ---------- the history of the planet, from the ball of lava to today: one living set per age (the comic strip of docs/index.html). Same rules and helpers as world.js ----------
const cn = (r, h, n = 16) => new THREE.ConeGeometry(r, h, n), W1 = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), noFog = (m) => (m.fog = false, m);
/** the ground of a landscape and the hills behind it */
const landOf = (col, hills, o = {}) => { add(tbox(160, 0.2, 90, 4), texM(o.pale ? P.plaster(o.seed || 8, o.hue || 42) : o.dirt ? P.dirt(o.seed || 81) : P.grass(o.seed || 103), o.pale ? 14 : 40, o.pale ? 8 : 22, col), 0, -0.1, o.z ?? -25, world, NC); const r = P.rng(o.seed || 3); for (let k = 0; k < (o.n ?? 13); k++) { const m = add(sph(6 + r() * 6, 20, 10), C(hills[k % hills.length]), -42 + k * 7 + r() * 3, -2.6, (o.hz ?? -24) - r() * 12, world, NC); m.scale.y = (o.hh ?? 0.42) * (0.8 + r() * 0.5); } };
const volcano = (x, z, h, r, o = {}) => { rockyPeak(world, x, z, h, r, o.seed || 4, { snowLine: 9, top: h * 0.8, rough: 0.35 }); add(cyl(r * 0.2, r * 0.23, 0.5, 18), lit('#ff7a1f', 2), x, h * 0.79, z, world, NC); halo(world, x, h * 0.85, z + 0.5, r * 0.75, '#ff7a2a', 0.7); smoke(x, h * 0.85, z, { n: 80, size: 1.7, vel: [0.5, 1.7, 0], alpha: 0.5, col: o.smoke || '#6a5a58', spread: [0.5, 0.3, 0.3] });
  for (let i = 0; i < 6; i++) { const b = add(sph(0.22, 8, 6), lit('#ffb02f', 2), 0, 0, 0, world, NC), d = (i - 2.5) * 0.7; live(b, (q, f) => { const u = ph(f, 2, i / 6); q.position.set(x + d * u * 3.4, h * 0.8 + 9 * u - 12 * u * u, z + 1.2); q.scale.setScalar(1 - u * 0.6); }); } };
const fern = (x, z, s = 1, trunk = 1.8, col = '#4f9a3f') => { const g = at(x, 0, z, s); add(cyl(0.11, 0.2, trunk, 9), C('#6a4a30'), 0, trunk / 2, 0, g); const fr = []; for (let i = 0; i < 9; i++) { const a = at(0, trunk, 0, 1, i / 9 * TAU, g), b = at(0, 0, 0, 1, 0, a); for (let k = 0; k < 6; k++) { const m = add(sph(0.2, 8, 5), C(i % 2 ? col : '#6fb84a'), 0.18 + k * 0.24, 0.3 * Math.sin(k * 0.55) - k * 0.03, 0, b, NC); m.scale.set(0.95, 0.22, 1.5 - k * 0.17); } fr.push(b); } return live(g, (q, f) => { fr.forEach((b, i) => { b.rotation.z = 0.08 * sn(f, 2, i * 0.13 + x * 0.1); }); }); };
/** ball of cooling lava: dark plates and glowing cracks */
const lavaBall = (x, y, z, r) => { const [c, g] = mkCanvas(2048, 1024), rn = P.rng(7); const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#ff9a2a'); gr.addColorStop(0.5, '#ffd84a'); gr.addColorStop(1, '#ff7a1f'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let row = 0; row < 8; row++) for (let k = 0; k < 14; k++) { const R = 74, px = (k + (row % 2) * 0.5) * 146 + rn() * 26, py = 64 + row * 128 + rn() * 26, st = 1 / Math.max(0.35, Math.sin(py / 1024 * Math.PI)), pts = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, q = R * (0.74 + rn() * 0.3); return [Math.cos(a) * q * st, Math.sin(a) * q * 0.9]; }); for (const o of [-2048, 0, 2048]) { for (const [s, f] of [[1, '#7a1c10'], [0.84, '#3a1012'], [0.55, '#260c12']]) { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](px + o + a * s, py + b * s)); g.closePath(); g.fillStyle = f; g.fill(); } } }
  const m = add(sph(r, 64, 48), new THREE.MeshBasicMaterial({ map: ctex(c), color: '#c8b0a8', toneMapped: false, fog: false }), x, y, z, world, NC); halo(world, x, y, z - 0.6, r * 1.25, '#ff6a1f', 0.75); return live(m, (q, f) => { q.rotation.y = ph(f) * TAU / 7 * 7; q.rotation.z = 0.2; }); };
const meteor = (w, i, o = {}) => { const g = at(0, 0, 0), s = o.s || 1; add(new THREE.DodecahedronGeometry(0.34 * s, 0), C('#7a4a3a'), 0, 0, 0, g, NC); for (const [r, h, c] of [[0.36, 3.6, '#ff6a1f'], [0.24, 2.7, '#ffc23a']]) { const t = add(cn(r * s, h * s, 14), W1(c), 0, h * s / 2, -0.02, g, NC); t.userData.ndSkip = true; } const a = o.a ?? 0.9; g.rotation.z = -a; return live(g, (q, f) => { const u = ph(f, o.k || 2, i) * (o.gap || 1.6); q.visible = u < 1; q.position.set(w[0] + Math.sin(a) * -1 * (u * w[3] - w[3] * 0.5), w[1] - Math.cos(a) * (u * w[3] - w[3] * 0.5), w[2]); }); };
/* ---- the animals of the lost worlds, in 3D ---- */
const legs4 = (g, L, c, d, h, r) => L.map(([a, b], i) => { const l = at(a, h, b, 1, 0, g); add(cyl(r, r * 0.82, h, 12), c, 0, -h / 2, 0, l); add(cyl(r * 0.95, r * 1.05, h * 0.14, 12), d, 0, -h * 0.94, 0, l); l.i = i; return l; }), gait = (L, f, k, a) => L.forEach((l) => { l.rotation.z = a * sn(f, k, (l.i % 3 ? 0.5 : 0)); });
const eyes3 = (h, x, y, z, r) => { for (const k of [-1, 1]) { add(sph(r, 12, 9), M.white, x, y, k * z, h, NC); add(sph(r * 0.55, 10, 8), M.black, x + r * 0.45, y, k * (z + r * 0.62), h, NC); } };
const trike = (x, z, s = 1, ry = 0, o = {}) => { const g = at(x, 0, z, s, ry), c = C(o.col || '#c98a4a'), d = C('#8a5228'); const b = add(sph(1, 22, 16), c, 0, 1.5, 0, g); b.scale.set(1.75, 1.05, 1); const t = at(-1.5, 1.5, 0, 1, 0, g); add(cn(0.55, 2.4, 14), c, -0.9, -0.15, 0, t).rotation.z = Math.PI / 2 + 0.15; const L = legs4(g, [[-0.9, -0.55], [-0.9, 0.55], [0.95, -0.55], [0.95, 0.55]], c, d, 1.15, 0.3), h = at(1.55, 1.7, 0, 1, 0, g); const fr = add(cyl(1.15, 1.15, 0.16, 24), C('#e0603a'), -0.05, 0.5, 0, h); fr.rotation.z = Math.PI / 2 - 0.5; const fi = add(cyl(0.86, 0.86, 0.19, 24), C('#f2c14e'), -0.03, 0.5, 0, h); fi.rotation.z = Math.PI / 2 - 0.5; add(sph(0.58, 16, 12), c, 0.35, 0, 0, h).scale.set(1.35, 0.9, 0.9); add(cn(0.26, 0.5, 10), M.cream, 1.2, -0.12, 0, h).rotation.z = -2.0; for (const k of [-1, 1]) add(cn(0.12, 1.35, 10), M.cream, 0.75, 0.72, k * 0.34, h).rotation.z = -0.85; add(cn(0.12, 0.45, 10), M.cream, 0.95, 0.4, 0, h).rotation.z = -0.4; eyes3(h, 0.55, 0.2, 0.46, 0.13); return live(g, (q, f) => { h.rotation.z = 0.12 * sn(f, 2, x) - (o.graze ? 0.35 : 0); t.rotation.y = 0.3 * sn(f, 2, z); if (o.walk) gait(L, f, o.walk, 0.3); }); };
const longneck = (x, z, s = 1, ry = 0, o = {}) => { const g = at(x, 0, z, s, ry), c = C(o.col || '#6f9ab0'), d = C('#47707f'); add(sph(1.5, 22, 16), c, 0, 3, 0, g).scale.set(1.5, 0.95, 0.9); legs4(g, [[-1.2, -0.7], [-1.2, 0.7], [1.2, -0.7], [1.2, 0.7]], c, d, 2.6, 0.42); const seg = (p0, n, r0, r1, dx, dy, o2) => { let p = at(p0[0], p0[1], 0, 1, 0, g); const A = []; for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * i / n; add(sph(r, 14, 10), c, 0, 0, 0, p, NC).scale.set(1.25, 1.25, 1); A.push(p); p = at(dx, dy, 0, 1, 0, p); } live(g, (q, f) => A.forEach((a, i) => { a.rotation.z = o2 * 0.5 + 0.05 * sn(f, 1, i * 0.06 + x); a.rotation.y = 0.05 * sn(f, 2, -i * 0.07); })); return p; }; const h = seg([1.7, 3.6], 11, 0.72, 0.33, 0.34, 0.5, -0.02); add(sph(0.42, 14, 10), c, 0.2, 0.05, 0, h).scale.set(1.5, 0.85, 0.85); eyes3(h, 0.3, 0.2, 0.28, 0.1); seg([-1.9, 3.1], 10, 0.72, 0.12, -0.52, -0.08, -0.05); return g; };
const ptero = (y, z, off, o = {}) => { const g = at(0, y, z, o.s || 1), c = C(o.col || '#b5603a'), m = two(o.wing || '#e09a5a'); add(sph(0.3, 12, 9), c, 0, 0, 0, g).scale.set(1.9, 0.8, 0.8); add(cn(0.15, 1.1, 10), C('#f2c14e'), 1.1, 0.32, 0, g).rotation.z = -Math.PI / 2; add(cn(0.12, 0.8, 10), C('#d8402e'), 0.15, 0.62, 0, g).rotation.z = 1.0; add(sph(0.2, 10, 8), c, 0.6, 0.3, 0, g); eyes3(g, 0.68, 0.38, 0.14, 0.07); const W2 = [-1, 1].map((k) => { const w = at(0, 0.08, 0, 1, 0, g), sh = new THREE.Shape(); sh.moveTo(0.45, 0); sh.quadraticCurveTo(0.7, 1.2, -0.1, 2.9); sh.quadraticCurveTo(-0.3, 1.5, -0.55, 0); const q = add(new THREE.ShapeGeometry(sh, 12), m, 0, 0, 0, w, NC); q.rotation.x = k * Math.PI / 2; w.k = k; return w; }); return live(g, (q, f) => { const u = ph(f, 1, off), d = o.dir || 1; q.position.set(d * (u * 2 - 1) * (o.w || 17), y + 0.6 * sn(f, 2, off), z); q.rotation.y = d > 0 ? 0 : Math.PI; W2.forEach((w) => { w.rotation.x = w.k * 0.55 * sn(f, 6, off); }); }); };
const mammoth3 = (x, z, s = 1, ry = 0, o = {}) => { const g = at(x, 0, z, s, ry), c = C(o.col || '#7a4a2c'), d = C('#54301c'); add(sph(1.25, 20, 14), c, 0, 2.3, 0, g).scale.set(1.3, 1.02, 0.95); add(sph(0.75, 16, 12), c, 0.5, 3.2, 0, g); const L = legs4(g, [[-1.0, -0.6], [-1.0, 0.6], [0.95, -0.6], [0.95, 0.6]], c, d, 1.7, 0.4); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; add(cn(0.3, 0.9, 7), d, Math.cos(a) * 1.35, 1.35, Math.sin(a) * 0.95, g, NC).rotation.x = Math.PI; } const h = at(1.55, 3.0, 0, 1, 0, g); add(sph(0.82, 18, 14), c, 0, 0, 0, h); add(sph(0.5, 14, 10), c, -0.05, 0.75, 0, h); for (const k of [-1, 1]) { const e = add(sph(0.34, 12, 8), d, -0.3, 0.1, k * 0.8, h); e.scale.set(0.9, 1.2, 0.25); const tk = new THREE.CatmullRomCurve3([V3(0.5, -0.45, k * 0.35), V3(1.0, -1.15, k * 0.5), V3(1.9, -1.1, k * 0.45), V3(2.3, -0.4, k * 0.25)]); add(new THREE.TubeGeometry(tk, 16, 0.12, 8), M.cream, 0, 0, 0, h); } eyes3(h, 0.55, 0.18, 0.55, 0.11); let p = at(0.72, -0.25, 0, 1, 0, h); const T = []; for (let i = 0; i < 9; i++) { add(sph(0.3 - i * 0.018, 12, 9), i % 2 ? c : d, 0, 0, 0, p, NC); T.push(p); p = at(0.05, -0.27, 0, 1, 0, p); } return live(g, (q, f) => { h.rotation.z = 0.06 * sn(f, 2, x); T.forEach((t, i) => { t.rotation.z = (i ? 0.07 : 0.1) + 0.09 * sn(f, 2, i * 0.07 + x); }); if (o.walk) gait(L, f, o.walk, 0.24); }); };
const acacia = (x, z, s = 1) => { const g = at(x, 0, z, s); for (const k of [-1, 1]) add(cyl(0.08, 0.14, 2.6, 8), C('#6a4a30'), k * 0.35, 1.5, 0, g).rotation.z = -k * 0.3; add(cyl(0.2, 0.26, 0.9, 9), C('#6a4a30'), 0, 0.4, 0, g); for (const [a, b, r] of [[0, 2.95, 1.7], [-1.3, 2.7, 1.1], [1.35, 2.75, 1.15]]) add(sph(r, 18, 10), C('#7a9a3a'), a, b, 0, g).scale.y = 0.24; };
const hide = (x, z, s = 1, ry = 0) => { const g = at(x, 0, z, s, ry); add(cn(1.35, 2.3, 9), C('#c99a62'), 0, 1.15, 0, g); for (let k = 0; k < 5; k++) add(cyl(0.035, 0.035, 0.8, 5), M.woodDark, Math.cos(k * 1.26) * 0.1, 2.45, Math.sin(k * 1.26) * 0.1, g, NC).rotation.set(Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4); add(cn(0.45, 1.3, 3), C('#3a2418'), 0, 0.65, 1.0, g, NC).rotation.x = -0.35; };
/** many copies of one shape in a single mesh, so the ink outlines them: [x, y, z, rz] */
const many = (geo, m, list, parent = world) => { const g = geo.toNonIndexed(), P0 = g.attributes.position, N0 = g.attributes.normal, U0 = g.attributes.uv, n = P0.count, pos = new Float32Array(n * 3 * list.length), nor = pos.slice(), uv = new Float32Array(n * 2 * list.length); list.forEach(([x, y, z, rz = 0], k) => { const c = Math.cos(rz), s = Math.sin(rz); for (let i = 0; i < n; i++) { const a = P0.getX(i), b = P0.getY(i), q = (k * n + i) * 3, u = N0.getX(i), v = N0.getY(i); pos[q] = x + a * c - b * s; pos[q + 1] = y + a * s + b * c; pos[q + 2] = z + P0.getZ(i); nor[q] = u * c - v * s; nor[q + 1] = u * s + v * c; nor[q + 2] = N0.getZ(i); uv[(k * n + i) * 2] = U0.getX(i); uv[(k * n + i) * 2 + 1] = U0.getY(i); } }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return add(o, m, 0, 0, 0, parent); };
/** a crowd of little people who cheer in groups: x, y, z of every one */
const crowdOf = (pts, seed = 1) => { const r = P.rng(seed), cols = ['#d8503a', '#f2c14e', '#4a8ac8', '#f3ead6', '#6fa85a', '#b06ac0', '#e89a5a'], hd = C('#f8f2e8'), A = Array.from({ length: 14 }, () => []); pts.forEach((p) => A[Math.floor(r() * 14)].push(p)); A.forEach((l, k) => { if (!l.length) return; const g = at(0, 0, 0); many(new THREE.CapsuleGeometry(0.19, 0.28, 3, 8), C(cols[k % 7]), l.map(([x, y, z]) => [x, y + 0.3, z]), g); many(sph(0.17, 10, 8), hd, l.map(([x, y, z]) => [x, y + 0.68, z]), g); live(g, (q, f) => { q.position.y = 0.2 * Math.max(0, sn(f, 6 + k % 5, k / 14)); }); }); };
const confetti = (n = 22, cols = ['#ffffff', '#f2c14e', '#e8402f', '#3a8fe0']) => cols.forEach((c, i) => flyPaper(Math.ceil(n / cols.length), toon({ color: c, side: THREE.DoubleSide }), -8, 8, 7 + i * 0.3, -3 + i, 0.16, 0.12));
const starsOn = () => starSky(420, 120);
const DINOS = (doom) => { landOf(doom ? '#8a6a3a' : '#7fb04a', doom ? ['#6a4a34', '#7a5236', '#5a4030'] : ['#4f8f3f', '#67a548', '#3f7a3a'], { hh: 0.5 }); volcano(doom ? 9 : -9, -34, 13, 9, { smoke: doom ? '#4a2f2c' : '#8a7f7a' }); waterPlane(18, 5, 3.5, 0.02, -9, world); for (const [x, z, s, t] of [[-8.6, -3.5, 1.5, 2.6], [-6.4, -6, 1.2, 1.8], [8.6, -3.2, 1.5, 2.9], [6.8, -6.5, 1.3, 2.0], [-11, -7, 1.7, 3], [11.5, -7, 1.7, 2.6], [-3.6, -11, 1.3, 2.2]]) fern(x, z, s, t, doom ? '#6a6a30' : '#4f9a3f'); for (const [x, z, s] of [[-5.3, -2.2, 0.8], [5.6, -2, 0.9], [-7.4, -1.2, 0.7], [7.6, -1.0, 0.7]]) fern(x, z, s, 0.1); for (const [x, z, s] of [[-3.2, -3.4, 1.1], [3.9, -3.8, 1.3], [9.7, -1.5, 1]]) mkRock(world, x, z, s, '#8a7f70'); };

Object.assign(SETS, {
  birth() { starsOn(); lavaBall(0, 2.6, -8, 3.5); if (new URLSearchParams(location.search).has('ball')) return;   // only the ball, for the burst of the home page
    const r = P.rng(5); for (let i = 0; i < 46; i++) { const g = add(new THREE.DodecahedronGeometry(0.12 + r() * 0.26, 0), C(['#8a5a4a', '#6a4038', '#a8765a'][i % 3]), 0, 0, 0, world, NC), a = i / 46 * TAU, R = 5.6 + r() * 1.9, dy = (r() - 0.5) * 0.5; live(g, (q, f) => { const b = a + ph(f) * TAU / 46 * 8; q.position.set(Math.cos(b) * R, 2.6 + dy + Math.cos(b) * 1.1, -8 + Math.sin(b) * R * 0.62); q.rotation.set(b * 2, b * 3, 0); }); }
    for (const [x, y, i, a, s] of [[-5.6, 6.2, 0, -0.95, 1.2], [6.2, 5.4, 0.35, 0.8, 1], [-8.5, 2.2, 0.6, -1.15, 0.8], [7.6, 1.2, 0.8, 1.2, 0.9], [1.6, 8, 0.5, 0.35, 0.8]]) meteor([x, y, -5, 15], i, { a, s }); for (const [x, y, k] of [[-2.1, 4.9, 0], [2.7, 3.9, 0.4], [-2.6, 1.1, 0.7]]) { const h = halo(world, x, y, -5, 1.5, '#fff0a0', 1); live(h, (q, f) => { const u = ph(f, 2, k); q.scale.setScalar(u < 0.3 ? 0.2 + u * 5 : Math.max(0.01, 1.7 * (1 - (u - 0.3) / 0.3))); }); } const s = add(sph(1.5, 30, 20), noFog(W1('#fff3b0')), -15, 9, -34, world, NC); halo(world, -15, 9, -34, 5, '#ffd86a', 0.9); emitter([0, 2, -5], 'embers', { n: 120, spread: [7, 4, 3], vel: [0.2, 0.2, 0], life: 4, size: 0.09 }); },
  first_life() { waterPlane(200, 90, 0, 0, -30, world); add(tbox(60, 0.3, 7, 3), texM(P.plaster(6, 24), 10, 2, '#d8966a'), 0, -0.06, 3.6, world, NC); const r = P.rng(8); for (const [x, z, s] of [[-5.8, -1.6, 1.25], [-3.6, -3.2, 0.95], [-7.9, -3.8, 1.1], [5.4, -1.8, 1.2], [3.5, -3.4, 0.9], [7.8, -3.4, 1.3], [-1.9, -5.4, 0.8], [1.5, -5.8, 0.85], [9.9, -6, 1.1], [-10.5, -6, 1.2], [-4.9, -6.4, 0.9], [5.4, -6.6, 1]]) { const g = at(x, -0.1, z, s); for (let k = 0; k < 6; k++) { const m = add(sph(0.95 - k * 0.11, 20, 12), C(['#8a5a4a', '#b57a5a', '#9a6650', '#c98e68', '#7a9a5a', '#8fb064'][k]), (r() - 0.5) * 0.08, 0.16 + k * 0.2, 0, g); m.scale.y = 0.36; } foamAt(x, z, s, s * 0.9); emitter([x, 0.9 * s, z], 'steam', { n: 16, size: 0.11, vel: [0, 0.8, 0], alpha: 0.55, col: '#eafff4', grow: 0.5, spread: [0.5, 0.2, 0.3] }); }
    volcano(-13, -36, 13, 10, { seed: 6 }); volcano(15, -44, 10, 9, { seed: 9 }); const m = add(new THREE.CircleGeometry(5.6, 60), noFog(W1('#fff0d0')), 9, 15, -80, world, NC); for (const [x, y, q] of [[-1.6, 1.2, 0.9], [1.5, -1, 1.2], [0.4, 2.6, 0.6], [-2, -2, 0.7]]) add(new THREE.CircleGeometry(q, 26), noFog(W1('#e6cba0')), 9 + x, 15 + y, -79.8, world, NC); halo(world, 9, 15, -79, 10, '#ffe0b0', 0.4); cloudsOf(4, 9, -40); for (const [x, i] of [[-6, 0], [5, 0.5]]) meteor([x, 11, -40, 22], i, { a: 0.8, s: 1.3, k: 1, gap: 2.5 }); },
  cambrian() { add(tbox(120, 0.2, 60, 4), texM(P.plaster(6), 12, 6, '#f0dca0'), 0, -0.1, -18, world, NC); const r = P.rng(6); for (let k = 0; k < 11; k++) { const m = add(sph(4 + r() * 4, 18, 10), C(['#3f8f9a', '#57a8a0', '#2f7a8a'][k % 3]), -34 + k * 7, -1, -20 - r() * 8, world, NC); m.scale.y = 0.6; } const sway1 = (g, a = 0.14) => live(g, (q, f) => { q.rotation.z = a * sn(f, 2, q.position.x * 0.11); q.rotation.x = a * 0.5 * sn(f, 1, q.position.x * 0.2); });
    for (const [x, z, s, c] of [[-6.4, -2.6, 1.3, '#f28a3a'], [-4.7, -4.4, 1, '#e85a7a'], [6.2, -2.4, 1.3, '#b06ae0'], [4.6, -4.6, 1, '#f2c14e'], [-8.6, -4.8, 1.5, '#e85a7a'], [8.9, -4.6, 1.6, '#f28a3a'], [-2.6, -7, 1.2, '#b06ae0'], [2.7, -7.4, 1.3, '#4fc8a0']]) { const g = at(x, 0, z, s); for (const [a, h, q] of [[0, 2.2, 0.34], [-0.55, 1.5, 0.26], [0.5, 1.25, 0.24]]) { add(cyl(q, q * 0.5, h, 14), C(c), a, h / 2, a * 0.4, g); add(new THREE.TorusGeometry(q, 0.08, 8, 20), C('#fff0c8'), a, h, a * 0.4, g).rotation.x = Math.PI / 2; add(new THREE.CircleGeometry(q * 0.86, 18), C('#5a2030'), a, h + 0.01, a * 0.4, g, NC).rotation.x = -Math.PI / 2; } sway1(g, 0.06); }
    for (let i = 0; i < 18; i++) { const g = at(-11 + i * 1.3 + r(), 0, -3 - r() * 6, 0.9 + r() * 0.5); for (let k = 0; k < 7; k++) { const m = add(sph(0.16, 8, 6), C(i % 2 ? '#3fa06a' : '#7ac05a'), 0.1 * Math.sin(k), 0.2 + k * 0.3, 0, g, NC); m.scale.set(1.3, 1.3, 0.5); } sway1(g, 0.22); }
    const tri = (x, z, s, ry, col, off) => { const g = at(x, 0.05, z, s, ry), c = C(col), d = C('#5a3424'); const h = add(sph(0.62, 20, 12), c, 0.55, 0.14, 0, g); h.scale.set(0.8, 0.5, 1.12); for (let k = 0; k < 7; k++) { const q = add(sph(0.5 - k * 0.045, 16, 10), k % 2 ? c : d, 0.18 - k * 0.2, 0.15, 0, g); q.scale.set(0.34, 0.62, 1); add(sph(0.19 - k * 0.015, 12, 8), c, 0.18 - k * 0.2, 0.36 - k * 0.02, 0, g, NC).scale.set(0.75, 0.9, 0.9); } eyes3(g, 0.66, 0.44, 0.3, 0.12); const an = [-1, 1].map((k) => { const a = at(1.0, 0.2, k * 0.3, 1, -k * 0.35, g); add(cyl(0.012, 0.022, 0.8, 5), d, 0.4, 0.15, 0, a, NC).rotation.z = -1.2; return a; }); live(g, (q, f) => { const u = 1.1 * sn(f, 1, off); q.position.x = x + u; q.position.y = 0.05 + 0.05 * Math.abs(sn(f, 9, off)); q.rotation.y = Math.cos(TAU * (f / LOOP + off)) > 0 ? ry : Math.PI - ry; an.forEach((a, i) => { a.rotation.z = 0.3 * sn(f, 6, i * 0.3); }); }); };
    tri(-3.7, -1.2, 1.15, -0.3, '#c8743a', 0); tri(3.9, -1.0, 1.25, -0.2, '#8a9ac8', 0.4); tri(-6.3, 0.2, 0.9, -0.25, '#b5603a', 0.7); tri(6.9, 0.1, 0.95, -0.2, '#c8743a', 0.15); for (const [x, y, z, s, c, o] of [[-5.2, 4.6, -4, 1, '#ffb8dc', 0], [5.5, 5.2, -5, 1.2, '#b8e4ff', 0.4], [8.6, 3.4, -4, 0.8, '#ffd8a0', 0.7], [-8.8, 5.6, -7, 1.3, '#d8c0ff', 0.2]]) { const g = at(x, y, z, s), b = add(new THREE.SphereGeometry(0.7, 22, 12, 0, 6.3, 0, 1.6), two(c), 0, 0, 0, g, NC), T = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, t = at(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 1, 0, g); add(cyl(0.035, 0.015, 1.7, 5), C(c), 0, -0.85, 0, t, NC); T.push(t); } live(g, (q, f) => { const u = sn(f, 3, o); q.position.y = y + 0.35 * sn(f, 1, o) + 0.1 * u; b.scale.set(1 + 0.1 * u, 1 - 0.12 * u, 1 + 0.1 * u); T.forEach((t, i) => { t.rotation.z = 0.2 * sn(f, 2, i * 0.1); t.rotation.x = 0.2 * sn(f, 2, i * 0.1 + 0.3); }); }); }
    for (let i = 0; i < 16; i++) { const g = at(0, 0, 0, 0.5); add(sph(0.24, 10, 8), C(i % 2 ? '#ffe07a' : '#ff9a6a'), 0, 0, 0, g, NC).scale.set(1.8, 0.8, 0.5); add(cn(0.2, 0.36, 3), C('#ff9a6a'), -0.52, 0, 0, g, NC).rotation.z = -Math.PI / 2; live(g, (q, f) => { const u = ph(f, 1, i * 0.012); q.position.set((u * 2 - 1) * 15, 3.9 + 0.7 * Math.sin(i * 2.1) + 0.5 * sn(f, 2, i * 0.03), -6 + Math.cos(i * 1.7)); q.rotation.z = 0.2 * sn(f, 2, 0.25 + i * 0.03); }); } for (const x of [-7, -2.5, 2, 6.5]) lightShaft(world, [x + 2, 13, -9], [x - 1.5, -0.5, -7], 0.8, 2.2, '#e8fff4', 0.13); for (const x of [-6.4, 4.6, 8.9]) emitter([x, 2, -3.5], 'steam', { n: 14, size: 0.12, vel: [0, 1.1, 0], alpha: 0.7, col: '#f0ffff', grow: 0.5, life: 4 }); },
  landfall() { landOf('#9a8a4a', ['#4f8a4a', '#6aa04f', '#3f7a4a'], { dirt: 1, z: -50, hz: -26 }); waterPlane(160, 11, 0, 0.03, -8, world); add(tbox(60, 0.3, 7.4, 3), texM(P.plaster(6), 10, 2, '#d0a868'), 0, -0.05, 1.5, world, NC); for (const [x, z, s, t] of [[-7.2, -1.8, 1.5, 2.9], [-9.6, -3, 1.3, 2.2], [7.4, -1.8, 1.5, 3.1], [9.8, -2.8, 1.4, 2.3], [-5.2, -14, 1.9, 3], [4.2, -14.5, 1.8, 2.7], [-11, -13.5, 2, 3], [11, -14, 2, 3], [-1, -15, 1.7, 2.4]]) fern(x, z, s, t); for (const [x, z] of [[-5.4, -1.6], [5.5, -1.3], [-3.9, -2], [8.6, -0.3], [-8.5, 0]]) fern(x, z, 0.6, 0.1, '#6fb04a'); for (let i = 0; i < 20; i++) { const g = at(-9 + i * 0.95, 0, -3.1 - (i % 3) * 0.5); add(cyl(0.03, 0.05, 1.3, 6), C('#5f9a4a'), 0, 0.6, 0, g, NC); add(cyl(0.07, 0.07, 0.32, 8), C('#8a5a32'), 0, 1.3, 0, g, NC); live(g, (q, f) => { q.rotation.z = 0.1 * sn(f, 2, i * 0.07); }); } for (const [x, z, s] of [[-4.6, -3.4, 1.3], [4.4, -3.5, 1.5], [1.9, -4.4, 1]]) { mkRock(world, x, z, s, '#8a8a72'); foamAt(x, z, s * 0.55, s * 0.5); }
    const fin = (x, z, s, d, off) => { const g = at(x, 0, z, s, d > 0 ? 0 : Math.PI), c = C('#6f9a5a'); add(sph(0.5, 16, 12), c, 0, 0.1, 0, g).scale.set(1.7, 0.7, 0.9); add(cn(0.3, 0.6, 4), C('#4f7f5a'), -0.5, 0.5, 0, g); eyes3(g, 0.4, 0.45, 0.24, 0.13); const t = at(-1.5, 0.15, 0, 1, 0, g); add(cn(0.4, 0.8, 4), C('#4f7f5a'), -0.2, 0.1, 0, t).rotation.z = -Math.PI / 2; live(g, (q, f) => { q.position.x = x + d * 1.3 * sn(f, 1, off); q.position.y = 0.06 * sn(f, 3, off); t.rotation.y = 0.6 * sn(f, 6); }); foamAt(x, z, 1, 0.6); }; fin(-2.4, -5.6, 0.9, 1, 0); fin(3.4, -7, 1, -1, 0.4); for (const [x, o] of [[6, 0], [-6.4, 0.5]]) { const g = at(x, 0, -7, 0.7); add(sph(0.35, 12, 9), C('#e0a04a'), 0, 0, 0, g, NC).scale.set(1.8, 0.7, 0.6); add(cn(0.28, 0.5, 3), C('#c8702a'), -0.7, 0, 0, g, NC).rotation.z = -Math.PI / 2; live(g, (q, f) => { const u = ph(f, 2, o); q.visible = u < 0.4; q.position.set(x + u * 6, 7.6 * u - 19 * u * u, -7); q.rotation.z = 1 - u * 5; }); } sunShaft(world, [5, 10, -9], 14, 0.6, 2.6, '#fff0c0', 0.1); },
  dinosaurs() { DINOS(); trike(-5.0, -3.9, 0.95, -0.25, { graze: 1 }); trike(5.3, -4.6, 1.0, Math.PI + 0.3, { col: '#a8703a' }); longneck(7.6, -15, 1.25, Math.PI + 0.2); longneck(-4.5, -19, 1.1, 0.15, { col: '#8a9a6a' }); ptero(6.6, -8, 0, { w: 15 }); ptero(8.3, -12, 0.45, { dir: -1, col: '#4a7a8a', wing: '#8fc0c8', w: 18 }); ptero(7.4, -10, 0.7, { s: 0.8 }); butterfly(-3.3, 1.7, -1.8, '#ffd23a', 0); butterfly(3.9, 2.2, -1.9, '#ff7a5a', 2); },
  asteroid() { DINOS(1); trike(-5.0, -3.9, 0.95, 0.35); trike(4.9, -4.4, 0.95, 0.4, { col: '#a8703a' }); longneck(-7.5, -16, 1.15, 0.2); const g = at(4.6, 9.4, -24, 1), b = add(new THREE.DodecahedronGeometry(1.7, 1), C('#6a3a2a'), 0, 0, 0, g, NC); add(sph(2.0, 26, 18), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.55, toneMapped: false, fog: false }), 0, 0, -0.3, g, NC); const T = [[2.5, 21, '#e8401f'], [1.9, 17, '#ff8a1f'], [1.1, 12, '#ffe07a']].map(([r, h, c]) => { const t = add(cn(r, h, 26), noFog(W1(c)), 0, h / 2, -0.5 - r * 0.2, g, NC); return t; }); g.rotation.z = -0.95; halo(world, 4.6, 9.4, -22.5, 7.5, '#ffb04a', 0.95); live(g, (q, f) => { b.rotation.set(ph(f) * TAU, ph(f, 2) * TAU, 0); q.position.set(4.6 + 0.12 * sn(f, 9), 9.4 + 0.12 * sn(f, 11), -24); T.forEach((t, i) => { t.scale.set(1 + 0.07 * sn(f, 13, i * 0.3), 1 + 0.05 * sn(f, 7, i * 0.2), 1); }); }); for (const [x, y, i, s] of [[-7, 9, 0, 1], [-1.5, 11, 0.4, 0.8], [9.5, 8, 0.7, 0.9], [-10, 7, 0.2, 0.7]]) meteor([x, y, -14, 16], i, { a: 0.95, s }); ptero(6.2, -9, 0.1, { dir: -1, w: 16 }); ptero(7.4, -10, 0.5, { dir: -1, s: 0.8, w: 16 }); emitter([0, 3, -3], 'embers', { n: 110, spread: [8, 3.5, 3], vel: [-0.5, -0.2, 0], life: 4, size: 0.08 }); },
  first_people() { landOf('#f0c878', ['#d9a24a', '#e0b058', '#c08f3e'], { hh: 0.3, pale: 1 }); rockyPeak(world, 6, -60, 15, 20, 5, { top: 12, snowLine: 0.55 }); acacia(-7.6, -7, 1.35); acacia(8.4, -8, 1.5); acacia(-2.2, -20, 1.2); acacia(4, -24, 1.1); acacia(13, -19, 1.3); hide(-6.5, -3.2, 1.05, 0.5); hide(6.6, -3.6, 1.1, -0.5); campfire(world, 2.9, -1.7); campfire(world, -3.1, -4.6); for (const [x, z, s] of [[-5.2, -0.9, 0.9], [4.8, -1.2, 0.9], [8.3, -1, 1.2], [-8.4, -0.5, 1.1]]) mkRock(world, x, z, s, '#a8845a'); for (const [x, z] of [[-3.8, -16], [-1.4, -17.5], [1.6, -15.5], [9, -15]]) beast(x, z, { col: '#c98a4a', horn: 1, graze: x > 0, s: 1, ry: x > 5 ? Math.PI : 0 }); birds(6, 7.2, -16, { col: '#5a3a2a' }); const s = add(new THREE.CircleGeometry(3.4, 50), noFog(W1('#fff0a8')), -9, 7.5, -90, world, NC); halo(world, -9, 7.5, -88, 9, '#ffc06a', 0.8); for (let i = 0; i < 30; i++) { const g = at(-10 + i * 0.7, 0, 1.0 + (i % 3) * 0.3); for (let k = -1; k < 2; k++) add(cn(0.07, 0.75, 5), C('#f2cf6a'), k * 0.06, 0.28, 0, g, NC).rotation.z = -k * 0.25; live(g, (q, f) => { q.rotation.z = 0.15 * sn(f, 2, i * 0.06); }); } },
  ice_age() { landOf('#ffffff', ['#e4eefa', '#d3e3f4', '#f4f9ff'], { hh: 0.34, pale: 1, hue: 210 }); for (const [x, h, r, i] of [[-15, 15, 11, 1], [-4, 11, 9, 2], [7, 16, 12, 3], [18, 13, 10, 4]]) rockyPeak(world, x, -42 - i * 2, h, r, i + 2, { snowLine: 0.3 }); for (let k = 0; k < 11; k++) { const h = 3.4 + (k * 37 % 5) * 0.5, m = add(new THREE.CylinderGeometry(1.5, 2.1, h, 5), toon({ color: ['#a8dcf4', '#c4e9fa', '#8fcdec'][k % 3] }, { gloss: 0.8, wear: 0.2 }), -18 + k * 3.6, h / 2 - 0.3, -21 - (k % 2) * 2, world, NC); m.rotation.y = k; } mammoth3(-5.6, -6.2, 0.95, 0.2); mammoth3(5.9, -7.4, 1.1, Math.PI - 0.25, { col: '#8a5632' }); mammoth3(-1.6, -12.5, 0.85, 0.3); mammoth3(2.0, -10.6, 0.5, Math.PI - 0.1, { col: '#9a6238' }); for (const [x, z, s] of [[-8.4, -2, 1.5], [7.9, -1.7, 1.3], [4.6, -2.4, 0.8]]) { mkRock(world, x, z, s, '#9fb4c8'); add(sph(s * 0.5, 14, 9), C('#ffffff'), x, s * 0.42, z, world, NC).scale.y = 0.4; } for (const [x, z, s] of [[-9.6, -7, 1.3], [10, -8, 1.5], [-11, -12, 1.5], [8.6, -14, 1.2]]) for (let k = 0; k < 3; k++) { add(cn(1.1 - k * 0.27, 1.5, 12), C('#3f6f5a'), x, s * (1 + k * 0.85), z, world).scale.setScalar(s); add(cn(0.85 - k * 0.22, 0.5, 12), C('#ffffff'), x, s * (1.5 + k * 0.85), z, world, NC).scale.setScalar(s); } hide(3.9, -4.2, 0.95, -0.3); campfire(world, -3.5, -2.0); for (let k = 0; k < 8; k++) { const m = add(sph(0.7, 14, 9), C('#ffffff'), -9 + k * 2.6, 0, 0.5 + (k % 2) * 0.5, world, NC); m.scale.y = 0.28; } },
  cave_art() { const rockM = texM(P.dirt(88), 6, 3, '#b98a60'), gE = new THREE.SphereGeometry(9.5, 46, 30), p = gE.attributes.position, r = P.rng(3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), fl = z < -3 && y > -2 && y < 6.5 ? 0.22 : 1, n = 1 + fl * (0.05 * Math.sin(x * 1.3 + y * 0.7) + 0.045 * Math.sin(z * 1.7 - y * 1.9) + 0.03 * Math.sin(x * 3.1 + z * 2.3)); p.setXYZ(i, x * n * 1.2, y * n * 0.72, z * n * 0.72); } gE.computeVertexNormals(); rockM.side = THREE.BackSide; add(gE, rockM, 0, 1.3, 0, world, NC); add(tbox(30, 0.2, 20, 3), texM(P.dirt(89), 10, 7, '#a87a52'), 0, -0.1, 0, world, NC);
    const art = (x, y, z, w, h, ry, fn) => { const [c, g] = mkCanvas(768, Math.round(768 * h / w)); g.lineCap = g.lineJoin = 'round'; fn(g, c.width, c.height); const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false, toneMapped: false }), x, y, z, world, NC); m.userData.ndSkip = true; m.rotation.y = ry; return m; };
    const bull = (body, lw) => (g, W, H) => { const k = W / 768; g.scale(k, k); g.beginPath(); g.moveTo(70, 190); g.quadraticCurveTo(190, 90, 330, 120); g.quadraticCurveTo(450, 60, 540, 130); g.lineTo(660, 150); g.quadraticCurveTo(706, 190, 690, 222); g.quadraticCurveTo(620, 252, 560, 236); g.quadraticCurveTo(530, 300, 470, 306); g.lineTo(478, 400); g.moveTo(440, 310); g.lineTo(430, 404); g.moveTo(430, 312); g.quadraticCurveTo(300, 350, 190, 306); g.lineTo(196, 404); g.moveTo(160, 300); g.lineTo(140, 398); g.moveTo(160, 300); g.quadraticCurveTo(90, 270, 70, 190); g.quadraticCurveTo(36, 240, 46, 320); g.fillStyle = body; g.fill(); g.lineWidth = lw; g.strokeStyle = '#241612'; g.stroke(); g.beginPath(); g.moveTo(588, 138); g.quadraticCurveTo(580, 60, 640, 34); g.moveTo(618, 142); g.quadraticCurveTo(650, 90, 700, 92); g.lineWidth = lw * 0.9; g.stroke(); g.fillStyle = '#241612'; g.beginPath(); g.arc(622, 180, 9, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(230 + i * 27, 190 + (i % 3) * 30, 9, 0, 7); g.fill(); } };
    const hrs = (body) => (g, W) => { const k = W / 768; g.scale(k, k); g.beginPath(); g.moveTo(120, 210); g.quadraticCurveTo(260, 150, 420, 190); g.quadraticCurveTo(480, 120, 540, 70); g.lineTo(560, 46); g.lineTo(580, 76); g.quadraticCurveTo(650, 120, 660, 160); g.quadraticCurveTo(640, 180, 590, 158); g.quadraticCurveTo(540, 220, 520, 290); g.lineTo(560, 400); g.moveTo(480, 310); g.lineTo(452, 404); g.moveTo(500, 300); g.quadraticCurveTo(360, 350, 220, 310); g.lineTo(250, 404); g.moveTo(180, 300); g.lineTo(130, 396); g.moveTo(190, 306); g.quadraticCurveTo(120, 280, 120, 210); g.quadraticCurveTo(60, 230, 50, 320); g.fillStyle = body; g.fill(); g.lineWidth = 15; g.strokeStyle = '#2a1712'; g.stroke(); g.lineWidth = 24; g.beginPath(); g.moveTo(440, 176); g.quadraticCurveTo(490, 110, 546, 66); g.stroke(); };
    art(-3.4, 4.0, -5.3, 4.9, 2.9, 0.12, bull('#c2542a', 17)); art(2.4, 4.2, -5.4, 4.1, 2.4, -0.08, hrs('#e0a03a')); art(5.9, 2.9, -4.4, 3.0, 1.8, -0.5, hrs('#a83f22')); art(-7.0, 2.7, -3.9, 2.6, 1.6, 0.62, hrs('#e0a03a')); for (const [x, y, z, ry, c] of [[-1.0, 2.6, -5.75, 0, '#8a3a22'], [0.1, 2.1, -5.8, 0, '#241612'], [3.9, 2.0, -5.3, -0.2, '#8a3a22'], [-5.3, 1.7, -4.8, 0.35, '#241612'], [7.5, 4.3, -3.0, -0.8, '#8a3a22']]) art(x, y, z, 1.0, 1.0, ry, (g, W, H) => { const gr = g.createRadialGradient(384, 400, 120, 384, 400, 380); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 768, 768); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 62; for (const a of [-0.75, -0.35, 0, 0.35]) { g.beginPath(); g.moveTo(384, 460); g.lineTo(384 + Math.sin(a) * 290, 460 - Math.cos(a) * 290); g.stroke(); } g.beginPath(); g.moveTo(384, 480); g.lineTo(590, 420); g.stroke(); g.beginPath(); g.arc(384, 480, 100, 0, 7); g.fill(); });
    campfire(world, 6.3, -1.2); for (const [x, z, y] of [[-6.9, -2.6, 2.6], [7.0, -2.0, 2.7], [0.2, -5.4, 3.3]]) { const g = at(x, y, z); add(cyl(0.05, 0.07, 0.9, 7), M.woodDark, 0, -0.2, 0, g); flame(g, 0, 0.25, 0, 0.9); } for (const [x, z, s] of [[-5.6, -1.2, 1.1], [5.4, -1.0, 1.0], [-7.4, 0.2, 1.3], [7.3, 0.3, 1.4], [1.6, -4.6, 0.8]]) mkRock(world, x, z, s, '#a5794f'); for (let k = 0; k < 16; k++) { const h = 0.5 + r() * 1.1; add(cn(0.2, h, 8), C('#9a6f48'), -7 + k * 0.95, 7.7 - Math.abs(k - 7.5) * 0.2 - h / 2, -2.5 - r() * 2, world, NC).rotation.x = Math.PI; } },
  first_farms() { landOf('#a9b85a', ['#8aa04a', '#b5a85a', '#7a9448'], { hh: 0.34 }); waterPlane(70, 4, 0, 0.03, -16.5, world); const mud = texM(P.plaster(8, 42), 2, 1, '#d9a86a'); for (const [x, z, w, h] of [[-7.4, -5.5, 3.2, 2.5], [-10.4, -7, 3, 2.9], [-5.4, -9, 2.8, 2.2], [7.8, -6.2, 3.2, 2.6], [10.8, -8, 3, 3], [5.6, -10, 2.6, 2.1]]) { add(tbox(w, h, 2.8, 1.5), mud, x, h / 2, z, world); add(box(w + 0.3, 0.22, 3.1), C('#b98a50'), x, h, z, world); for (let k = 0; k < 5; k++) add(cyl(0.07, 0.07, 0.5, 6), M.woodDark, x - w / 2 + 0.3 + k * (w - 0.6) / 4, h - 0.3, z + 1.5, world, NC).rotation.x = Math.PI / 2; add(box(0.8, 1.4, 0.06), C('#4a2f1e'), x - 0.3, 0.7, z + 1.42, world, NC); add(box(0.45, 0.45, 0.06), C('#4a2f1e'), x + w * 0.3, h * 0.66, z + 1.42, world, NC); } const r = P.rng(4), ear = C('#f2c14e'), st = C('#cf9a34'); for (let i = 0; i < 150; i++) { const sd = i % 2 ? 1 : -1, g = at(sd * (2.3 + r() * 6.2), 0, -3.6 + r() * 2.0), h = 0.75 + r() * 0.35; add(cyl(0.018, 0.024, h, 4), st, 0, h / 2, 0, g, NC); add(sph(0.065, 7, 5), ear, 0, h + 0.1, 0, g, NC).scale.y = 2.5; const x = g.position.x; live(g, (q, f) => { q.rotation.z = 0.16 * sn(f, 3, x * 0.06); }); } for (const [x, z, ry, o] of [[3.6, -0.7, 0, 1], [5.4, -0.2, Math.PI, 0], [-5.9, 0.2, 0.3, 1]]) beast(x, z, { s: 0.52, ry, horn: 1, graze: o, col: o ? '#f3e6d0' : '#8a5a3a', dark: '#5a3a24' }); mkPalmTree(world, -4.4, -12, 1.3, 0.15); mkPalmTree(world, 3.2, -13, 1.4, -0.2); mkPalmTree(world, 9, -13, 1.3, 0.2); for (const [x, z] of [[-3.6, -0.9], [-4.3, -0.6]]) { add(cyl(0.3, 0.2, 0.7, 14), C('#c8703a'), x, 0.35, z, world); add(new THREE.TorusGeometry(0.28, 0.05, 6, 16), C('#8a4422'), x, 0.7, z, world).rotation.x = Math.PI / 2; } smoke(-10.4, 3, -7, { n: 26 }); smoke(7.8, 2.7, -6.2, { n: 26 }); birds(5, 6.6, -14, {}); },
  great_pyramid() { landOf('#efd29a', ['#e8c88a', '#e0bc7a', '#f0d49a'], { pale: 1, hh: 0.24 }); const pm = relief(texM(P.stone(92, 40, 30, 70, 64, 32), 1, 1, '#f0d8a4'), 0.04), bl = [], N = 10, S0 = 24; for (let k = 0; k < N; k++) { const s = S0 * (1 - k / 14), y = k * 1.12; bl.push([s - 0.5, 1.12, s - 0.5, 0, y + 0.56, 0, 0]); for (let t = -s / 2 + 0.7; t < s / 2 - 0.5; t += 1.42) { const q = (t * 13 + k * 7) % 1; bl.push([1.34, 1.05, 0.9, t, y + 0.54, s / 2 - 0.3 + q * 0.1, 0]); bl.push([0.9, 1.05, 1.34, s / 2 - 0.3, y + 0.54, t, 0]); bl.push([0.9, 1.05, 1.34, -s / 2 + 0.3, y + 0.54, t, 0]); } } const G = at(0.5, 0, -24, 1, 0.25); add(mergeBoxes(bl), pm, 0, 0, 0, G, NC);
    const ramp = new THREE.Shape(); ramp.moveTo(0, 0); ramp.lineTo(19, 0); ramp.lineTo(19, 7.2); ramp.closePath(); const rm = add(new THREE.ExtrudeGeometry(ramp, { depth: 2.6, bevelEnabled: false }), C('#d8b070'), -17, 0, -11.5, world, NC); const blk = C('#f6e6bd'); for (let i = 0; i < 4; i++) { const g = at(0, 0, -10.2, 1); add(box(1.5, 1.0, 1.1), blk, 0, 0.75, 0, g); add(box(1.9, 0.14, 1.3), M.wood, 0, 0.18, 0, g); g.rotation.z = Math.atan(7.2 / 19); live(g, (q, f) => { const u = (ph(f, 1, 0) + i) / 4; q.position.x = -16.4 + u * 18; q.position.y = (q.position.x + 17) * 7.2 / 19; }); } for (const [x, z] of [[-7.5, -3.2], [-9.2, -5], [7.7, -3.5], [9.4, -5.2], [11, -3.4]]) mkPalmTree(world, x, z, 1.15 + (x % 1) * 0.2, x > 0 ? -0.18 : 0.18); for (const [x, y, z] of [[5.0, 0.5, -3.4], [6.3, 0.5, -3.6], [5.6, 1.5, -3.5], [-5.6, 0.5, -3.3]]) { const b = add(box(1.25, 1, 1.1), blk, x, y, z, world); b.rotation.y = x; } waterPlane(70, 3.4, 0, 0.03, -7.6, world); const bo = at(3.6, 0.15, -7.5, 1); { const q = new THREE.Shape(); q.moveTo(-2, 1.1); q.quadraticCurveTo(-1, 0, 0, 0); q.quadraticCurveTo(1, 0, 2, 1.1); q.quadraticCurveTo(1, 0.5, 0, 0.5); q.quadraticCurveTo(-1, 0.5, -2, 1.1); add(new THREE.ExtrudeGeometry(q, { depth: 0.9, bevelEnabled: false }), C('#b5743a'), 0, 0, -0.45, bo); add(cyl(0.05, 0.06, 3.2, 7), M.woodDark, 0, 2, 0, bo); cloth(add(new THREE.PlaneGeometry(1.9, 1.9, 8, 6), two('#fbf0d8'), 0.05, 2.5, 0.05, bo, NC), { pin: 'top', amp: 0.2, freq: 1 }); } live(bo, (q, f) => { q.position.x = 2.6 + 2.6 * sn(f, 1); q.rotation.z = 0.04 * sn(f, 3); }); const s = add(new THREE.CircleGeometry(2.4, 44), noFog(W1('#fff6c0')), 11, 15, -80, world, NC); halo(world, 11, 15, -79, 7, '#ffe08a', 0.7); birds(5, 8.6, -16, { col: '#6a4a34' }); },
  parthenon() { landOf('#a8b070', ['#8a9a5a', '#a8a86a', '#7a8f54'], { hh: 0.34 }); waterPlane(200, 24, 0, -0.05, -62, world); const ma = texM(P.marble(71), 1, 3, '#fbf3e2'), mb = C('#f4e8d0'), G = at(0, 0, -12); for (let k = 0; k < 3; k++) add(box(17.5 - k * 0.8, 0.36, 9 - k * 0.8), mb, 0, 0.18 + k * 0.36, 0, G); const col = (x, z, h = 4.4) => { add(cyl(0.4, 0.5, h, 16), ma, x, 1.08 + h / 2, z, G); for (let k = 0; k < 8; k++) add(box(0.035, h * 0.96, 0.035), C('#cdbf9f'), x + Math.cos(k * 0.785) * 0.45, 1.08 + h / 2, z + Math.sin(k * 0.785) * 0.45, G, NC); if (h > 4) { add(cyl(0.62, 0.42, 0.28, 16), mb, x, 1.2 + h, z, G); add(box(1.25, 0.22, 1.25), mb, x, 1.44 + h, z, G); } }; for (let k = 0; k < 8; k++) { col(-7.2 + k * 2.06, 3.4, k > 5 ? [2.6, 1.3][k - 6] : 4.4); col(-7.2 + k * 2.06, -3.4); } for (let k = 1; k < 4; k++) { col(-7.2, 3.4 - k * 1.7); col(7.2, 3.4 - k * 1.7); } add(box(11.4, 1.0, 1.3), mb, -2.2, 6.55, 3.4, G); for (let k = 0; k < 9; k++) add(box(0.5, 0.72, 0.1), C(k % 2 ? '#3a6fb8' : '#c8402e'), -7.3 + k * 1.28, 6.55, 4.08, G, NC); const tri = new THREE.Shape(); tri.moveTo(-8.2, 0); tri.lineTo(3.2, 0); tri.lineTo(0, 2.1); tri.closePath(); add(new THREE.ExtrudeGeometry(tri, { depth: 0.7, bevelEnabled: false }), mb, 0, 7.05, 3.0, G); add(box(16, 1.0, 1.2), mb, 0, 6.55, -3.4, G);
    const cr = at(6.9, 0, -5.6, 1); for (const s of [-1, 1]) add(cyl(0.1, 0.13, 7.6, 8), M.wood, s * 0.9, 3.7, 0, cr).rotation.z = s * 0.2; add(cyl(0.16, 0.16, 1.3, 10), M.woodDark, 0, 7.3, 0, cr).rotation.x = Math.PI / 2; const wh = at(0, 1.7, 0.5, 1, 0, cr); add(new THREE.TorusGeometry(0.85, 0.08, 8, 26), M.woodDark, 0, 0, 0, wh); for (let k = 0; k < 4; k++) add(box(0.07, 1.65, 0.07), M.wood, 0, 0, 0, wh).rotation.z = k * Math.PI / 4; const ld = at(0, 4, 0.75, 1, 0, cr), rp = add(cyl(0.03, 0.03, 1, 6), C('#c9a86a'), 0, 5.6, 0.75, cr, NC); add(cyl(0.48, 0.48, 1.0, 16), ma, 0, 0, 0, ld); live(cr, (q, f) => { const u = 2.7 + 1.3 * sn(f, 1); ld.position.y = u; ld.rotation.y = 0.4 * sn(f, 1, 0.2); rp.position.y = (7.3 + u + 0.5) / 2; rp.scale.y = Math.max(0.1, 6.8 - u); wh.rotation.z = -u * 1.3; }); for (const [x, z, s] of [[-8.3, -3.2, 1.1], [-10.6, -5.5, 1.3], [9.9, -4, 1.1], [-6.4, -5.2, 0.8]]) mkTree(world, x, z, s, '#8aa06a'); for (const [x, y, z, ry] of [[-5.0, 0.45, -2.6, 0.3], [-3.8, 0.45, -3.1, -0.2], [-4.4, 1.3, -2.8, 0.1], [4.5, 0.45, -2.5, 0.2]]) add(box(1.1, 0.9, 0.9), ma, x, y, z, world).rotation.y = ry; add(cyl(0.5, 0.5, 0.9, 16), ma, 5.6, 0.5, -2.2, world).rotation.z = Math.PI / 2; cloudsOf(5, 11, -34); birds(5, 9.4, -18, {}); },
  clay_army() { const earth = texM(P.plaster(7, 30), 4, 2, '#c07f50'); add(tbox(60, 0.2, 50, 3), texM(P.plaster(6, 30), 8, 7, '#c98a58'), 0, -0.1, -16, world, NC); add(tbox(60, 11, 1, 3), earth, 0, 2.5, -24, world, NC); for (const s of [-1, 1]) add(tbox(1, 9, 40, 3), earth, s * 15, 2.5, -14, world, NC); const clay = ['#c9b39a', '#b8a088', '#d8c4ac'].map((c) => C(c)), dk = C('#7a6a5c'), r = P.rng(2), gB = cyl(0.3, 0.4, 0.95, 12), gL = cyl(0.13, 0.15, 0.75, 8), gH = sph(0.235, 14, 11), gT = sph(0.1, 8, 7), gA = cyl(0.085, 0.085, 0.7, 7), gS = cyl(0.022, 0.022, 2.3, 5), gF = box(0.2, 0.1, 0.34), list = []; for (const x of [-9.6, -7.0, -4.4, 4.4, 7.0, 9.6]) for (let k = 0; k < 9; k++) for (const d of [-0.62, 0.62]) list.push([x + d, -3.4 - k * 2.0, r(), 0]); for (const x of [-1.8, 1.8]) for (let k = 3; k < 9; k++) for (const d of [-0.62, 0.62]) list.push([x + d, -3.4 - k * 2.0, r(), 0]); const inst = (geo, m, l) => many(geo, m, l); clay.forEach((m, c) => { const l = list.filter((_, i) => i % 3 === c); inst(gB, m, l.map(([x, z]) => [x, 1.2, z])); inst(gL, m, l.flatMap(([x, z]) => [[x - 0.16, 0.42, z], [x + 0.16, 0.42, z]])); inst(gH, m, l.map(([x, z]) => [x, 1.92, z])); inst(gA, m, l.flatMap(([x, z]) => [[x - 0.4, 1.3, z, -0.2], [x + 0.4, 1.3, z, 0.2]])); }); inst(gT, dk, list.map(([x, z]) => [x + 0.08, 2.18, z - 0.03])); inst(gF, dk, list.flatMap(([x, z]) => [[x - 0.16, 0.05, z + 0.08], [x + 0.16, 0.05, z + 0.08]])); inst(gS, M.woodDark, list.filter((l) => l[2] > 0.45).map(([x, z]) => [x + 0.52, 1.35, z + 0.15])); inst(sph(0.032, 6, 5), M.black, list.flatMap(([x, z]) => [[x - 0.08, 1.96, z + 0.21], [x + 0.08, 1.96, z + 0.21]])); inst(box(0.1, 0.02, 0.03), M.black, list.map(([x, z]) => [x, 1.83, z + 0.21])); inst(box(0.55, 0.05, 0.03), dk, list.flatMap(([x, z]) => [0.95, 1.2, 1.42].map((y) => [x, y, z + 0.33])));
    for (const x of [-5.7, -8.3, 5.7, 8.3, -3.1, 3.1]) add(tbox(0.55, 1.1, 20, 2), earth, x, 0.5, -13.5, world); for (const [x, z] of [[-3.1, -3.3], [3.1, -3.3], [-8.3, -3.3], [8.3, -3.3]]) { add(cyl(0.05, 0.07, 1.4, 7), M.woodDark, x, 1.5, z, world); flame(world, x, 2.2, z, 0.9); } for (let k = -5; k <= 5; k++) add(cyl(0.16, 0.18, 30, 9), M.wood, k * 2.8, 7.6, -14, world, NC).rotation.x = Math.PI / 2; for (const z of [-6, -13, -20]) add(cyl(0.2, 0.22, 32, 10), M.woodDark, 0, 7.3, z, world, NC).rotation.z = Math.PI / 2; for (const x of [-5, 1, 6]) lightShaft(world, [x + 2.5, 9, -9], [x - 1, 0, -7.5], 0.5, 1.9, '#ffe8b8', 0.14); mkBarrel(world, -5.6, -1.6, 0.8); mkCrate(world, 5.5, -1.7, 0.7); },
  colosseum() { add(tbox(60, 0.2, 40, 3), texM(P.plaster(6), 10, 7, '#f0cc8c'), 0, -0.1, -4, world, NC); const st = texM(P.stone(33, 40, 18, 60, 96, 48), 3, 1, '#ecd8b0'), pts = [], R = 15, cz = -3; const ring = (r0, y, h, m, n = 40) => { const a0 = Math.PI * 1.02, a1 = Math.PI * 1.98; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n, w = r0 * (a1 - a0) / n + 0.1, q = add(box(w, h, 0.9), m, Math.cos(a) * r0, y + h / 2, cz + Math.sin(a) * r0 * 0.75, world, NC); q.rotation.y = -a + Math.PI / 2 + Math.PI; } }; ring(R, 0, 2.0, C('#b5563a')); ring(R - 0.05, 2.0, 0.24, M.brass); for (let k = 0; k < 6; k++) { ring(R + 0.9 + k * 0.95, 1.9 + k * 0.62, 0.62, k % 2 ? C('#e6cfa2') : C('#f0dcb4')); for (let i = 0; i < 62; i++) { const a = Math.PI * (1.03 + 0.94 * (i + (k % 2) * 0.5) / 62); if ((i * 7 + k * 3) % 11) pts.push([Math.cos(a) * (R + 0.95 + k * 0.95), 2.45 + k * 0.62, cz + Math.sin(a) * (R + 0.95 + k * 0.95) * 0.75]); } } ring(R + 7.2, 5.4, 3.2, st, 44); ring(R + 7.2, 8.6, 0.4, M.cream, 44); for (let i = 0; i < 21; i++) { const a = Math.PI * (1.04 + 0.92 * i / 20), x = Math.cos(a) * (R + 6.7), z = cz + Math.sin(a) * (R + 6.7) * 0.75; const q = at(x, 7.0, z, 1, -a + Math.PI * 1.5); add(box(1.1, 1.5, 0.1), C('#5a3526'), 0, -0.3, 0.06, q, NC); add(cyl(0.55, 0.55, 0.1, 18), C('#5a3526'), 0, 0.45, 0.06, q, NC).rotation.x = Math.PI / 2; add(cyl(0.05, 0.05, 3, 6), M.woodDark, 0.95, 2.6, 0.1, q, NC); } crowdOf(pts, 5); for (let k = 0; k < 6; k++) { const a = Math.PI * (1.14 + 0.145 * k), b = a + Math.PI * 0.12, p = (q, y, r0) => [Math.cos(q) * r0, y, cz + Math.sin(q) * r0 * 0.75], g = new THREE.BufferGeometry(), A = p(a, 11, R + 6.8), B = p(b, 11, R + 6.8), D = p(a, 9.5, R + 1.5), F = p(b, 9.5, R + 1.5); g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...D, ...B, ...F, ...D], 3)); g.computeVertexNormals(); add(g, two(k % 2 ? '#e8d8b0' : '#c8402e'), 0, 0, 0, world, NC); } for (const [x, c] of [[-8.5, '#c8242c'], [8.5, '#c8242c'], [-4.2, '#f2c14e'], [4.2, '#f2c14e']]) flagOn(x, -12.2 + Math.abs(x) * 0.33, 5, c, 1.4); for (const s of [-1, 1]) { add(box(2.4, 2.1, 0.3), C('#3a2418'), s * 5.4, 1.0, -12.9, world, NC); bars(world, s * 5.4 - 1.1, s * 5.4 + 1.1, -12.6, 2.1, 0.3); } confetti(20, ['#e8402f', '#ffffff', '#f2a0b8']); },
  vikings() { landOf('#8aa860', ['#5f8a5a', '#4f7a54', '#6f9a62'], { z: -58, hz: -42, hh: 0.5 }); waterPlane(200, 30, 0, 0, -18, world); add(tbox(60, 0.3, 7.4, 3), texM(P.plaster(6), 10, 2, '#ecd8a8'), 0, -0.04, 1.4, world, NC); for (const [x, z, s, h] of [[1.8, -7.6, 1.25, '#6a4428'], [-13, -17, 1, '#5a3a24'], [12.5, -20, 1, '#5a3a24']]) { const g = at(x, 0, z, s), q = new THREE.Shape(); q.moveTo(-4.2, 2.5); q.quadraticCurveTo(-3.7, 0.5, -2.4, 0); q.lineTo(2.4, 0); q.quadraticCurveTo(3.7, 0.5, 4.2, 2.5); q.quadraticCurveTo(3.3, 1.2, 2.3, 1.05); q.lineTo(-2.3, 1.05); q.quadraticCurveTo(-3.3, 1.2, -4.2, 2.5); add(new THREE.ExtrudeGeometry(q, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }), C(h), 0, -0.25, -0.75, g); for (const y of [0.25, 0.55]) add(box(5.6, 0.05, 1.68), C('#3a2418'), 0, y, 0, g, NC); for (let k = 0; k < 7; k++) { const sh = add(cyl(0.36, 0.36, 0.08, 20), C(['#c8402e', '#f2c14e', '#3a7fb8'][k % 3]), -2.1 + k * 0.7, 0.85, 0.88, g); sh.rotation.x = Math.PI / 2; add(sph(0.1, 8, 6), M.steel, -2.1 + k * 0.7, 0.85, 0.94, g, NC); } add(cyl(0.16, 0.24, 0.8, 9), C(h), -4.1, 2.35, 0, g).rotation.z = 0.35; const hd = at(-4.3, 2.62, 0, 1.15, 0, g); add(sph(0.26, 12, 9), C('#c9932f'), 0, 0.12, 0, hd).scale.set(1.3, 0.9, 0.9); add(cn(0.14, 0.45, 8), C('#c9932f'), -0.42, 0.08, 0, hd).rotation.z = Math.PI / 2; for (const k of [-1, 1]) add(sph(0.06, 7, 6), M.white, -0.15, 0.26, k * 0.17, hd, NC); const tl = add(new THREE.TorusGeometry(0.3, 0.09, 8, 20, 4.6), C('#c9932f'), 4.1, 2.6, 0, g); add(cyl(0.08, 0.1, 5.2, 8), M.woodDark, 0, 3.2, 0, g); add(cyl(0.05, 0.05, 3.8, 6), M.woodDark, 0, 5.5, 0.1, g).rotation.z = Math.PI / 2; const [c, x2] = mkCanvas(256, 200); for (let k = 0; k < 8; k++) { x2.fillStyle = k % 2 ? '#f7ecd2' : '#c8332a'; x2.fillRect(k * 32, 0, 32, 200); } cloth(add(new THREE.PlaneGeometry(3.6, 2.7, 12, 8), toon({ map: ctex(c), side: THREE.DoubleSide }), 0, 4.1, 0.14, g, NC), { pin: 'top', amp: 0.3, freq: 0.9 }); live(g, (w, f) => { w.position.y = 0.08 * sn(f, 2, x); w.rotation.z = 0.025 * sn(f, 2, x + 0.2); }); foamAt(x, z, 4 * s, 1.1 * s); } const turf = C('#6f9a48'); for (const [x, z, ry] of [[-7.6, -1.9, 0.3], [7.9, -1.8, -0.35]]) { const g = at(x, 0, z, 1, ry), q = new THREE.Shape(); q.moveTo(-1.9, 0); q.quadraticCurveTo(-1.6, 1.6, 0, 2.3); q.quadraticCurveTo(1.6, 1.6, 1.9, 0); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: 2.6, bevelEnabled: false }), turf, 0, 0, -2.4, g); add(box(0.95, 1.45, 0.1), M.wood, 0, 0.72, 0.24, g); for (const k of [-1, 1]) add(cyl(0.09, 0.09, 2.6, 7), M.woodDark, k * 0.75, 1.25, 0.26, g).rotation.z = k * 0.5; smoke(x, 2.5, z - 1, { n: 26 }); } for (const [x, z, s] of [[-10.5, -1.2, 1.5], [-5.3, -1.5, 0.9], [10.8, -1.4, 1.6], [5.7, -1.2, 0.95]]) for (let k = 0; k < 3; k++) add(cn(1.05 - k * 0.26, 1.5, 12), C('#2f6f4f'), x, s * (1 + k * 0.85), z, world).scale.setScalar(s); campfire(world, -3.6, -0.9); for (let k = 0; k < 3; k++) add(cyl(0.16, 0.17, 1.9, 9), M.wood, 3.9, 0.18 + (k === 2 ? 0.3 : 0), -0.9 + (k % 2) * 0.36 + (k === 2 ? 0.18 : 0), world).rotation.z = Math.PI / 2; birds(6, 6.4, -12, {}); cloudsOf(4, 10, -36); },
  magna_carta() { landOf('#8fc05a', ['#6fa84a', '#86b858', '#5f9a48'], { hh: 0.36 }); waterPlane(90, 4, 0, 0.03, -14.5, world); for (const [x, z, s, c, ry] of [[-7.2, -4.6, 1.25, '#c8332a', 0.2], [7.3, -4.8, 1.25, '#3a6fb8', -0.2], [-11, -7.5, 1.3, '#f2c14e', 0.3], [11, -7.8, 1.3, '#6f4fa0', -0.3]]) { const g = at(x, 0, z, s, ry), b = C(c), w = C('#fbf3e0'); for (let k = 0; k < 12; k++) { add(new THREE.CylinderGeometry(1.5, 1.6, 1.9, 2, 1, true, k / 12 * TAU, TAU / 12), k % 2 ? two(c) : two('#fbf3e0'), 0, 0.95, 0, g, NC); add(new THREE.ConeGeometry(1.85, 1.7, 2, 1, true, k / 12 * TAU, TAU / 12), k % 2 ? two('#fbf3e0') : two(c), 0, 2.7, 0, g, NC); } add(box(0.8, 1.4, 0.1), C('#3a2418'), 0, 0.7, 1.55, g, NC); flagOn(x, z, 1.5, c, 0.9, 3.4 * s); } const t = at(0, 0, -3.8, 1.1); add(box(3.4, 0.14, 1.3), M.wood, 0, 1.0, 0, t); add(box(3.6, 0.9, 0.05), C('#7a2f8a'), 0, 0.58, 0.64, t); add(box(3.6, 0.1, 0.08), M.brass, 0, 0.18, 0.66, t, NC); for (const k of [-1.5, 1.5]) mkCandle(t, k, 1.07, 0); add(box(1.1, 0.03, 0.8), C('#f6e8bd'), 0, 1.09, 0.05, t).rotation.x = 0; add(cyl(0.13, 0.13, 0.06, 16), C('#3f8f4a'), 0.75, 1.12, 0.3, t); for (const [x, z, c, m] of [[-3.9, -5.6, '#c8332a', '#f2c14e'], [3.9, -5.6, '#3a6fb8', '#f3ead6'], [-2.1, -7, '#f2c14e', '#c8332a'], [2.1, -7, '#f3ead6', '#3a6fb8']]) { add(cyl(0.06, 0.07, 5.2, 8), M.woodDark, x, 2.6, z, world); add(cyl(0.04, 0.04, 1.5, 6), M.brass, x, 5.0, z + 0.05, world).rotation.z = Math.PI / 2; const [cv, g] = mkCanvas(120, 220); g.fillStyle = c; g.fillRect(0, 0, 120, 220); g.fillStyle = m; g.fillRect(0, 0, 60, 90); g.fillRect(60, 90, 60, 130); g.fillStyle = c; g.beginPath(); g.arc(60, 90, 24, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = m; g.stroke(); cloth(add(new THREE.PlaneGeometry(1.35, 2.4, 8, 10), toon({ map: ctex(cv), side: THREE.DoubleSide }), x, 3.75, z + 0.08, world, NC), { pin: 'top', amp: 0.2, freq: 1 }); } for (const [x, z, s] of [[-9.5, -12, 1.8], [-5, -19, 1.8], [5.5, -19, 2], [9.8, -12.5, 1.8], [0.4, -20, 1.6], [13.5, -14, 1.9], [-13.5, -14, 1.9]]) mkTree(world, x, z, s, x > 0 ? '#4f9a45' : '#3f8a45'); beast(-9.3, -2.6, { col: '#f0e8dc', saddle: '#c8332a', ry: 0.3, s: 1.15 }); beast(9.4, -2.5, { col: '#7a4a2c', saddle: '#3a6fb8', ry: Math.PI - 0.3, s: 1.15 }); flowers(60, -10, 10, -2.2, 1.6, 7); birds(4, 8.5, -16, {}); cloudsOf(5, 12, -38); },
  aztec_city() { waterPlane(220, 120, 0, 0, -40, world); add(tbox(60, 0.3, 6.2, 3), texM(P.stone(33, 40, 18, 60, 96, 48), 12, 1.5, '#e4cf9f'), 0, -0.02, 2.2, world, NC); add(tbox(46, 0.5, 20, 3), texM(P.stone(34, 40, 18, 60, 96, 48), 12, 5, '#ead8ac'), 0, 0.05, -19, world, NC); add(tbox(3.0, 0.4, 9, 2), texM(P.stone(34, 40, 18, 60, 96, 48), 1, 3, '#ead8ac'), 0, 0.08, -5, world, NC); for (const s of [-1, 1]) { add(new THREE.ConeGeometry(12, 11, 40, 1), C(s > 0 ? '#7a8fb0' : '#6a86a8'), s * 21, 4, -78, world, NC); add(new THREE.ConeGeometry(5.2, 4.8, 40, 1), C('#f7fbff'), s * 21, 7.2, -77.9, world, NC); } smoke(21, 9.6, -76, { n: 40, size: 1.5, vel: [0.5, 1, 0] }); const pyr = (x, z, n, w, h, temples, sc = 1) => { const g = at(x, 0.3, z, sc), m = [C('#f0dcb0'), C('#e0c48c')]; for (let k = 0; k < n; k++) { const q = w * (1 - k / (n + 1.6)); add(box(q, h, q * 0.8), m[k % 2], 0, h * (k + 0.5), 0, g); add(box(q + 0.12, 0.14, q * 0.8 + 0.12), C('#c8402e'), 0, h * (k + 1) - 0.07, 0, g, NC); } const H = n * h, d = w * 0.4; for (const s of temples > 1 ? [-1, 1] : [0]) { const sx = s * w * 0.13; for (let k = 0; k < n * 4; k++) add(box(w * 0.17, h / 4 + 0.02, 0.5), C('#fbf0d2'), sx, h / 4 * (k + 0.5), d - k * (d * 0.62 / (n * 4)) + 0.3, g, NC); const c = s > 0 ? '#3a8fc0' : '#c8332a'; add(box(w * 0.2, 1.3, 1.2), C('#fbf0d2'), sx, H + 0.65, 0.2, g); add(box(w * 0.22, 1.1, 1.3), C(c), sx, H + 1.8, 0.1, g); for (let k = 0; k < 4; k++) add(box(0.16, 0.34, 0.2), M.white, sx - w * 0.08 + k * w * 0.055, H + 2.5, 0.5, g, NC); add(box(w * 0.08, 0.95, 0.1), C('#3a2418'), sx, H + 0.5, 0.82, g, NC); } for (const s of [-1, 1]) { add(cyl(0.3, 0.2, 0.4, 12), M.brickDark, s * w * 0.3, H + 0.2, 1.4, g); flame(g, s * w * 0.3, H + 0.4, 1.4, 1.2, { smoke: 1 }); } }; pyr(0, -20, 5, 12, 1.25, 2); pyr(-11, -17, 3, 6.4, 1.0, 1); pyr(11, -17, 3, 6.4, 1.0, 1); for (let i = 0; i < 12; i++) { const x = (i < 6 ? -1 : 1) * (4.6 + (i % 6) * 2.2), z = -11.5 - (i % 2) * 1.6; add(box(1.6, 1.1, 1.4), C(i % 2 ? '#fbf3e0' : '#f2dcae'), x, 0.85, z, world); add(box(1.75, 0.16, 1.55), C('#c8402e'), x, 1.45, z, world, NC); add(box(0.4, 0.7, 0.05), C('#4a2f1e'), x, 0.65, z + 0.72, world, NC); } for (const [x, z] of [[-6.6, -4.2], [-9.4, -6.2], [6.8, -4.4], [9.6, -6.4]]) { add(box(2.5, 0.3, 1.3), C('#6a4a2c'), x, 0.1, z, world); const r = P.rng(Math.round(x * 7 + 99)); for (let k = 0; k < 14; k++) { const q = at(x - 1.1 + r() * 2.2, 0.2, z - 0.5 + r()); add(cyl(0.025, 0.035, 0.8, 5), C('#4f9a3f'), 0, 0.4, 0, q, NC); add(sph(0.1, 7, 5), C(['#f2c14e', '#4f9a3f', '#e8502f'][k % 3]), 0.05, 0.78, 0, q, NC); live(q, (w, f) => { w.rotation.z = 0.12 * sn(f, 2, x * 0.1 + k * 0.05); }); } foamAt(x, z, 1.3, 0.75); } for (const [x, z, d, o, c] of [[-4.6, -2.2, 1, 0, '#c8332a'], [5.0, -2.6, -1, 0.5, '#2f8fa0']]) { const g = at(x, 0.02, z, 0.8), q = new THREE.Shape(); q.moveTo(-1.6, 0.65); q.quadraticCurveTo(-1, 0, 0, 0); q.quadraticCurveTo(1, 0, 1.6, 0.65); q.lineTo(1.2, 0.42); q.lineTo(-1.2, 0.42); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: 0.7, bevelEnabled: false }), C('#9a6234'), 0, 0, -0.35, g); for (let k = 0; k < 4; k++) add(sph(0.18, 9, 7), C(['#f2c14e', '#e8502f', '#6fb04a', '#f2c14e'][k]), -0.5 + k * 0.33, 0.55, 0, g, NC); live(g, (w, f) => { w.position.x = x + d * 1.5 * sn(f, 1, o); w.position.y = 0.02 + 0.04 * sn(f, 3, o); }); } birds(6, 8, -18, { col: '#f3ead6' }); cloudsOf(4, 14, -44); },
  round_world() { waterPlane(260, 200, 0, -1.6, -30, world); setShipDeck(0, 0, { seed: 9 }); for (const [x, z, s] of [[-14, -26, 1.5], [15, -30, 1.7]]) { const m = add(sph(4.6 * s, 22, 12), C('#f0d692'), x, -2.2, z, world, NC); m.scale.y = 0.34; for (const [a, b] of [[-2, 0], [0.5, 1], [2.4, -0.5]]) { const g = at(x + a * s, -0.8, z + b + 2, 1); mkPalmTree(g, 0, 0, 1.3 * s * 0.8, a * 0.1); } } for (const [x, i] of [[-8, 0], [9, 0.45]]) for (let k = 0; k < 3; k++) { const g = at(x, -2, -9 - k, 0.9), c = C('#5f8fb0'); add(sph(0.5, 16, 10), c, 0, 0, 0, g, NC).scale.set(2, 0.7, 0.6); add(cn(0.2, 0.5, 4), c, 0, 0.45, 0, g, NC); add(cn(0.3, 0.6, 3), c, -1.15, 0.05, 0, g, NC).rotation.z = -Math.PI / 2; live(g, (q, f) => { const u = ph(f, 2, i + k * 0.07); q.position.set(x + (u - 0.25) * 7, -2.3 + 11 * u - 22 * u * u, -9 - k); q.rotation.z = 1.05 - u * 4.2; q.visible = u < 0.55; }); } const w = at(6, -1.4, -22, 1.6), wc = C('#3f6f90'); add(sph(1.6, 24, 14), wc, 0, 0, 0, w, NC).scale.set(2, 0.75, 1); live(w, (q, f) => { q.position.y = -1.7 + 0.5 * sn(f, 1); }); emitter([7, 0.4, -22], 'fountain', { n: 90, vel: [0, 7, 0], size: 0.22, spread: [1.3, 0.4, 0.6] }); birds(6, 7.4, -7, {}); cloudsOf(5, 11, -40); },
  galileo() { starsOn(); const br = texM(P.stone(33, 12, 48, 48, 96, 40), 8, 1); add(tbox(40, 0.2, 7, 2), texM(P.stone(31, 205, 18, 86, 64, 64), 10, 2, '#a88a6a'), 0, -0.1, 0.4, world, NC); for (let k = 0; k < 26; k++) { const x = -10 + k * 0.8; if (Math.abs(x) < 0.01) continue; add(cyl(0.1, 0.16, 0.34, 10), M.cream, x, 0.25, -2.9, world, NC); add(cyl(0.16, 0.1, 0.4, 10), M.cream, x, 0.62, -2.9, world, NC); } add(box(24, 0.16, 0.5), M.cream, 0, 0.9, -2.9, world); add(box(24, 0.14, 0.5), M.cream, 0, 0.05, -2.9, world); const r = P.rng(9), rf = [C('#c8603a'), C('#b04e30'), C('#d8774a')]; for (let i = 0; i < 46; i++) { const w = 2 + r() * 2, h = 1.5 + r() * 2.4, x = -24 + (i % 23) * 2.15 + r(), z = -12 - Math.floor(i / 23) * 7 - r() * 3, y = -2.6; add(box(w, h, 2.4), C(['#e0b888', '#c99a70', '#d8a87a'][i % 3]), x, y + h / 2, z, world, NC); const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.2, 0); s.lineTo(w / 2 + 0.2, 0); s.lineTo(0, 0.85); s.closePath(); add(new THREE.ExtrudeGeometry(s, { depth: 2.7, bevelEnabled: false }), rf[i % 3], x, y + h, z - 1.3, world, NC); for (const k of [-1, 1]) if (r() > 0.35) add(box(0.34, 0.5, 0.06), lit('#ffd27a', 1.1), x + k * w * 0.24, y + h * 0.62, z + 1.23, world, NC); } const D = at(-7.4, -2, -19, 1); add(box(3.4, 4.2, 3.4), C('#e0c09a'), 0, 2, 0, D); add(new THREE.SphereGeometry(2.4, 30, 16, 0, 6.3, 0, 1.6), C('#c8603a'), 0, 4.1, 0, D).scale.y = 1.25; for (let k = 0; k < 8; k++) { const a = add(new THREE.TorusGeometry(2.42, 0.07, 6, 20, Math.PI / 2), M.cream, 0, 4.1, 0, D, NC); a.rotation.y = k * Math.PI / 4; a.scale.y = 1.25; } add(cyl(0.4, 0.5, 1, 12), M.cream, 0, 7.5, 0, D); add(cn(0.5, 0.8, 12), rf[1], 0, 8.4, 0, D); const T2 = at(8.2, -2, -20, 1); add(box(2, 9, 2), C('#d8b48a'), 0, 4, 0, T2); add(box(2.5, 0.6, 2.5), M.cream, 0, 8.6, 0, T2); add(cn(1.4, 2.2, 4), rf[0], 0, 9.9, 0, T2).rotation.y = Math.PI / 4;
    const jx = 1.2, jy = 7.2, jz = -28, [jc, jg] = mkCanvas(512, 256); ['#f3dcb0', '#c98a5a', '#f6e6c4', '#b5704a', '#f3dcb0', '#d9a06a', '#f6e6c4', '#c98a5a', '#e8c89a'].forEach((c, i) => { jg.fillStyle = c; jg.fillRect(0, i * 29, 512, 30); }); jg.fillStyle = '#c8452f'; jg.beginPath(); jg.ellipse(200, 165, 44, 20, 0, 0, 7); jg.fill(); const J = add(sph(3.0, 44, 30), new THREE.MeshBasicMaterial({ map: ctex(jc), color: '#b8a8a0', toneMapped: false, fog: false }), jx, jy, jz, world, NC); halo(world, jx, jy, jz - 1, 4.3, '#ffd8a0', 0.4); live(J, (q, f) => { q.rotation.y = ph(f) * TAU; q.rotation.z = 0.12; }); [[4.3, 2, '#fff0a0', 0.24], [5.6, 1, '#ffffff', 0.21], [7.2, 1, '#d8c8a8', 0.3], [9.0, 1, '#c0c8d8', 0.27]].forEach(([R, k, c, s], i) => { const m = add(sph(s * 1.35, 16, 12), noFog(W1(c)), 0, 0, 0, world, NC); live(m, (q, f) => { const a = TAU * ph(f, k, i * 0.27 + 0.1); q.position.set(jx + Math.cos(a) * R, jy + Math.cos(a) * R * 0.12 + 0.2, jz + Math.sin(a) * R); }); }); const sc = at(-3.9, 0, -1.7, 1.25, 0.4); for (const a of [0, 2.1, 4.2]) { const l = at(0, 1.6, 0, 1, a, sc), q = add(cyl(0.04, 0.05, 1.75, 7), M.wood, 0.32, -0.8, 0, l); q.rotation.z = 0.38; } const tb = at(0, 1.7, 0, 1, 0, sc); add(cyl(0.13, 0.1, 2.0, 14), M.velvet, 0, 0, 0, tb).rotation.z = -1.05; for (const k of [-0.9, 0, 0.9]) add(cyl(0.15, 0.15, 0.12, 14), M.brass, Math.cos(0.52) * k, Math.sin(0.52) * k, 0, tb).rotation.z = -1.05; live(tb, (q, f) => { q.rotation.y = 0.16 * sn(f, 1); }); const t = at(4.3, 0, -1.7, 1.1); mkTable(t, 0, 0, 1.8, 0.9); mkCandle(t, 0.6, 0.8, 0); mkPapers(t, -0.3, 0.82, 0, 5); add(sph(0.3, 18, 14), C('#3a8fc0'), 0.1, 1.3, -0.1, t); add(new THREE.TorusGeometry(0.38, 0.03, 6, 26), M.brass, 0.1, 1.3, -0.1, t); mkPlant(world, -6.4, -1.9, 1); mkPlant(world, 6.9, -1.8, 1); },
  bastille() { add(tbox(70, 0.2, 40, 2), texM(P.stone(31, 205, 18, 86, 64, 64), 26, 14, '#b0a08c'), 0, -0.1, -8, world, NC); const st = relief(texM(P.stone(101, 34, 10, 62, 96, 48), 2, 4, '#c0b49c'), 0.03), stw = relief(texM(P.stone(101, 34, 10, 62, 96, 48), 6, 4, '#b8ac94'), 0.03); for (let k = 0; k < 5; k++) { const x = -9.6 + k * 4.8; add(cyl(1.55, 1.7, 9.4, 20), st, x, 4.7, -11, world, NC); add(cyl(1.8, 1.55, 0.7, 20), st, x, 9.5, -11, world, NC); for (let q = 0; q < 9; q++) { const a = q / 9 * TAU; add(box(0.6, 0.7, 0.5), st, x + Math.cos(a) * 1.55, 10.2, -11 + Math.sin(a) * 1.55, world, NC).rotation.y = -a + Math.PI / 2; } for (const y of [3.4, 6.2]) add(box(0.3, 1.0, 0.2), C('#2a221e'), x, y, -9.3, world, NC); if (k < 4) { add(box(3.4, 8.6, 1.6), stw, x + 2.4, 4.3, -11.4, world, NC); for (let q = 0; q < 3; q++) add(box(0.6, 0.6, 0.6), st, x + 1.6 + q * 0.85, 8.9, -10.9, world, NC); } } add(box(2.6, 3.8, 0.4), C('#3a2a20'), 0, 1.9, -9.4, world, NC); add(cyl(1.3, 1.3, 0.4, 24), C('#3a2a20'), 0, 3.8, -9.4, world, NC).rotation.x = Math.PI / 2; bars(world, -1.2, 1.2, -9.1, 4.2, 0.34); for (const [x, y, s] of [[-9.6, 10.3, 1.5], [4.8, 10.3, 1.5], [7.2, 4, 1.1]]) { flame(world, x, y, -10.4, s * 1.7, { smoke: 1 }); smoke(x, y + 1, -10.4, { n: 60, size: 1.1, vel: [0.6, 1.3, 0], alpha: 0.5, col: '#5a5250' }); } for (const s of [-1, 1]) { for (let k = 0; k < 2; k++) { const x = s * (11.5 + k * 3.6), h = 7 + k; add(box(3.5, h, 4), C(['#e6cfa8', '#d8b890'][k]), x, h / 2, -6.5, world); for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) facadeWin(world, x - 0.8 + a * 1.6, 1.8 + b * 2, -4.45, 0.7, 1.2, {}); } } const TRI = ['#2f4fb0', '#ffffff', '#d6282c']; for (const [x, z, h] of [[-7.2, -5.2, 5.2], [7.0, -5.4, 5.4], [-3.4, -7, 4.6], [3.4, -7, 4.8]]) flagOn(x, z, h, TRI[0], 1.7, 0, TRI, 1); for (const [x, ry] of [[-5.4, Math.PI / 2 - 0.3], [5.4, Math.PI / 2 + 0.3]]) { cannonAt(world, x, -3.4, ry, 1.1); const e = halo(world, x + (x > 0 ? -0.5 : 0.5), 1.6, -5.0, 1.5, '#fff0a0', 1); live(e, (q, f) => { const u = ph(f, 2, x > 0 ? 0.5 : 0); q.scale.setScalar(u < 0.1 ? 0.4 + u * 12 : 0.01); }); emitter([x + (x > 0 ? -0.4 : 0.4), 1.4, -4.9], 'smoke', { n: 30, size: 0.8, vel: [0, 0.5, -0.6], alpha: 0.5, col: '#e8e0d4', life: 2.5 }); } for (const [x, z] of [[-7.6, -1.5], [-8.5, -1.7], [7.8, -1.4], [8.6, -1.8]]) { mkBarrel(world, x, z, 0.9); mkCrate(world, x + 0.3, z - 0.9, 0.8); } crowdOf(Array.from({ length: 60 }, (_, i) => [-9 + (i % 20) * 0.95 + (i % 3) * 0.2, 0, -5.8 - Math.floor(i / 20) * 0.9]), 3); flyPaper(12, toon({ color: '#fffaf0', side: THREE.DoubleSide }), -7, 7, 6, -3, 0.3, 0.4); },
  railway() { landOf('#9ac85a', ['#7ab04c', '#93c05c', '#6aa048'], { hh: 0.36 }); add(tbox(160, 0.5, 4, 3), texM(P.dirt(111), 60, 1.5, '#c0a888'), 0, 0.2, -5.4, world, NC); const sl = []; for (let x = -32; x <= 32; x += 0.9) sl.push([0.3, 0.12, 2.6, x, 0.5, -5.4, 0]); add(mergeBoxes(sl), M.woodDark, 0, 0, 0, world, NC); for (const z of [-4.6, -6.2]) add(box(80, 0.12, 0.1), M.steel, 0, 0.62, z, world, NC); const yel = lac('#f2b72a', 0.5), blk = lac('#26262c', 0.5), red = C('#c8332a'), tr = at(0, 0.66, -5.4, 1.15), wheel = (r, x, z, p, c = yel) => { const w = at(x, r, z, 1, 0, p); add(new THREE.TorusGeometry(r, 0.07, 8, 26), c, 0, 0, 0, w); for (let k = 0; k < 5; k++) add(box(0.06, r * 1.9, 0.05), c, 0, 0, 0, w).rotation.z = k * Math.PI / 5; add(sph(0.1, 8, 6), c, 0, 0, 0, w); w.r = r; return w; }, WH = [];
    for (const z of [-0.72, 0.72]) { WH.push(wheel(0.72, 1.3, z, tr), wheel(0.42, -0.5, z, tr)); } add(cyl(0.52, 0.52, 2.7, 22), yel, 0.5, 1.25, 0, tr).rotation.z = Math.PI / 2; for (const x of [-0.5, 0.5, 1.5]) add(cyl(0.54, 0.54, 0.08, 22), M.brass, x, 1.25, 0, tr).rotation.z = Math.PI / 2; add(cyl(0.15, 0.17, 2.9, 14), M.white, 1.72, 2.5, 0, tr); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; add(cn(0.07, 0.3, 4), M.white, 1.72 + Math.cos(a) * 0.2, 4.05, Math.sin(a) * 0.2, tr, NC); } add(cyl(0.24, 0.19, 0.22, 14), M.white, 1.72, 3.86, 0, tr); add(box(0.9, 1.0, 1.15), blk, -0.95, 1.1, 0, tr); add(cyl(0.14, 0.14, 0.9, 10), blk, 0.2, 0.95, 0.72, tr).rotation.z = 0.8; add(box(3.1, 0.14, 1.3), blk, 0.35, 0.62, 0, tr); const rod = add(box(1.1, 0.07, 0.05), M.steel, 0.8, 0.8, 0.82, tr); const car = (x, c, n) => { const g = at(x, 0, 0, 1, 0, tr); for (const a of [-0.9, 0.9]) for (const z of [-0.72, 0.72]) WH.push(wheel(0.36, a, z, g, blk)); add(box(2.8, 0.12, 1.4), blk, 0, 0.72, 0, g); add(box(2.8, 0.72, 0.08), C(c), 0, 1.12, 0.68, g); add(box(2.8, 0.72, 0.08), C(c), 0, 1.12, -0.68, g); for (const a of [-1.4, 1.4]) add(box(0.08, 0.72, 1.4), C(c), a, 1.12, 0, g); add(box(2.9, 0.07, 0.12), M.brass, 0, 1.5, 0.68, g, NC); for (let k = 0; k < n; k++) { const q = at(-0.95 + k * 0.63, 1.3, (k % 2) * 0.3 - 0.1, 0.9, 0, g); add(new THREE.CapsuleGeometry(0.2, 0.3, 3, 9), C(['#3a6fb8', '#8a2f4a', '#f3ead6', '#2f7f5a'][(k + n) % 4]), 0, 0.3, 0, q); add(sph(0.19, 12, 9), C('#f8f2e8'), 0, 0.78, 0, q); add(cyl(0.14, 0.14, 0.24, 10), M.black, 0, 1.03, 0, q); add(cyl(0.22, 0.22, 0.03, 12), M.black, 0, 0.92, 0, q); live(q, (w, f) => { w.rotation.z = 0.14 * sn(f, 5, k * 0.2); w.position.y = 1.3 + 0.07 * Math.abs(sn(f, 9, k * 0.1)); }); } }; car(-3.2, '#2f6fa8', 4); car(-6.4, '#c8332a', 4); car(-9.6, '#2f7f5a', 4); add(cyl(0.42, 0.42, 1.0, 16), M.wood, -1.75, 1.4, 0, tr).rotation.z = Math.PI / 2; live(tr, (q, f) => { const x = 4.6 + 2.4 * sn(f, 1), pr = x - 4.6; q.position.x = x; q.position.y = 0.66 + 0.02 * Math.abs(sn(f, 20)); WH.forEach((w) => { w.rotation.z = -x / w.r * 0.87; }); rod.position.y = 0.72 + 0.16 * Math.sin(-x / 0.72 * 0.87); }); for (let k = 0; k < 9; k++) { const s = add(sph(0.5, 14, 10), lit('#ffffff', 0.25), 0, 0, 0, world, NC); live(s, (q, f) => { const u = ph(f, 3, k / 9), x = 6.6 + 2.4 * sn(f, 1); q.position.set(x - u * 7.5, 5.5 + u * 2.4 + 0.2 * Math.sin(k), -5.4); q.scale.setScalar(0.3 + u * 1.9); q.visible = u < 0.96; }); } for (let k = 0; k < 12; k++) { const x = -33 + k * 6; add(box(1.0, 5.6, 2), M.brick, x, 2.6, -17, world, NC); add(new THREE.TorusGeometry(2.5, 0.5, 8, 22, Math.PI), M.brick, x + 3, 4.1, -17, world, NC); } add(box(80, 0.9, 2.3), M.brick, 0, 7.2, -17, world, NC); add(box(80, 0.3, 2.6), M.cream, 0, 7.7, -17, world, NC); mkFence(world, -11, -3.4, -2.6); mkFence(world, 3.4, 11, -2.6); for (const [x, z, s] of [[-9.6, -9, 1.5], [9.8, -9.5, 1.6], [-13, -12, 1.8], [13, -12, 1.8], [-5, -21, 1.7], [5, -22, 1.7]]) mkTree(world, x, z, s, x > 0 ? '#4f9a45' : '#3f8a45'); beast(-7.9, -1.3, { col: '#fbf6ee', spots: '#3a2a22', horn: 1, graze: 1, s: 0.9 }); flowers(50, -10, 10, -1.9, 1.5, 4); buntingRope(world, [-8, 4.6, -3], [-3.2, 4.0, -3], 9); buntingRope(world, [8, 4.6, -3], [3.2, 4.0, -3], 9); for (const x of [-8, -3.2, 3.2, 8]) add(cyl(0.06, 0.07, 4.7, 7), M.woodDark, x, 2.3, -3, world); cloudsOf(5, 12, -38); },
  first_flight() { landOf('#ecd6a0', ['#e6ca8c', '#f0dcae', '#dcbf80'], { pale: 1, hh: 0.3, hz: -30 }); waterPlane(200, 30, 0, -0.02, -70, world); const pl = at(0, 4, -7, 1.15), cv = two('#fbf1d8'), w = M.wood, sp = []; for (const y of [0, 1.45]) { const m = add(box(1.5, 0.06, 9.6), cv, 0, y, 0, pl); for (let k = -6; k <= 6; k++) add(box(1.52, 0.07, 0.04), C('#d9c49a'), 0, y + 0.005, k * 0.76, pl, NC); } for (let k = -3; k <= 3; k++) for (const x of [-0.65, 0.65]) add(cyl(0.03, 0.03, 1.45, 6), w, x, 0.72, k * 1.5, pl, NC); for (let k = -3; k < 3; k++) for (const s of [-1, 1]) { const q = add(cyl(0.01, 0.01, 2.05, 4), M.black, 0.65, 0.72, (k + 0.5) * 1.5, pl, NC); q.rotation.x = s * 0.8; } for (const z of [-0.5, 0.5]) { add(cyl(0.03, 0.03, 3.4, 6), w, 2.2, 0.3, z, pl, NC).rotation.z = Math.PI / 2 + 0.06; add(cyl(0.03, 0.03, 3, 6), w, -2.1, 0.7, z, pl, NC).rotation.z = Math.PI / 2; add(box(5.2, 0.07, 0.07), w, 0.9, -0.55, z, pl, NC); } for (const y of [0.15, 0.65]) add(box(0.8, 0.05, 3), cv, 3.7, y, 0, pl); for (const z of [-0.3, 0.3]) add(box(0.7, 1.7, 0.05), cv, -3.4, 0.75, z, pl); for (const z of [-1.5, 1.5]) { const p = at(-1.0, 0.75, z, 1, 0, pl); add(box(0.06, 2.1, 0.2), w, 0, 0, 0, p); sp.push(p); } add(box(0.6, 0.4, 0.5), M.steelDark, 0.1, 0.24, 0.7, pl); const mn = at(0.1, 0.25, -0.1, 1, 0, pl); add(new THREE.CapsuleGeometry(0.17, 0.9, 3, 9), C('#3a3f4c'), 0, 0, 0, mn).rotation.z = Math.PI / 2; add(sph(0.2, 12, 9), C('#f8f2e8'), 0.75, 0.16, 0, mn); add(cyl(0.2, 0.22, 0.1, 12), C('#6a5a44'), 0.75, 0.33, 0, mn); pl.rotation.y = -0.62; live(pl, (q, f) => { q.position.set(1.0 * sn(f, 1) + 0.6, 4.7 + 0.45 * sn(f, 2, 0.1), -7 + 0.5 * sn(f, 1, 0.25)); q.rotation.z = 0.06 * sn(f, 2, 0.35) + 0.04; q.rotation.x = 0.07 * sn(f, 1, 0.1); sp.forEach((p, i) => { p.rotation.x = (i ? 1 : -1) * ph(f, 27) * TAU; }); }); for (const [x, z, ry] of [[-7.4, -5.6, 0.25], [-10.6, -7, 0.3]]) { const g = at(x, 0, z, 1.2, ry); add(tbox(3, 1.7, 2.4, 1), M.plank, 0, 0.85, 0, g); const s = new THREE.Shape(); s.moveTo(-1.7, 0); s.lineTo(1.7, 0); s.lineTo(0, 1.0); s.closePath(); add(new THREE.ExtrudeGeometry(s, { depth: 2.7, bevelEnabled: false }), C('#8a7a6a'), 0, 1.7, -1.35, g); add(box(0.9, 1.3, 0.06), M.woodDark, 0, 0.65, 1.22, g, NC); } add(box(9, 0.1, 0.16), w, 4.2, 0.1, -3.6, world); for (let k = 0; k < 6; k++) add(box(0.14, 0.1, 0.8), M.woodDark, 0.4 + k * 1.5, 0.05, -3.6, world, NC); const r = P.rng(7); for (let i = 0; i < 40; i++) { const g = at(-10 + r() * 20, 0, -3.4 + r() * 5); if (Math.abs(g.position.x) < 1.8) g.position.x += 3; for (let k = -2; k < 3; k++) add(cn(0.075, 0.8, 5), C(k % 2 ? '#c8c870' : '#a8b85a'), k * 0.05, 0.32, 0, g, NC).rotation.z = -k * 0.2; live(g, (q, f) => { q.rotation.z = -0.2 + 0.15 * sn(f, 3, i * 0.05); }); } const cm = at(6.6, 0, -2.3, 1.1, -0.5); for (const a of [0, 2.1, 4.2]) { const l = at(0, 1.5, 0, 1, a, cm); add(cyl(0.035, 0.045, 1.6, 6), w, 0.28, -0.75, 0, l).rotation.z = 0.35; } add(box(0.7, 0.65, 0.5), M.woodDark, 0, 1.75, 0, cm); add(cyl(0.16, 0.2, 0.35, 14), M.brass, 0, 1.75, 0.4, cm).rotation.x = Math.PI / 2; birds(7, 7.6, -14, {}); cloudsOf(5, 11, -40); },
  peace() { setStreet(0, 0, { seed: 31, names: ['BAKER', 'BOOKS', 'CAFE', 'FLOWERS'] }); for (const [y, a, b] of [[5.2, -9, -1], [5.4, 1, 9], [4.2, -5, 4.5], [6.6, -7, 7]]) buntingRope(world, [a, y, -3.4], [b, y - 0.3, -3.2], 15, ['#d6282c', '#ffffff', '#2f5fc8', '#f2c14e']); sign([['PEACE!', 1]], 4.6, 1.15, world, 0, 4.75, -3.5, 0, { bg: '#fffaf0', fg: '#c8242c', border: '#2f5fc8' }); confetti(44, ['#ffffff', '#f2c14e', '#e8402f', '#3a8fe0']); for (let i = 0; i < 9; i++) { const g = at(0, 0, 0, 1), c = ['#e8402f', '#f2c14e', '#3a8fe0', '#ffffff'][i % 4]; add(sph(0.34, 16, 12), C(c), 0, 0, 0, g, NC).scale.y = 1.2; add(cyl(0.01, 0.01, 1.1, 4), M.black, 0, -0.9, 0, g, NC); live(g, (q, f) => { const u = ph(f, 1, i / 9); q.position.set(-8 + i * 2 + 0.5 * sn(f, 2, i * 0.2), u * 11 - 0.5, -2.9 + (i % 3) * 0.4); q.rotation.z = 0.15 * sn(f, 3, i * 0.1); }); } const tk = at(6.9, 0, -2.6, 0.95, Math.PI); { const ol = C('#6a7a4a'); add(box(4.2, 0.9, 1.9), ol, 0, 1.0, 0, tk); add(box(1.2, 1.1, 1.9), ol, 1.3, 1.9, 0, tk); add(box(0.08, 0.7, 1.5), glassOf('#bfe0f0'), 1.95, 1.95, 0, tk); for (const a of [-1.4, 1.4]) for (const z of [-0.95, 0.95]) { add(cyl(0.48, 0.48, 0.3, 20), M.black, a, 0.48, z, tk).rotation.x = Math.PI / 2; add(cyl(0.2, 0.2, 0.33, 14), M.steel, a, 0.48, z, tk).rotation.x = Math.PI / 2; } } crowdOf(Array.from({ length: 8 }, (_, i) => [5.9 + (i % 4) * 0.62, 1.35, -2.9 + Math.floor(i / 4) * 0.6]), 4); birds(8, 7.5, -6, { col: '#ffffff' }); dog(-5.4, 0.3, '#c98a4a', 0.55); },
  moon_landing() { starsOn(); add(tbox(200, 0.2, 90, 4), texM(P.plaster(5, 220), 18, 9, '#c3c7d2'), 0, -0.1, -30, world, NC); const gr = C('#b4b8c2'), dk = C('#8f949f'), r = P.rng(4); for (let k = 0; k < 14; k++) { const m = add(sph(7 + r() * 6, 20, 10), C(['#a8acb8', '#b9bdc8', '#9a9eab'][k % 3]), -48 + k * 7.4, -3, -44 - r() * 12, world, NC); m.scale.y = 0.45; } for (const [x, z, s] of [[-5.3, -2.3, 1.0], [5.6, -1.8, 1.1], [-9, -6, 1.8], [2.6, -6.2, 1.2], [9.6, -7, 1.7], [-3.6, -10, 2.2], [7.2, 0.5, 0.7], [-7.4, 0.4, 0.7]]) { add(new THREE.CircleGeometry(s * 0.95, 28), dk, x, 0.02, z, world, NC).rotation.x = -Math.PI / 2; const t = add(new THREE.TorusGeometry(s, s * 0.16, 8, 30), gr, x, 0.02, z, world); t.rotation.x = Math.PI / 2; t.scale.z = 0.7; } for (const [x, z, s] of [[-7.5, -2.9, 1], [8.3, -2.7, 1.2], [3.7, -3.9, 0.7], [-4.3, -5, 0.8]]) mkRock(world, x, z, s, '#a8acb8'); const E = at(-5.4, 11.5, -48, 1.25); add(sph(3.6, 44, 30), toon({ color: '#2f86d8' }, { wear: 0 }), 0, 0, 0, E, NC); for (const [a, b, q, c] of [[0.3, 0.3, 1.7, '#5cb85a'], [-0.7, -0.2, 1.3, '#5cb85a'], [0.5, -0.6, 1.0, '#c9a85a'], [-0.1, 0.9, 1.3, '#f4f8fc'], [0.9, 0, 0.8, '#5cb85a']]) { const m = add(sph(q, 18, 12), C(c), Math.sin(a) * Math.cos(b) * 3.35, Math.sin(b) * 3.35, Math.cos(a) * Math.cos(b) * 3.35, E, NC); m.lookAt(E.position); m.scale.z = 0.22; } for (const y of [0.8, -1.2]) { const c = add(new THREE.TorusGeometry(Math.sqrt(3.72 ** 2 - y * y), 0.14, 6, 50), C('#ffffff'), 0, y, 0, E, NC); c.rotation.x = Math.PI / 2 + 0.1; } halo(world, -5.4, 11.5, -49, 6.4, '#8fd0ff', 0.5); live(E, (q, f) => { q.rotation.y = 0.14 * sn(f, 1); });
    const L = at(4.4, 0, -6.2, 1.25, -0.25), gold = toon({ color: '#e0a83a' }, { gloss: 0.9, metal: 1, wear: 0.4 }), sil = C('#d3d8de'); add(cyl(1.5, 1.5, 1.05, 8), gold, 0, 1.75, 0, L); add(cyl(1.35, 1.45, 0.14, 8), M.black, 0, 2.34, 0, L); for (let k = 0; k < 4; k++) { const a = at(0, 0, 0, 1, k * Math.PI / 2 + Math.PI / 4, L); const q = add(cyl(0.08, 0.08, 2.3, 8), gold, 1.85, 1.05, 0, a); q.rotation.z = 0.5; add(cyl(0.05, 0.05, 1.5, 6), gold, 1.45, 0.95, 0, a).rotation.z = 1.1; add(cyl(0.42, 0.36, 0.12, 16), gold, 2.35, 0.09, 0, a); } add(box(1.9, 1.5, 1.7), sil, 0, 3.15, 0, L); add(cyl(0.72, 0.72, 0.9, 14), sil, 0, 3.2, 1.0, L).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const t = add(cn(0.34, 0.5, 3), M.black, s * 0.5, 3.5, 1.46, L, NC); t.rotation.set(Math.PI / 2, 0, s * 0.3); add(box(0.5, 0.9, 1.1), sil, s * 1.15, 3.1, -0.1, L); } add(box(0.75, 0.85, 0.06), M.steelDark, 0, 2.75, 1.47, L, NC); for (let k = 0; k < 7; k++) add(box(0.7, 0.05, 0.05), sil, 0, 0.35 + k * 0.29, 1.95 - k * 0.07, L, NC); for (const s of [-1, 1]) { const q = add(box(0.05, 2.2, 0.05), sil, s * 0.36, 1.2, 1.75, L, NC); q.rotation.x = -0.24; } const ds = at(0.75, 4.2, 0, 1, 0.6, L); add(new THREE.SphereGeometry(0.5, 20, 8, 0, 6.3, 0, 1.0), two('#eef2f6'), 0, 0.2, 0, ds, NC).rotation.x = Math.PI / 2 + 0.4; live(ds, (q, f) => { q.rotation.y = 0.6 + 0.5 * sn(f, 1); }); add(cyl(0.02, 0.02, 1.2, 5), M.steel, -0.7, 4.4, 0, L); add(cyl(0.035, 0.035, 3.3, 7), M.steel, -3.9, 1.65, -2.4, world); add(cyl(0.025, 0.025, 1.9, 6), M.steel, -3.0, 3.25, -2.4, world).rotation.z = Math.PI / 2; { const [c, g] = mkCanvas(190, 110); for (let k = 0; k < 13; k++) { g.fillStyle = k % 2 ? '#ffffff' : '#c8242c'; g.fillRect(0, k * 8.47, 190, 9); } g.fillStyle = '#2f4a8a'; g.fillRect(0, 0, 78, 59); g.fillStyle = '#fff'; for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { g.beginPath(); g.arc(8 + a * 12.4, 7 + b * 11.2, 2.3, 0, 7); g.fill(); } const m = add(new THREE.PlaneGeometry(1.85, 1.08, 14, 4), toon({ map: ctex(c), side: THREE.DoubleSide }), -2.95, 2.68, -2.38, world), q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.06 * Math.sin(q.getX(i) * 7)); m.geometry.computeVertexNormals(); } const fp = C('#8f949f'); for (let k = 0; k < 20; k++) { const q = add(new THREE.CircleGeometry(0.11, 10), fp, -2.6 + k * 0.3, 0.02, -2.1 - Math.sin(k * 0.5) * 0.25 + (k % 2) * 0.22, world, NC); q.rotation.x = -Math.PI / 2; q.scale.x = 1.7; } const ca = at(0.6, 6.5, -40, 1); add(cyl(0.3, 0.3, 0.8, 12), M.white, 0, 0, 0, ca, NC).rotation.z = Math.PI / 2; add(cn(0.3, 0.5, 12), M.steel, 0.65, 0, 0, ca, NC).rotation.z = -Math.PI / 2; live(ca, (q, f) => { const u = ph(f); q.position.set((u * 2 - 1) * 26, 9.5 + Math.sin(u * Math.PI) * 2, -45); }); },
  berlin_wall() { add(tbox(70, 0.2, 30, 2), texM(P.stone(31, 205, 18, 86, 64, 64), 26, 10, '#7a7a88'), 0, -0.1, -3, world, NC); const [c, g] = mkCanvas(2048, 340), r = P.rng(12); g.fillStyle = '#c9c4ba'; g.fillRect(0, 0, 2048, 340); const col = ['#e8402f', '#f2c14e', '#3a8fe0', '#e85aa0', '#4fb86a', '#8a5ad0', '#ff8a2a', '#2fc0c0']; for (let k = 0; k < 40; k++) { g.fillStyle = col[k % 8]; g.globalAlpha = 0.9; g.beginPath(); const x = r() * 2048, y = 60 + r() * 260, q = 24 + r() * 62; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; g.lineTo(x + Math.cos(a) * q * (1 + 0.3 * Math.sin(i * 2.1 + k)), y + Math.sin(a) * q * (1 + 0.25 * Math.cos(i * 1.7 + k))); } g.fill(); } g.globalAlpha = 1; g.lineJoin = 'round'; g.textBaseline = 'middle'; for (const [t, x, y, s, a, b] of [['FREI', 60, 190, 190, '#ffffff', '#2f4fb0'], ['1989', 560, 170, 200, '#f2c14e', '#26262c'], ['HOPE', 1100, 190, 190, '#ff6ab0', '#26262c'], ['WIR', 1690, 180, 190, '#7ae0ff', '#26262c']]) { g.font = `900 ${s}px Arial Black, Arial`; g.lineWidth = 30; g.strokeStyle = b; g.strokeText(t, x, y); g.fillStyle = a; g.fillText(t, x, y); } for (const [x, y] of [[520, 90], [1060, 270], [1650, 80]]) { g.fillStyle = '#e8402f'; g.beginPath(); g.moveTo(x, y + 40); g.bezierCurveTo(x - 70, y - 20, x - 24, y - 54, x, y - 16); g.bezierCurveTo(x + 24, y - 54, x + 70, y - 20, x, y + 40); g.fill(); } const tx = ctex(c), W0 = 22, pn = 11, H = 3.6, cap = C('#b5b0a6'); for (let k = 0; k < pn; k++) { if (k === 7) continue; const x = -W0 / 2 + (k + 0.5) * W0 / pn, geo = new THREE.PlaneGeometry(W0 / pn - 0.03, H), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / pn); const q = at(x, 0, -4.2, 1); add(box(W0 / pn - 0.03, H, 0.34), C('#bdb8ae'), 0, H / 2, -0.18, q); add(geo, toon({ map: tx }, { wear: 0.5 }), 0, H / 2, 0.005, q, NC); add(cyl(0.3, 0.3, W0 / pn, 14), cap, 0, H + 0.1, -0.18, q).rotation.z = Math.PI / 2; if (k === 3) live(q, (w, f) => { w.rotation.x = 0.035 * sn(f, 5) * (0.5 + 0.5 * sn(f, 1)); }); } for (let k = 0; k < 16; k++) mkRock(world, 3.1 + r() * 2.2, -3.4 + r() * 1.1, 0.35 + r() * 0.5, '#c4bfb4'); for (const [x, y, rz] of [[3.3, 1.5, 0.5], [4.9, 1.2, -0.4], [4.1, 0.9, 0.2]]) add(cyl(0.02, 0.02, 2.2, 5), M.iron, x, y, -4.3, world, NC).rotation.z = rz; for (const [x, h, w] of [[-12, 8, 5], [-6.5, 6.5, 4.5], [-1, 9, 5], [4.6, 7, 4.6], [10, 9, 5.4]]) { add(box(w, h, 4), C('#4a4a68'), x, h / 2, -15, world, NC); for (let a = 0; a < 4; a++) for (let b = 1; b < h / 1.5; b++) add(box(0.5, 0.75, 0.06), (a * 3 + b * 5 + Math.round(x)) % 3 ? lit('#ffd27a', 1) : C('#33334c'), x - w * 0.36 + a * w * 0.24, b * 1.4 + 0.2, -12.95, world, NC); } const gt = at(-1.6, 0, -24, 1); for (let k = 0; k < 6; k++) add(cyl(0.5, 0.56, 7, 14), C('#d8c090'), -5 + k * 2, 3.5, 0, gt, NC); add(box(12, 1.8, 2), C('#d8c090'), 0, 7.9, 0, gt, NC); add(box(5, 0.9, 1.6), C('#d8c090'), 0, 9.2, 0, gt, NC); add(box(1.6, 1.1, 0.8), C('#4f9a8a'), 0, 10.1, 0, gt, NC); for (const x of [-9, 9]) { add(cyl(0.1, 0.14, 7.4, 8), M.steelDark, x, 3.7, -5.6, world); add(box(1.1, 0.5, 0.4), lit('#fffbe0', 2), x, 7.4, -5.4, world, NC); halo(world, x, 7.4, -5.2, 1.6, '#fff6d0', 0.9); lightShaft(world, [x, 7.3, -5.3], [x * 0.35, 0, -1.4], 0.3, 1.6, '#fff2c8', 0.05); } for (const [x, y, c2, o] of [[-7, 9.5, '#ffd24a', 0], [-1.5, 11.3, '#ff6a8a', 0.3], [6.2, 10, '#7ad8ff', 0.6], [10.5, 11.6, '#9aff9a', 0.85]]) for (let k = 0; k < 16; k++) { const s = add(sph(0.14, 7, 5), new THREE.MeshBasicMaterial({ color: c2, toneMapped: false, fog: false }), 0, 0, 0, world, NC), a = k / 16 * TAU, R = 2.1 + (k % 2) * 0.8; s.userData.ndSkip = true; live(s, (q, f) => { const u = ph(f, 2, o) * 1.5, e = 1 - (1 - Math.min(1, u)) ** 3; q.visible = u < 1; q.position.set(x + Math.cos(a) * R * e, y + Math.sin(a) * R * e - u * u * 0.8, -20); q.scale.setScalar(1.3 * (1 - u * 0.8)); }); } confetti(26); starsOn(); },
  today() { add(tbox(90, 0.2, 7, 2), texM(P.stone(31, 205, 18, 86, 64, 64), 40, 3, '#d8d4cc'), 0, -0.1, 0.6, world, NC); add(box(90, 0.14, 7), C('#5a6070'), 0, -0.1, -6.2, world, NC); for (let k = -9; k <= 9; k++) add(box(1.5, 0.02, 0.14), M.white, k * 3.4, 0.0, -6.2, world, NC); add(tbox(90, 0.2, 5, 2), texM(P.stone(31, 205, 18, 86, 64, 64), 40, 2, '#d8d4cc'), 0, -0.06, -12.1, world, NC); const r = P.rng(15), gls = ['#7ac4ea', '#f0c8a0', '#5a90d0', '#8fd8c8', '#c8b0e8']; for (let i = 0; i < 13; i++) { const w = 3.2 + r() * 1.4, h = 7 + ((i * 53) % 9) * 1.05, x = -21 + i * 3.6, z = -16 - (i % 2) * 5, m = toon({ color: gls[i % 5] }, { gloss: 0.9, wear: 0.2 }); add(box(w, h, 3.4), m, x, h / 2, z, world, NC); for (let y = 1.4; y < h; y += 1.05) add(box(w + 0.06, 0.1, 3.46), C('#f4f8fb'), x, y, z, world, NC); for (let k = -1; k <= 1; k++) add(box(0.09, h, 3.5), C('#f4f8fb'), x + k * w * 0.33, h / 2, z, world, NC); add(box(w * 0.5, 0.6, 1.6), M.steel, x, h + 0.3, z, world, NC); if (i % 3 === 0) { add(cyl(0.05, 0.07, 2.4, 6), M.steelDark, x, h + 1.7, z, world, NC); const q = add(sph(0.13, 8, 6), lit('#ff3a2a', 2), x, h + 2.9, z, world, NC); live(q, (s, f) => { s.scale.setScalar(sn(f, 5, i * 0.1) > 0 ? 1.3 : 0.5); }); } if (i % 4 === 1) for (let k = 0; k < 5; k++) mkBush(at(x - w * 0.4 + k * w * 0.2, h, z + 1.3), 0, 0, 0.8); } const scr = at(-6.4, 4.3, -10.4, 1); add(box(4.2, 2.7, 0.3), M.black, 0, 0, 0, scr); { const [c, g] = mkCanvas(640, 400), m = add(new THREE.PlaneGeometry(3.9, 2.4), new THREE.MeshBasicMaterial({ map: ctex(c), toneMapped: false }), 0, 0, 0.17, scr, NC); live(m, (q, f) => { const u = ph(f); const gr = g.createLinearGradient(0, 0, 640, 400); gr.addColorStop(0, '#5a2fd0'); gr.addColorStop(1, '#ff5a8a'); g.fillStyle = gr; g.fillRect(0, 0, 640, 400); g.fillStyle = '#2f9ae0'; g.beginPath(); g.arc(320, 200, 140, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(320, 200, 140, 0, 7); g.clip(); g.fillStyle = '#6fd06a'; for (let k = 0; k < 7; k++) for (const o of [0, 560]) { g.beginPath(); g.ellipse(((k * 97 + u * 560) % 560) - 40 + o - 280, 120 + (k * 61) % 170, 56, 34, k, 0, 7); g.fill(); } g.restore(); g.lineWidth = 12; g.strokeStyle = '#fff'; g.beginPath(); g.arc(320, 200, 140, 0, 7); g.stroke(); for (let k = 0; k < 5; k++) { const a = TAU * (u * 2 + k / 5); g.fillStyle = '#ffe440'; g.beginPath(); g.arc(320 + Math.cos(a) * 215, 200 + Math.sin(a) * 62, 15, 0, 7); g.fill(); } q.material.map.needsUpdate = true; }); } for (const x of [-7.7, -5.1]) add(cyl(0.1, 0.12, 3, 8), M.steelDark, x, 1.5, -10.5, world);
    const ev = (z, d, col, off, bus) => { const g = at(0, 0, z, 1, d > 0 ? 0 : Math.PI), m = lac(col, 0.7), gs = glassOf('#26323f'), L = bus ? 6.4 : 3.5; if (bus) { add(box(L, 2.3, 1.7), m, 0, 1.5, 0, g); add(box(L - 0.5, 0.95, 1.76), gs, 0.1, 1.95, 0, g, NC); for (let k = 0; k < 6; k++) add(box(0.08, 0.95, 1.8), m, -2.5 + k, 1.95, 0, g, NC); } else { add(box(L, 0.66, 1.6), m, 0, 0.62, 0, g); const s = new THREE.Shape(); s.moveTo(-1.45, 0); s.quadraticCurveTo(-0.9, 0.72, -0.1, 0.72); s.quadraticCurveTo(0.7, 0.7, 1.2, 0); s.closePath(); add(new THREE.ExtrudeGeometry(s, { depth: 1.36, bevelEnabled: false }), gs, 0, 0.93, -0.68, g); } const W4 = []; for (const a of [-L * 0.32, L * 0.32]) for (const k of [-1, 1]) { const w = at(a, 0.36, k * 0.78, 1, 0, g); add(cyl(0.36, 0.36, 0.22, 20), M.black, 0, 0, 0, w).rotation.x = Math.PI / 2; add(box(0.42, 0.1, 0.25), M.steel, 0, 0, 0, w, NC); add(box(0.1, 0.42, 0.25), M.steel, 0, 0, 0, w, NC); W4.push(w); } for (const k of [-0.55, 0.55]) add(sph(0.11, 8, 6), lit('#fff6c8', 2), L / 2, 0.72, k, g, NC); live(g, (q, f) => { const u = ph(f, 1, off); q.position.x = d * (u * 2 - 1) * 19; W4.forEach((w) => { w.rotation.z = -u * TAU * 17; }); }); }; ev(-5.0, 1, '#e8402f', 0.1); ev(-5.0, 1, '#3a8fe0', 0.6); ev(-7.5, -1, '#f2c14e', 0.3); ev(-7.5, -1, '#4fb86a', 0.8, 1); for (const [x, s] of [[-9.8, 1.2], [-2.9, 1.0], [3.8, 1.15], [9.6, 1.2]]) { add(box(1.3, 0.4, 1.3), M.white, x, 0.2, -2.6, world); mkTree(at(x, 0.3, -2.6), 0, 0, s, '#4fa850'); } for (const [x, y, z, o] of [[-3.6, 6.0, -4, 0], [5.2, 7.0, -6, 0.4]]) { const g = at(x, y, z, 1), R = []; add(box(0.62, 0.2, 0.42), M.white, 0, 0, 0, g); add(sph(0.11, 10, 8), M.black, 0.2, -0.16, 0.1, g); for (const a of [-1, 1]) for (const b of [-1, 1]) { add(cyl(0.025, 0.025, 0.66, 5), M.black, a * 0.38, 0.04, b * 0.26, g, NC).rotation.z = Math.PI / 2; const p = at(a * 0.66, 0.14, b * 0.3, 1, 0, g); add(box(0.68, 0.02, 0.07), M.steelDark, 0, 0, 0, p, NC); R.push(p); } add(box(0.44, 0.42, 0.4), C('#d9a866'), 0, -0.52, 0, g); live(g, (q, f) => { q.position.set(x + 2.3 * sn(f, 1, o), y + 0.3 * sn(f, 2, o), z); q.rotation.z = -0.14 * sn(f, 1, o + 0.25); R.forEach((p, i) => { p.rotation.y = ph(f, 19 + i) * TAU; }); }); } const jet = at(0, 14, -44, 1.5); add(new THREE.CapsuleGeometry(0.34, 3, 4, 12), M.white, 0, 0, 0, jet, NC).rotation.z = Math.PI / 2; add(box(0.8, 0.07, 4), M.white, 0, 0, 0, jet, NC); add(cn(0.4, 0.9, 3), C('#e8402f'), -1.7, 0.5, 0, jet, NC); live(jet, (q, f) => { const u = ph(f, 1, 0.2); q.position.set((u * 2 - 1) * 34, 15 + u * 3, -44); q.rotation.z = 0.1; }); cloudsOf(5, 13, -40); birds(4, 8.2, -10, {}); dog(6.6, 0.3, '#f3ead6', 0.55, Math.PI); },
});
// ---------- the newsroom of docs/presskit.html: a rotary press that runs, newspapers on the belt, reporters with flash cameras ----------
const frontPage = (w = 256, h = 340) => { const [c, g] = mkCanvas(w, h), k = w / 256; g.scale(k, k); g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#1d1712'; g.textAlign = 'center'; g.font = '900 33px Georgia'; g.fillText('CHRONICLES', 128, 38); g.fillRect(14, 48, 228, 4); g.font = '900 40px Georgia'; g.fillText('TRUE!', 128, 92); g.fillStyle = '#8a8070'; g.fillRect(18, 108, 130, 104); g.fillStyle = '#f5f0e6'; g.beginPath(); g.arc(83, 150, 26, 0, 7); g.fill(); g.fillStyle = '#4a4238'; g.fillRect(64, 176, 38, 36); g.fillStyle = '#6a6256'; for (let y = 112; y < 212; y += 11) g.fillRect(158, y, 80 - (y * 7) % 23, 5); for (let y = 226; y < 326; y += 11) for (const x of [18, 96, 174]) g.fillRect(x, y, 64 - (y * 5 + x) % 17, 5); return ctex(c); };
Object.assign(SETS, {
  press_room() {
    add(tbox(44, 0.2, 26, 2), M.plank, 0, -0.1, -2, world, NC); const br = texM(P.stone(33, 12, 48, 48, 96, 40), 9, 3, '#e8b894'); add(tbox(44, 11, 0.3, 2), br, 0, 5.4, -12, world, NC);
    for (const x of [-13.5, -7.2, 0, 7.2, 13.5]) { add(box(3.5, 5.6, 0.2), M.cream, x, 6.2, -11.8, world, NC); add(box(3.1, 5.2, 0.24), new THREE.MeshBasicMaterial({ color: '#ffe7b0', toneMapped: false }), x, 6.2, -11.78, world, NC); for (let k = -1; k < 2; k++) add(box(0.09, 5.2, 0.3), M.steelDark, x + k * 0.78, 6.2, -11.74, world, NC); for (let k = -2; k < 3; k++) add(box(3.1, 0.09, 0.3), M.steelDark, x, 6.2 + k * 0.9, -11.74, world, NC); lightShaft(world, [x + 1, 8.4, -11], [x - 2.2, 0, -5], 0.9, 2.2, '#ffe9b8', 0.09); }
    for (let k = -3; k <= 3; k++) { add(box(0.3, 0.5, 22), M.steelDark, k * 5.2, 10.3, -2, world, NC); } for (const y of [9.6]) add(cyl(0.16, 0.16, 44, 10), M.brass, 0, y, -11, world, NC).rotation.z = Math.PI / 2;
    // the press: big wheels between two green cheeks, the paper runs over them
    const gr = lac('#2f7a5f', 0.5), dk = lac('#1f5644', 0.5), G = at(0, 0, -8.2, 1), R = [[-7.2, 2.2, 1.25, 1], [-4.5, 3.6, 1.05, -1], [-1.9, 2.3, 1.25, 1], [1.9, 2.3, 1.25, -1], [4.5, 3.6, 1.05, 1], [7.2, 2.2, 1.25, -1]], pg = toon({ map: frontPage() }), roll = C('#f7efd9');
    add(box(17.6, 0.8, 3), dk, 0, 0.4, 0, G); add(box(17.6, 0.22, 3.2), M.brass, 0, 0.86, 0, G); for (const x of [-8.7, -3.2, 0, 3.2, 8.7]) { add(box(0.5, 4.6, 2.4), gr, x, 2.6, -0.5, G); add(box(0.8, 0.4, 2.7), dk, x, 5.0, -0.5, G); } add(box(18, 0.5, 2.2), gr, 0, 5.3, -0.5, G);
    for (const [x, y, r, d] of R) { const w = at(x, y, 0.55, 1, 0, G), rl = add(cyl(r * 0.86, r * 0.86, 1.3, 30), roll, 0, 0, -0.2, w); rl.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(r, 0.13, 8, 36), M.brass, 0, 0, 0.55, w); for (let k = 0; k < 6; k++) add(box(0.13, r * 1.9, 0.1), M.brass, 0, 0, 0.55, w).rotation.z = k * Math.PI / 6; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; add(box(0.2, 0.2, 0.2), M.brass, Math.cos(a) * (r + 0.13), Math.sin(a) * (r + 0.13), 0.55, w, NC).rotation.z = a; } add(sph(0.24, 14, 10), C('#d8343a'), 0, 0, 0.66, w); live(w, (q, f) => { q.rotation.z = -d * ph(f, 3) * TAU; }); }
    sign([['THE CHRONICLES', 1]], 6.6, 0.95, G, 0, 6.15, 0.3, 0, { bg: '#140b04', fg: '#ffe440', border: '#d9a441' }); for (const [x, c] of [[-6.6, '#ff5a3a'], [6.6, '#7aff9a']]) { const l = add(sph(0.2, 12, 9), lit(c, 2), x, 5.75, 0.5, G, NC); live(l, (q, f) => { q.scale.setScalar(sn(f, 5, x > 0 ? 0.5 : 0) > 0 ? 1.25 : 0.6); }); }
    // the belt with the newspapers
    add(box(24, 0.16, 1.5), C('#3a3a42'), 0, 1.0, -5.7, world); for (let k = -11; k <= 11; k++) add(cyl(0.13, 0.13, 1.6, 10), M.steel, k * 1.05, 0.86, -5.7, world, NC).rotation.x = Math.PI / 2; for (const x of [-9, -3, 3, 9]) for (const z of [-0.6, 0.6]) add(box(0.14, 0.9, 0.14), M.steelDark, x, 0.45, -5.7 + z, world, NC);
    for (let i = 0; i < 12; i++) { const g = at(0, 1.13, -5.7), p = add(box(1.0, 0.09, 1.3), pg, 0, 0, 0, g); g.rotation.y = 0.12 * Math.sin(i * 2); g.rotation.x = 0.1; live(g, (q, f) => { const u = (ph(f, 1) * 3 + i) % 12 / 12; q.position.x = -12 + u * 24; }); }
    // pages that fly out of the top
    flyPaper(16, toon({ map: frontPage(128, 170), side: THREE.DoubleSide }), -9, 9, 8, -5.5, 0.62, 0.8);
    const pile = (x, z, n, ry = 0, s = 1) => { const g = at(x, 0, z, s, ry); for (let k = 0; k < n; k++) add(box(1.0, 0.16, 1.3), k % 4 === 3 ? C('#d9c49a') : roll, Math.sin(k * 2.3) * 0.04, 0.08 + k * 0.17, 0, g).rotation.y = Math.sin(k * 1.7) * 0.06; const t = add(box(0.98, 0.05, 1.28), pg, 0, n * 0.17 + 0.03, 0, g); add(box(0.05, n * 0.17 + 0.07, 1.34), M.woodDark, 0, n * 0.085 + 0.03, 0, g, NC); return t; }; pile(-9.4, -2.6, 9, 0.3); pile(-8.1, -1.8, 5, -0.2); pile(9.5, -2.7, 10, -0.3); pile(8.0, -1.6, 4, 0.25);
    // desks with typewriters
    for (const s of [-1, 1]) { const g = at(s * 5.7, 0, -2.9, 1.15, -s * 0.2); mkTable(g, 0, 0, 2.3, 1.0); const t = at(-0.3 * s, 0.8, 0, 1, 0, g); add(box(0.72, 0.22, 0.5), M.black, 0, 0.11, 0, t); add(box(0.66, 0.16, 0.2), M.steelDark, 0, 0.28, -0.12, t); const cr = at(0, 0.4, -0.14, 1, 0, t); add(cyl(0.07, 0.07, 0.84, 12), M.black, 0, 0, 0, cr).rotation.z = Math.PI / 2; add(box(0.5, 0.5, 0.02), roll, 0, 0.26, -0.02, cr); live(cr, (q, f) => { q.position.x = -0.16 + 0.32 * ((ph(f, 5) * 1) % 1); }); for (let a = 0; a < 3; a++) for (let b = 0; b < 7; b++) add(cyl(0.03, 0.03, 0.03, 8), M.cream, -0.24 + b * 0.08, 0.23 - a * 0.02, 0.08 + a * 0.08, t, NC); mkPapers(g, 0.75 * s, 0.82, 0, 8); mkLamp(g, 0.95 * s, 0.8, -0.3); halo(g, 0.95 * s, 1.3, -0.1, 0.7, '#ffd88a', 0.5); }
    for (const x of [-10.5, -3.6, 3.6, 10.5]) { const g = at(x, 7.4, -4.4, 1); add(cyl(0.025, 0.025, 3, 5), M.black, 0, 1.6, 0, g, NC); add(cn(0.8, 0.55, 20), lac('#2f7a5f', 0.5), 0, 0.1, 0, g); add(sph(0.22, 12, 9), lit('#fff3c0', 2), 0, -0.2, 0, g, NC); halo(g, 0, -0.25, 0.2, 1.5, '#ffe0a0', 0.5); live(g, (q, f) => { q.rotation.z = 0.05 * sn(f, 1, x * 0.1); }); }
    // flash cameras
    for (const [x, z, o, ry] of [[-3.4, -1.1, 0, 0.5], [3.5, -1.0, 0.37, -0.5], [-7.0, -0.1, 0.61, 0.6], [7.0, 0.0, 0.83, -0.6]]) { const g = at(x, 0, z, 1, ry); for (const a of [0, 2.1, 4.2]) { const l = at(0, 1.3, 0, 1, a, g); add(cyl(0.03, 0.04, 1.4, 6), M.wood, 0.24, -0.65, 0, l).rotation.z = 0.34; } add(box(0.6, 0.55, 0.4), M.black, 0, 1.55, 0, g); add(cyl(0.15, 0.19, 0.4, 14), M.brass, 0, 1.55, 0.36, g).rotation.x = Math.PI / 2; add(cyl(0.02, 0.02, 0.5, 5), M.steel, 0.4, 1.9, 0, g); add(cn(0.24, 0.16, 18), M.steel, 0.4, 2.15, 0.06, g).rotation.x = -Math.PI / 2; const h = halo(world, x + 0.3, 2.2, z + 0.5, 2.3, '#ffffff', 1); live(h, (q, f) => { const u = ph(f, 3, o); q.scale.setScalar(u < 0.07 ? 0.25 + u * 12 : Math.max(0.001, 1.1 * (1 - (u - 0.07) * 9))); }); }
  },
});
SETS[WK]();
﻿// ---------- cards ----------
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
// ---------- per-frame world state ----------
function worldState(W, f) { waterU.t.value = f / 30; runAnims(W, f); }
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
const TEMPO = 1.0;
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
// ---------- scene check: things passing through each other, heads hidden, the subject hidden (tools/scene_check.mjs drives it) ----------
// window.checkFrame(F) -> [{type, a, b, at}] for output frame F. Types:
//   clash   a prop passes through another (a moving object at F, or a small static prop anywhere on screen)
//   cut     a solid crosses an actor's head (a sail through a face)
//   hidden  more than 35% of an actor's head is covered by a solid in front of it while the head is in frame
//   subject the camera's look point (what the shot is about) is behind a solid
// Opt out: actor extra {check: false} (a deliberate peek), mesh.userData.noCheck (effects), story export CHECK_OK = ['shot id'] (a wipe past a wall).
const CK = { s: new THREE.Sphere(), rc: new THREE.Raycaster(), v: new THREE.Vector3(), d: new THREE.Vector3(), box: new THREE.Box3(), tmp: document.createElement('canvas') };
CK.tmp.width = 15; CK.tmp.height = 25; CK.g = CK.tmp.getContext('2d', { willReadFrequently: true });
const ownerOf = (m) => { let o = m; while (o.parent && o.parent !== world && o.parent !== scene && !o.parent.userData.set) o = o.parent; return o; };
const objName = (() => { const back = new Map(); return (m) => { if (!back.size) for (const [k, o] of Object.entries(OBJ)) back.set(o, k);
  for (let p = m; p; p = p.parent) if (back.has(p)) return back.get(p);
  const o = ownerOf(m); CK.box.setFromObject(o); const c = CK.box.getCenter(CK.v);
  return `${m.name || m.geometry.type.replace('Geometry', '').toLowerCase()}@${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)}`; }; })();
const cardSet = new Set();
/** solid, visible, opaque meshes: what can block or be passed through */
const solids = () => { cards.forEach((c) => { cardSet.add(c.mesh); cardSet.add(c.blob); }); const out = [];
  scene.traverseVisible((o) => { if (!o.isMesh || cardSet.has(o) || o.userData.ndSkip || o === sky || o.userData.sky || o.isInstancedMesh || o.userData.noCheck || o.material === waterMat) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); CK.s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
    if (CK.s.center.distanceTo(camera.position) - CK.s.radius > 40) return;
    const mt = Array.isArray(o.material) ? o.material[0] : o.material; if (mt.transparent && (mt.opacity ?? 1) < 0.6) return; if (mt.depthWrite === false) return;
    out.push(o); });
  return out; };
const withDoubleSide = (list, fn) => { const saved = new Map(); for (const m of list) for (const mt of [].concat(m.material)) if (!saved.has(mt)) { saved.set(mt, mt.side); mt.side = THREE.DoubleSide; }
  try { return fn(); } finally { for (const [mt, s] of saved) mt.side = s; } };
const bbOf = (m) => { const b = m.userData.ckBox || (m.userData.ckBox = new THREE.Box3()); return b.setFromObject(m); };
/** is point p inside closed mesh m by more than tol (odd crossings up and down, nearest wall farther than tol) */
const DIRS = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
const inside = (p, m, tol = 0.02) => { for (const [k, dv] of DIRS.entries()) { CK.rc.set(p, CK.d.set(...dv)); CK.rc.far = 50; const h = CK.rc.intersectObject(m, false);
  if ((k < 2 && h.length % 2 === 0) || (h.length && h[0].distance < tol) || (k < 2 && !h.length)) return false; } return true; };   // odd crossings up and down, every wall farther than tol
const vertsOf = (m, max = 40) => { const pos = m.geometry.attributes.position, n = pos.count, st = Math.max(1, Math.floor(n / max)), out = [];
  for (let i = 0; i < n; i += st) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)); return out; };
/** meshes of owner A that are inside some mesh of another owner: [{a, b, at}] */
// movers: at least 2 vertices more than 5 cm inside another owner's mesh; static props: their centre inside (parts glued on a surface are fine)
const clashOf = (meshes, S, centre = false) => { const hits = [];
  for (const m of meshes) { const oa = ownerOf(m), pts = centre ? [bbOf(m).getCenter(new THREE.Vector3())] : vertsOf(m), need = centre ? 1 : 2, tol = centre ? 0.02 : 0.05;
    for (const n of S) { if (n === m || ownerOf(n) === oa || !bbOf(n).intersectsBox(bbOf(m))) continue; let k = 0, at = null;
      if (centre) { const z = bbOf(n).getSize(CK.v); if (Math.max(z.x, z.y, z.z) < 0.6) continue; }   // two small parts of one piece of furniture: built that way
      for (const p of pts) if (bbOf(n).containsPoint(p) && inside(p, n, tol)) { k++; at = p; if (k >= need) break; }
      if (k >= need) { hits.push({ a: objName(m), b: objName(n), at: at.toArray().map((x) => +x.toFixed(2)) }); break; } } }
  return hits; };
let STATIC = null;   // small static props inside something else, found once
const staticClashes = (S) => { if (STATIC) return STATIC; const moving = new Set(); for (const o of Object.values(OBJ)) o.traverse((x) => moving.add(x));
  const small = S.filter((m) => !moving.has(m) && !ANIM_MOVED.has(ownerOf(m)) && (() => { const s = bbOf(m).getSize(CK.v); return Math.max(s.x, s.y, s.z) < 0.6; })());
  const seen = new Set(); STATIC = clashOf(small, S, true).filter((h) => !seen.has(h.a + h.b) && seen.add(h.a + h.b)); return STATIC; };
const ANIM_MOVED = new Set();
const onScreen = (p, margin = 0.95) => { CK.v.copy(p).project(camera); return CK.v.z < 1 && Math.abs(CK.v.x) < margin && Math.abs(CK.v.y) < margin; };
const clearView = (p, S, slack = 0.05) => { const d = camera.position.distanceTo(p); CK.rc.set(camera.position, CK.d.copy(p).sub(camera.position).normalize()); CK.rc.far = d - slack;
  const h = CK.rc.intersectObjects(S, false); return h.length ? h[0].object : null; };
/** head sample points of an actor card in world space: grid over the top 38% of the drawn silhouette */
const bodyPts = (c) => { if (c.ckBKey !== c.key) { CK.g.clearRect(0, 0, 15, 25); CK.g.drawImage(c.c, 0, 0, 15, 25); const a = CK.g.getImageData(0, 0, 15, 25).data, pts = []; let top = 25, bot = 0;
    for (let y = 0; y < 25; y++) for (let x = 0; x < 15; x++) if (a[(y * 15 + x) * 4 + 3] > 128) { top = Math.min(top, y); bot = Math.max(bot, y); }
    const lim = top + (bot - top) * 0.8; for (let y = top; y <= lim; y++) for (let x = 0; x < 15; x++) if (a[(y * 15 + x) * 4 + 3] > 128) pts.push([x, y]); c.ckBKey = c.key; c.ckBPts = pts; }
  return c.ckBPts.map(([x, y]) => ({ x, y, p: new THREE.Vector3(((x + 0.5) / 15 - 0.5) * CM * 0.6, CM * (1 - (y + 0.5) / 25) - CM * 0.025, 0).applyMatrix4(c.mesh.matrixWorld) })); };
const headPts = (c) => { if (c.ckKey !== c.key) { CK.g.clearRect(0, 0, 15, 25); CK.g.drawImage(c.c, 0, 0, 15, 25); const a = CK.g.getImageData(0, 0, 15, 25).data, pts = [];
    let top = 25, bot = 0; for (let y = 0; y < 25; y++) for (let x = 0; x < 15; x++) if (a[(y * 15 + x) * 4 + 3] > 128) { top = Math.min(top, y); bot = Math.max(bot, y); }
    const lim = top + (bot - top) * 0.38; for (let y = top; y <= lim; y++) for (let x = 0; x < 15; x++) if (a[(y * 15 + x) * 4 + 3] > 128) pts.push([x, y]);
    c.ckKey = c.key; c.ckPts = pts; }
  return c.ckPts.map(([x, y]) => ({ x, y, p: new THREE.Vector3(((x + 0.5) / 15 - 0.5) * CM * 0.6, CM * (1 - (y + 0.5) / 25) - CM * 0.025, 0).applyMatrix4(c.mesh.matrixWorld) })); };

window.checkFrame = (F) => {
  const f = F * TEMPO, C = camO(F); stage(F, C); camera.fov = C.fov; camera.updateProjectionMatrix();
  const S = solids(), out = [], W_ = worldAt(f);
  return withDoubleSide(S, () => {
    // 1. props through props: what moves this frame (a whole set that tilts or sinks moves as one piece: its own parts are not compared), plus small static props seen on screen
    const movers = []; for (const k of Object.keys(W_.obj || {})) { const o = OBJ[k]; if (o && shown(o) && !o.userData.set) o.traverse((x) => { if (x.isMesh && S.includes(x)) movers.push(x); }); }
    for (const c of CLOTH) if (shown(c.m) && S.includes(c.m)) movers.push(c.m);                                   // sails and flags move: check them every frame
    for (const h of clashOf(movers, S)) out.push({ type: 'clash', ...h });
    const cl = CLOTH.map((c) => c.m).filter((m) => shown(m) && S.includes(m));                                     // ropes must not cut through cloth
    for (const R of ROPES) { if (!R.pts || !shown(R.m)) continue; let hit = null;
      for (let i = 0; i < R.pts.length - 1 && !hit; i++) { const a = R.pts[i], b = R.pts[i + 1], L = a.distanceTo(b); CK.rc.set(a, CK.d.copy(b).sub(a).normalize()); CK.rc.far = L;
        const h = CK.rc.intersectObjects(cl, false).filter((x) => x.point.distanceTo(R.pts[0]) > 0.08 && x.point.distanceTo(R.pts[R.pts.length - 1]) > 0.08);   // tied ends may touch
        if (h.length) hit = h[0]; }
      if (hit) out.push({ type: 'clash', a: 'rope', b: objName(hit.object), at: hit.point.toArray().map((x) => +x.toFixed(2)) }); }
    for (const h of staticClashes(S)) { const p = CK.v.fromArray(h.at).clone(); if (onScreen(p) && camera.position.distanceTo(p) < 9 && !clearView(p, S, 0.1)) out.push({ type: 'clash', ...h }); }
    // 2. actors: head cut by a solid, head hidden behind a solid
    const list = [...actorsAt(f, T), ...fxAt(f, T)];
    list.forEach((a, i) => { const c = cards[i]; if (!c || !c.mesh.visible || a.check === false || (a.alpha ?? 1) < 0.5) return;
      const who = a.key.split('{')[0], pts = headPts(c); if (pts.length < 4) return;
      const mid = pts[Math.floor(pts.length / 2)].p; if (!onScreen(mid, 0.92)) return;
      const hpx = (CM * (a.s || 1) * 0.3) / (camera.position.distanceTo(mid) * Math.tan(rx(camera.fov) / 2)) * H; if (hpx < 40) return;
      const bpts = bodyPts(c), grid = new Map(bpts.map((q) => [q.x + ',' + q.y, q.p])); let cutBy = null, cutN = 0;   // a rope or pole through the chest counts too
      for (const q of bpts) for (const [dx, dy] of [[1, 0], [0, 1]]) { const r = grid.get((q.x + dx) + ',' + (q.y + dy)); if (!r) continue;
        const L = q.p.distanceTo(r); CK.rc.set(q.p, CK.d.copy(r).sub(q.p).normalize()); CK.rc.far = L; const h = CK.rc.intersectObjects(S, false);
        if (h.length) { cutN++; cutBy = h[0].object; } }
      if (cutN >= 2) out.push({ type: 'cut', a: who, b: objName(cutBy), at: mid.toArray().map((x) => +x.toFixed(2)) });
      let hid = 0, by = null; const step = Math.max(1, Math.floor(pts.length / 16)), n = Math.ceil(pts.length / step);
      for (let k = 0; k < pts.length; k += step) { const o = clearView(pts[k].p, S, 0.08); if (o) { hid++; by = o; } }
      if (hid / n > 0.35) out.push({ type: 'hidden', a: who, b: objName(by), at: mid.toArray().map((x) => +x.toFixed(2)), share: +(hid / n).toFixed(2) });
    });
    // 2b. on screen: faces on top of each other, a head cut by the frame edge, a shot with a cast but nobody visible
    const heads = []; let anyIn = false; list.forEach((a, i) => { const c = cards[i]; if (!c || !c.mesh.visible || (a.alpha ?? 1) < 0.5) return;
      if (a.check === false) { const hp0 = headPts(c); if (hp0.length) { CK.v.copy(hp0[0].p).project(camera); if (CK.v.z < 1 && Math.abs(CK.v.x) < 0.9 && Math.abs(CK.v.y) < 0.95) anyIn = true; } return; }   // behind bars on purpose: still counts as someone in shot
      const hp = headPts(c); if (hp.length < 4) return;
      let x0 = 9, x1 = -9; for (const q of hp) { CK.v.copy(q.p).project(camera); x0 = Math.min(x0, CK.v.x); x1 = Math.max(x1, CK.v.x); }   // the head's real extent on screen
      const mid = hp.reduce((acc, q) => acc.add(q.p), new THREE.Vector3()).multiplyScalar(1 / hp.length), d = camera.position.distanceTo(mid); CK.v.copy(mid).project(camera); if (CK.v.z > 1) return;
      const r = (CM * (a.s || 1) * 0.14) / (d * Math.tan(rx(camera.fov) / 2)); heads.push({ who: a.key.split('{')[0], x: CK.v.x * camera.aspect, y: CK.v.y, r, d, at: mid, x0, x1 }); });
    for (let i = 0; i < heads.length; i++) for (let j = i + 1; j < heads.length; j++) { const A = heads[i], Bh = heads[j], dd = Math.hypot(A.x - Bh.x, A.y - Bh.y);
      if (dd < (A.r + Bh.r) * 0.55 && Math.abs(A.y) < 1 && Math.abs(Bh.y) < 1 && Math.abs(A.x) < camera.aspect && Math.abs(Bh.x) < camera.aspect) { const back = A.d > Bh.d ? A : Bh, front = back === A ? Bh : A;
        out.push({ type: 'overlap', a: back.who, b: front.who, at: back.at.toArray().map((x) => +x.toFixed(2)) }); } }
    for (const h of heads) { const w = h.x1 - h.x0, vis = (Math.min(1, h.x1) - Math.max(-1, h.x0)) / (w || 1);   // a head that is partly out: 15-70 % of it cut by the frame (a hat brim touching the edge is fine)
      if (w > 0 && vis > 0.3 && vis < 0.85 && Math.abs(h.y) < 0.9) out.push({ type: 'edge', a: h.who, b: 'frame', at: h.at.toArray().map((x) => +x.toFixed(2)) }); }
    if (list.length && !anyIn && !heads.some((h) => Math.abs(h.x) < camera.aspect * 0.9 && Math.abs(h.y) < 0.95) && !(ST.EMPTY_OK || []).includes(shotAt(f).id)) out.push({ type: 'empty', a: shotAt(f).id, b: 'nobody', at: C.pos.map((x) => +x.toFixed(2)) });
    // 3. the subject: the camera's look point must be in sight (a wall or prop between camera and subject is wrong)
    const look = new THREE.Vector3(...C.look), d = camera.position.distanceTo(look); let blk = clearView(look, S, d * 0.3);
    if (blk && bbOf(blk).expandByScalar(0.05).containsPoint(look)) blk = null;   // looking at that very object
    if (blk && (ST.CHECK_OK || []).includes(shotAt(f).id)) blk = null;   // story.js: export const CHECK_OK = ['shot id', ...] for a deliberate wipe past a wall
    if (blk) out.push({ type: 'subject', a: shotAt(f).id, b: objName(blk), at: C.look.map((x) => +x.toFixed(2)) });
    return out;
  });
};
