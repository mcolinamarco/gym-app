// A back that rounds all the way up, for crunches and leg raises. The shared rig bends the trunk at two joints, both below the
// ribs, so a big curl looks like a fold at the waist under a flat upper back. Here the curl is spread along the whole spine,
// from the top of the pelvis to the base of the neck; the shoulders, arms, neck and head ride on its upper end.
// Turn it on with  prepareRig: rig => spineCurl(rig)  and put the amount in the pose, next to the bones:
//     pose.curl = { x: radians }     turn of the upper chest relative to the pelvis, + = rounded forward, - = arched
//     pose.curl = { x, tw: radians }  tw = turn of the upper chest about the spine relative to the pelvis, + = chest to the left
// so keyframes blend it and every check sees it. Use it instead of turning `spine` and `chest`, which stay unturned.
// The body itself is unchanged, and exercises that don't turn it on are untouched.
//
// Range: people round the thoracic and lumbar spine together by about 85 degrees at most (Neumann, Kinesiology of the
// Musculoskeletal System, 2010); CURL_MAX stays well inside that.
import * as THREE from 'three';
// Turning: the thoracic and lumbar spine together turn about 40 degrees each way seated (Neumann: thoracic 30 to 35, lumbar 5 to 7).
// The turn is spread from the top of the pelvis to the middle of the chest, finishing below the armpits so the shoulders ride on it whole.
export const CURL_MAX = 65, TURN_MAX = 45;
const Y0 = 1.0, Y1 = 1.46, ZC = -0.045, N = 64, YT = 1.36, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);   // where the curl starts and ends on the modelled body, and how deep the spine lies (metres)
// share of the curl reached at height y: even through the middle, easing in and out over a fifth of the length at each end
const E = 0.2, share = u => { if (u <= 0) return 0; if (u >= 1) return 1; const k = 1 / (1 - E); return u < E ? k * u * u / (2 * E) : u > 1 - E ? 1 - k * (1 - u) ** 2 / (2 * E) : k * (u - E / 2); };
export function spineCurl(rig) {
  if (rig.curl !== undefined) return; rig.curl = rig.turn = 0;
  const { pos, nv } = rig.d, chest = rig.bones[rig.bi.chest], home = chest.position.clone(), normal = rig.geo.attributes.normal, n0 = normal.array.slice(), at = rig.geo.attributes.position, sI = rig.geo.attributes.skinIndex.array, sW = rig.geo.attributes.skinWeight.array, base = pos.slice();
  const core = ['hips', 'spine', 'chest'].map(n => rig.bi[n]), ids = [], own = [];
  for (let i = 0; i < nv; i++) { if (pos[i * 3 + 1] <= Y0) continue; let w = 0; for (let k = 0; k < 4; k++) if (core.includes(sI[i * 4 + k])) w += sW[i * 4 + k]; if (w > 0.001) { ids.push(i); own.push(w); } }
  const line = new Float64Array((N + 1) * 2);   // the bent spine: height and depth at N steps
  const bend = A => { line[0] = Y0; line[1] = ZC; const d = (Y1 - Y0) / N; for (let i = 0; i < N; i++) { const a = A * share((i + .5) / N); line[i * 2 + 2] = line[i * 2] + d * Math.cos(a); line[i * 2 + 3] = line[i * 2 + 1] + d * Math.sin(a); } };
  const warp = (A, y, z, out) => { const u = (y - Y0) / (Y1 - Y0), a = A * share(u), f = Math.min(1, Math.max(0, u)) * N, i = Math.min(N - 1, Math.floor(f)), t = f - i, over = u > 1 ? y - Y1 : 0, c = Math.cos(a), s = Math.sin(a), h = z - ZC;
    out[0] = line[i * 2] + t * (line[i * 2 + 2] - line[i * 2]) + over * c - h * s; out[1] = line[i * 2 + 1] + t * (line[i * 2 + 3] - line[i * 2 + 1]) + over * s + h * c; out[2] = a; };
  let done = 0;
  // turned skin: where the point goes, and how its facing has to change on top of what the bones do to it
  const turned = (B, y) => B * share((y - Y0) / (YT - Y0)), full = new THREE.Quaternion(), bone = new THREE.Quaternion(), none = new THREE.Quaternion(), R = new THREE.Matrix4(), c0 = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3();
  const facing = (T, a, b, w) => { c0.set(T[0], T[4], T[8]).normalize(); c1.set(T[1], T[5], T[9]); c1.addScaledVector(c0, -c1.dot(c0)).normalize(); c2.crossVectors(c0, c1); bone.setFromRotationMatrix(R.makeBasis(c0, c1, c2)).invert();
    full.setFromAxisAngle(Y, b).premultiply(new THREE.Quaternion().setFromAxisAngle(X, a)).premultiply(bone); return w > .5 ? full : full.slerp(none, 1 - 2 * w); };
  const skin = (A, B) => { // where each point of the trunk's skin has to sit on the modelled body so that the bones carry it onto the bent shape
    const rest = rig.smooth.rest, nr = normal.array, back = rig.bones[rig.bi.hips].matrixWorld.clone().multiply(rig.skeleton.boneInverses[rig.bi.hips]).invert(), M = rig.skeleton.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(back, new THREE.Matrix4().multiplyMatrices(b.matrixWorld, rig.skeleton.boneInverses[i])).elements), T = new Float64Array(12), m = new THREE.Matrix4(), v = new THREE.Vector3(), o = [0, 0, 0], q = new THREE.Quaternion();
    ids.forEach((i, n) => { let x = base[i * 3], z = base[i * 3 + 2]; const y = base[i * 3 + 1], w = own[n], x0 = x, z0 = z; T.fill(0); const p = [0, 0, 0];
      for (let k = 0; k < 4; k++) { const g = sW[i * 4 + k], b = sI[i * 4 + k]; if (!g) continue; const e = M[b]; for (let r = 0; r < 3; r++) { for (let c = 0; c < 4; c++) T[r * 4 + c] += g * e[c * 4 + r]; if (!core.includes(b)) p[r] += g * (e[r] * x0 + e[4 + r] * y + e[8 + r] * z0 + e[12 + r]); } }
      const b = B && turned(B, y); if (b) { const h = z0 - ZC; x = x0 * Math.cos(b) + h * Math.sin(b); z = ZC + h * Math.cos(b) - x0 * Math.sin(b); }
      warp(A, y, z, o); m.set(T[0], T[1], T[2], T[3], T[4], T[5], T[6], T[7], T[8], T[9], T[10], T[11], 0, 0, 0, 1).invert(); v.set(p[0] + w * x, p[1] + w * o[0], p[2] + w * o[1]).applyMatrix4(m);
      at.array[i * 3] = rest[i * 3] = v.x; at.array[i * 3 + 1] = rest[i * 3 + 1] = v.y; at.array[i * 3 + 2] = rest[i * 3 + 2] = v.z;
      // the skin's facing: turned as far as its height on the spine says, for the share the trunk carries
      const lean = p => { const c = Math.atan2(T[9], T[5]); return p * (o[2] - c); }; v.fromArray(n0, i * 3).applyQuaternion(B ? facing(T, o[2], b, w) : q.setFromAxisAngle(X, w > .5 ? lean(1) : lean(2 * w))); nr[i * 3] = v.x; nr[i * 3 + 1] = v.y; nr[i * 3 + 2] = v.z; });
    at.needsUpdate = normal.needsUpdate = true; };
  const apply = rig.apply.bind(rig), smooth = rig.smooth.update.bind(rig.smooth);
  rig.apply = (pose = {}, ...more) => { rig.curl = Math.max(-CURL_MAX, Math.min(CURL_MAX, (pose.curl?.x || 0) * 180 / Math.PI)) * Math.PI / 180; rig.turn = Math.max(-TURN_MAX, Math.min(TURN_MAX, (pose.curl?.tw || 0) * 180 / Math.PI)) * Math.PI / 180; return apply(pose, ...more); };
  rig.smooth.update = () => { const A = rig.curl, B = rig.turn;
    if (A || B || done) { bend(A); const o = [0, 0, 0], H = rig.H[rig.bi.chest], s = rig.H[rig.bi.spine], c = Math.cos(A), k = Math.sin(A), y = H.y - Y1, z = (H.z - ZC) * Math.cos(B); // the chest bone goes where the top of the bent spine carries it
      chest.position.copy(home); if (A || B) { chest.position.set(H.x - s.x + (H.z - ZC) * Math.sin(B), line[N * 2] + y * c - z * k - s.y, line[N * 2 + 1] + y * k + z * c - s.z); if (B) chest.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, B)); chest.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(X, A)); }
      rig.root.updateMatrixWorld(true); skin(A, B); done = A || B; }
    smooth(); };
}
