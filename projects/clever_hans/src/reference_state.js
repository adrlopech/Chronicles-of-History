
// ---------- per-frame world state (everything below is driven by worldAt in story.js) ----------
const sparkMat = M.spark, sparkGeoPool = [];
function setSparks(list) {
  while (sparkG.children.length) { const m = sparkG.children.pop(); m.geometry.dispose(); }
  for (const pts of list) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'catmullrom', 0), pts.length * 3, 0.018, 5, false), sparkMat); m.castShadow = false; sparkG.add(m); }
}
function worldState(W, f) {
  waterU.t.value = f / 30;
  // boat
  boat.visible = !!W.boat;
  if (W.boat) { const b = W.boat; boat.position.set(b.x, b.y, b.z); boat.rotation.set(b.pitch || 0, b.yaw, b.roll || 0); lampA.material = b.lamps ? M.lampRed : lampOff; lampB.material = b.lamps2 ?? b.lamps ? M.lampGreen : lampOff; }
  ripples.forEach((r, i) => { const d = W.ripples && W.ripples[i]; r.visible = !!d; if (d) { r.position.set(d.x, d.y, d.z); r.scale.set(d.s, d.s, d.s); r.material.opacity = d.a; } });
  foam.forEach((m, i) => { const d = W.foam && W.foam[i]; m.visible = !!d; if (d) { m.position.set(d.x, d.y, d.z); m.scale.setScalar(d.s); } });
  waves.forEach((w, i) => { const d = W.waves && W.waves[i]; w.visible = !!d; if (d) { w.position.set(d.x, d.y, d.z); w.scale.setScalar(d.s); w.lookAt(d.tx, d.ty, d.tz); } });
  M.wave.opacity = 0.85;
  ruler.visible = !!W.ruler; if (W.ruler) { ruler.position.set(W.ruler.x, W.ruler.y, W.ruler.z); ruler.rotation.set(0, W.ruler.yaw, 0); }
  // living environment
  flywheel.rotation.x = f * 0.22;
  bulbMats.forEach((m, i) => { m.emissiveIntensity = 0.75 + 0.25 * Math.sin(f * 0.37 + i * 2.1) * Math.sin(f * 0.11 + i); });
  levers[1].rotation.z = W.lever ? -0.7 : 0;
  setSparks(W.sparks || []);
  stamp.visible = W.stamp > 0; if (W.stamp > 0) { const k = W.stamp; stamp.scale.setScalar(k); stamp.rotation.set(0, 0, (1 - Math.min(1, k)) * 0.6); }
  // home
  car.visible = !!W.car; if (W.car) { car.position.set(W.car.x, 0, W.car.z); car.rotation.y = W.car.yaw; wheels.forEach((w) => (w.rotation.y = f * 0.9)); }
  drone.visible = !!W.drone; if (W.drone) { drone.position.set(W.drone.x, W.drone.y, W.drone.z); drone.rotation.set(W.drone.tilt || 0, W.drone.yaw, W.drone.bank || 0); rotors.forEach((r, i) => (r.rotation.y = f * 1.7 + i)); }
  tvScreen.material.map = tvTex[W.channel || 0];
}

