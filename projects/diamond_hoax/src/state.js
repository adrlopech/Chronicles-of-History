// ---------- per-frame world state ----------
function worldState(W, f) {
  waterU.t.value = f / 30;
  runAnims(W, f);   // W.obj, W.rings, W.puffs, W.bolts + anim() callbacks (engine/parts/35_sets.js)
}
