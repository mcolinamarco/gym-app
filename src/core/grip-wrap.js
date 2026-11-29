// A closed hand grip round a cylindrical handle (opt-in, per exercise). Shared rig code is unchanged.
// solveCylinderGrip runs offline (it skins the hand) and closes the hand the way a real one closes:
// the handle lies across the first finger bones, then for each finger the knuckle, middle and end joints
// flex in turn until that part of the finger touches the handle (in normal ranges: knuckle up to 90°,
// middle up to 110°, end up to 80°). It tries handle placements (how far the knuckles are bent, how far
// along the finger bones, tilt across the palm) and keeps the one that wraps furthest round the handle
// with the palm against it, then turns the thumb over the handle as close as it gets without entering it.
// Returns finger rotations (local to their parent bones) and the handle centre and axis in the hand
// bone's frame; applyGripWrap sets the rotations after rig.apply.
import * as THREE from 'three';

const d2r = Math.PI / 180;
export const GRIP_BONES = ['f11', 'f12', 'f13', ...[2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `f${f}${j}`))];

export function applyGripWrap(rig, s, grip) {
  for (const [n, q] of Object.entries(grip.quats)) rig.bones[rig.bi[n + s]].quaternion.fromArray(q);
  rig.bones[rig.bi['hand' + s]].updateMatrixWorld(true);
}
// marker on the handle axis, parented to the hand bone: local x runs along the handle (index to little
// finger), local y is the palm normal (made square to the handle)
export function gripMarker(rig, s, grip) {
  const ax = new THREE.Vector3().fromArray(grip.axis), pn = new THREE.Vector3().fromArray(grip.palm);
  pn.sub(ax.clone().multiplyScalar(pn.dot(ax))).normalize();
  const o = new THREE.Object3D(); o.position.fromArray(grip.centre);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, pn, new THREE.Vector3().crossVectors(ax, pn)));
  rig.bones[rig.bi['hand' + s]].add(o); return o;
}

// rig: posed with rig.apply(pose, curl, { [s]: true }) (any arm pose). r: handle radius (m).
function segD(p, a, b) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().add(ab.multiplyScalar(t))); }

