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
