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