export function solveCylinderGrip(rig, s, r, { gap = 0.001 } = {}) {
  const bone = n => rig.bones[rig.bi[n]];
  const hb = bone('hand' + s); rig.root.updateMatrixWorld(true);
  const head = n => bone(n).getWorldPosition(new THREE.Vector3());
  const tip = n => { const i = rig.bi[n]; return rig.bones[i].localToWorld(rig.T[i].clone().sub(rig.H[i])); };
  const dirOf = n => tip(n).sub(head(n)).normalize();
  const hq = hb.getWorldQuaternion(new THREE.Quaternion());
  const handDir = () => head('f31' + s).sub(head('hand' + s)).normalize();
  const flexAx = f => rig.fingerAxis(s, f).applyQuaternion(hq).normalize();
  const q = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion();
  const turn = (n, ax, th) => { const b = bone(n); b.updateMatrixWorld(true); b.getWorldQuaternion(wq); b.parent.getWorldQuaternion(pq); q.setFromAxisAngle(ax, th).multiply(wq); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
  const flex = (ref, d, ax) => { const c = new THREE.Vector3().crossVectors(ref, d); return Math.atan2(c.dot(ax), ref.dot(d)); };
  const pos = rig.geo.attributes.position, v = new THREE.Vector3();
  const vset = (names, wmin = 25) => { const ids = new Set(names.map(n => rig.bi[n + s])), o = []; for (let i = 0; i < rig.d.nv; i++) for (let k = 0; k < 4; k++) if (rig.d.sw[i * 4 + k] > wmin && ids.has(rig.d.si[i * 4 + k])) { o.push(i); break; } return o; };
  // hand frame (bind bone rotations are identity, so rest directions are hand-local)
  const inv0 = hb.matrixWorld.clone().invert();
  const k2 = head('f21' + s).applyMatrix4(inv0), k5 = head('f51' + s).applyMatrix4(inv0), km = k2.clone().add(k5).multiplyScalar(0.5);
  const across = k5.clone().sub(k2).normalize(), pn = rig.palmNormal(s).normalize();
  const back = km.clone().normalize().negate(); back.sub(across.clone().multiplyScalar(back.dot(across))).normalize();   // knuckles towards the wrist
  const R = r + gap;
  // distance from skin vertices to the handle line (hand frame), and the angles of the ones touching it
  let lnC, lnA, lnE1, lnE2;
  const setLine = (c, ax) => { lnC = c; lnA = ax; lnE1 = pn.clone().sub(ax.clone().multiplyScalar(pn.dot(ax))).normalize(); lnE2 = new THREE.Vector3().crossVectors(ax, lnE1); };
  const scan = (idx, band, angs) => { hb.updateMatrixWorld(true); const inv = hb.matrixWorld.clone().invert(); let m = 1e9;
    for (const i of idx) { v.fromBufferAttribute(pos, i); rig.mesh.applyBoneTransform(i, v); v.applyMatrix4(rig.mesh.matrixWorld).applyMatrix4(inv).sub(lnC);
      const x = v.dot(lnE1), y = v.dot(lnE2), d = Math.hypot(x, y); if (d < m) m = d; if (angs && d < R + band) angs.push(Math.atan2(y, x)); } return m; };
  const palm = vset(['hand']).filter(i => !vset(['f11', 'f12', 'f13']).includes(i));
  // a joint stops on the skin it mainly moves (blended skin at the joint creases folds in, as it does on a real hand)
  const segs = [2, 3, 4, 5].map(f => [1, 2, 3].map(j => vset([1, 2, 3].filter(k => k >= j).map(k => `f${f}${k}`), 140)));
  const MAX = [90, 110, 80];
  const fist = Object.fromEntries(GRIP_BONES.map(n => [n, bone(n + s).quaternion.clone()]));
  const reset = () => { for (const n of GRIP_BONES) bone(n + s).quaternion.copy(fist[n]); hb.updateMatrixWorld(true); };
  // set one finger joint to a flexion angle (degrees) from the bone before it (the hand for the knuckle)
  const setJoint = (f, j, deg) => { const ax = flexAx(f), n = `f${f}${j}${s}`; for (let it = 0; it < 3; it++) { const ref = j === 1 ? handDir() : dirOf(`f${f}${j - 1}${s}`); turn(n, ax, deg * d2r - flex(ref, dirOf(n), ax)); } };
  const closeTo = (fi, j) => { const f = fi + 2; let a = 0; setJoint(f, j + 1, 0);
    if (scan(segs[fi][j]) < R) return -1;
    while (a + 2 <= MAX[j]) { setJoint(f, j + 1, a + 2); if (scan(segs[fi][j]) < R) { setJoint(f, j + 1, a); return a; } a += 2; }
    return a; };
  const own = segs.map(x => x[0].filter(i => !x[1].includes(i)));
  const wrapOf = idx => { const A = []; scan(idx, 0.003, A); if (A.length < 10) return 0; A.sort((a, b) => a - b); let g = A[0] + 2 * Math.PI - A.at(-1); for (let i = 1; i < A.length; i++) g = Math.max(g, A[i] - A[i - 1]); return 360 - g / d2r; };
  const allSkin = [...new Set([...palm, ...segs.flatMap(x => x[0])])];
  // handle placements: knuckles bent by mA, handle across the first finger bones at 'along' (0 knuckle, 1 middle
  // joint), tilted by th, as close to the finger bones as it fits; then every joint closes onto it
  let best = null;
  for (let mA = 30; mA <= 90; mA += 5) for (let th = -10; th <= 20; th += 10) for (let along = 0.4; along <= 0.7; along += 0.1) {
    reset(); for (let f = 2; f <= 5; f++) { setJoint(f, 3, 0); setJoint(f, 2, 0); setJoint(f, 1, mA); }
    hb.updateMatrixWorld(true); const inv = hb.matrixWorld.clone().invert();
    const h3 = head('f31' + s).applyMatrix4(inv), t3 = head('f32' + s).applyMatrix4(inv), mid = h3.clone().lerp(t3, along);
    const pd = t3.clone().sub(h3).normalize();
    const tilt = across.clone().multiplyScalar(Math.cos(th * d2r)).add(pd.clone().multiplyScalar(Math.sin(th * d2r))).normalize();
    const off = pd.clone().cross(tilt).normalize(); if (off.dot(back) < 0) off.negate();   // from the finger bone towards the wrist side (the volar side once bent)
    let lo = 0, hi = 0.06;
    for (let it = 0; it < 14; it++) { const w = (lo + hi) / 2; setLine(mid.clone().add(off.clone().multiplyScalar(w)), tilt); if (scan(segs.flatMap(x => x[0])) < R || scan(palm) < R) lo = w; else hi = w; }
    setLine(mid.clone().add(off.clone().multiplyScalar(hi)), tilt);
    const joints = []; let ok = true;
    for (let fi = 0; fi < 4 && ok; fi++) {
      const f = fi + 2; let m = mA;   // each knuckle closes onto the handle too
      while (m + 2 <= MAX[0]) { setJoint(f, 1, m + 2); if (scan(own[fi]) < R || scan(segs[fi][1]) < R) { setJoint(f, 1, m); break; } m += 2; }
      const p = closeTo(fi, 1), d = p < 0 ? -1 : closeTo(fi, 2); if (p < 0 || d < 0) ok = false; else joints.push([m, p, d]);
    }
    if (!ok) continue;
    const mm = scan(allSkin), wrap = wrapOf(allSkin), gapPalm = scan(palm) - R;
    if (mm < R - 0.0005) continue;
    const score = wrap - gapPalm * 3000;   // round the handle as far as possible, palm against it (1 mm off = 3 deg)
    if (globalThis.GRIP_DEBUG) console.log(`knuckles ${mA} tilt ${th} at ${along.toFixed(1)} wrap ${wrap.toFixed(0)} palm gap ${(gapPalm * 1000).toFixed(1)} joints ${joints.map(x => x.join('/')).join(' ')}`);
    if (!best || score > best.score) best = { score, m: mm, wrap, th, c: lnC.clone(), ax: lnA.clone(), joints, quats: Object.fromEntries(GRIP_BONES.map(n => [n, bone(n + s).quaternion.clone()])) };
  }
  for (const n of GRIP_BONES) bone(n + s).quaternion.copy(best.quats[n]); hb.updateMatrixWorld(true);
  const centre = best.c, axis = best.ax;
  // thumb: wrapped over the handle from the other side, as far round as it goes. Searched over its own
  // joints (base swing towards the fingers and base bend, middle and end joint bend, within normal ranges),
  // never inside the handle and never inside a finger (finger bones as capsules, radius from their skin).
  setLine(centre, axis);
  const tIdx = vset(['f11', 'f12', 'f13'], 100);
  hb.updateMatrixWorld(true); const invH = hb.matrixWorld.clone().invert();
  const caps = []; for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) {
    const n = `f${f}${j}${s}`, a = head(n).applyMatrix4(invH), b = tip(n).applyMatrix4(invH), ds = [];
    for (const i of vset([`f${f}${j}`], 140)) { v.fromBufferAttribute(pos, i); rig.mesh.applyBoneTransform(i, v); v.applyMatrix4(rig.mesh.matrixWorld).applyMatrix4(invH); ds.push(segD(v, a, b)); }
    ds.sort((x, y) => x - y); caps.push({ a, b, r: ds[Math.floor(ds.length * 0.25)] });
  }
  const thumbOk = () => { hb.updateMatrixWorld(true); const inv = hb.matrixWorld.clone().invert();
    for (const i of tIdx) { v.fromBufferAttribute(pos, i); rig.mesh.applyBoneTransform(i, v); v.applyMatrix4(rig.mesh.matrixWorld).applyMatrix4(inv); for (const c of caps) if (segD(v, c.a, c.b) < c.r) return false; } return true; };
  const tq = ['f11', 'f12', 'f13'].map(n => bone(n + s).quaternion.clone());
  const pAx = () => rig.palmNormal(s).applyQuaternion(hq).normalize();
  const jAx = n => rig.fingerAxis(s, 1).applyQuaternion(bone(n).parent.getWorldQuaternion(new THREE.Quaternion())).normalize();
  // Target shape (/mnt/project-files/two-leg-rdl-video/GRIP-TARGET.md): thumb opposed, wrapping the handle from the
  // far side; its knuckle (f12) bent ~30 deg and end joint (f13) ~30-40 deg, both towards the fingers, never past
  // straight; the tip resting on the middle segments of the index and middle fingers.
  const mid = n => head(n).add(tip(n)).multiplyScalar(0.5);
  const target = mid(`f22${s}`).add(mid(`f32${s}`)).multiplyScalar(0.5);
  const bendTo = (n, refN, deg) => { for (let it = 0; it < 4; it++) { const ref = dirOf(refN), ax = new THREE.Vector3().crossVectors(ref, target.clone().sub(head(n))).normalize();
    turn(n, ax, deg * d2r - flex(ref, dirOf(n), ax)); } };
  const setThumb = (sw, bs, mc, ip) => { ['f11', 'f12', 'f13'].forEach((n, k) => bone(n + s).quaternion.copy(tq[k])); hb.updateMatrixWorld(true);
    turn('f11' + s, pAx(), sw); turn('f11' + s, jAx('f11' + s), bs); bendTo('f12' + s, 'f11' + s, mc); bendTo('f13' + s, 'f12' + s, ip); };
  let bt = null;
  for (let sw = -1.2; sw <= 1.2 + 1e-9; sw += 0.1) for (let bs = -0.8; bs <= 0.8 + 1e-9; bs += 0.1)
    for (const mc of [25, 30, 35]) for (const ip of [30, 35, 40]) {
      setThumb(sw, bs, mc, ip);
      const d = scan(tIdx) - R; if (d < 0) continue;
      const tipD = tip(`f13${s}`).distanceTo(target);
      const score = -tipD * 1000 - d * 1500 - Math.abs(mc - 30) * 0.05 - Math.abs(ip - 35) * 0.05;   // tip onto the fingers, pad against the handle
      if (bt && score <= bt.score) continue;
      if (!thumbOk()) continue;
      bt = { score, tipD, d, j: [sw, bs, mc, ip] };
    }
  if (bt) setThumb(...bt.j); else setThumb(0, 0, 0, 0);
  if (globalThis.GRIP_DEBUG) console.log('thumb', bt && { tip: +(bt.tipD * 1000).toFixed(1), gap: +(bt.d * 1000).toFixed(1), joints: bt.j.map(x => +x.toFixed(2)) });
  const quats = {}; for (const n of GRIP_BONES) quats[n] = bone(n + s).quaternion.toArray().map(x => +x.toFixed(5));
  return { thumb: bt && { tipToFingers: +(bt.tipD * 1000).toFixed(1), gap: +(bt.d * 1000).toFixed(1), joints: bt.j.map(x => +x.toFixed(2)) }, quats, centre: centre.toArray().map(x => +x.toFixed(5)), axis: axis.toArray().map(x => +x.toFixed(5)), palm: pn.toArray().map(x => +x.toFixed(5)), tilt: best.th, joints: best.joints, wrap: Math.round(best.wrap) };
}
