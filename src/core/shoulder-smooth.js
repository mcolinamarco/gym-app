// Smooths the shoulder's skin once the arm is raised past the horizontal, where plain skinning leaves a ledge on top
// of the shoulder and a pleat in the armpit. The skin round the joint is relaxed over its neighbours and its modelled
// shape (the muscle relief) is put back on top. Below START degrees nothing changes at all.
// An exercise that reaches straight ahead (bench press, row, fly) pleats the armpit earlier: it can start the smoothing
// lower with  prepareRig: rig => rig.smooth.from(45, 80).
import * as THREE from 'three';
const START = 95, FULL = 130, REACH = [0.13, 0.2], PASSES = 8, RELIEF = 0.4, D = 180 / Math.PI;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class ShoulderSmooth {
  constructor(rig) {
    this.rig = rig; this.from(START, FULL); const { idx, nv, pos } = rig.d; this.rest = pos.slice(); this.side = {}; const B = this.rest, v = new THREE.Vector3();
    for (const s of ['L', 'R']) {
      const J = rig.H[rig.bi['upperarm' + s]], ids = [], at = new Map(), k = s === 'L' ? 1 : -1;
      for (let i = 0; i < nv; i++) if (B[i * 3] * k > 0 && v.fromArray(B, i * 3).distanceTo(J) < REACH[1] && /^(chest|neck|spine|upperarm)/.test(rig.names[rig.dom[i]])) { at.set(i, ids.length); ids.push(i); }
      const nb = ids.map(() => new Set());
      for (let t = 0; t < idx.length; t += 3) for (let c = 0; c < 3; c++) { const a = at.get(idx[t + c]); if (a === undefined) continue; for (const o of [1, 2]) { const b = at.get(idx[t + (c + o) % 3]); if (b !== undefined) nb[a].add(b); } }
      const w = ids.map(i => 1 - ss(REACH[0], REACH[1], v.fromArray(B, i * 3).distanceTo(J)));
      const S = { ids, nb: nb.map(x => Int32Array.from(x)), w: Float32Array.from(w), on: false };
      const r = new Float64Array(ids.length * 3); ids.forEach((i, n) => { for (let c = 0; c < 3; c++) r[n * 3 + c] = B[i * 3 + c]; });
      const m = this.relax(S, r); S.relief = r.map((x, n) => x - m[n]); this.side[s] = S;
    }
  }
  from(start, full) { this.start = start; this.full = full; }
  // how far the upper arm is raised from hanging, in degrees, relative to the chest
  raised(s) { const r = this.rig, u = r.restDir('upperarm' + s).applyQuaternion(r.bones[r.bi['upperarm' + s]].quaternion).applyQuaternion(r.collar[s].bone.quaternion); return Math.acos(Math.max(-1, Math.min(1, -u.y))) * D; }
  relax(S, p) { // the patch's rim (w = 0) stays put
    let a = Float64Array.from(p), b = new Float64Array(p.length);
    for (let k = 0; k < PASSES; k++) { for (let n = 0; n < S.ids.length; n++) { const N = S.nb[n], g = S.w[n]; for (let c = 0; c < 3; c++) { let m = 0; for (let j = 0; j < N.length; j++) m += a[N[j] * 3 + c]; b[n * 3 + c] = a[n * 3 + c] + g * (m / N.length - a[n * 3 + c]); } } [a, b] = [b, a]; }
    return a;
  }
  update() { // call with the bones posed and their world matrices up to date
    const { rig, rest } = this, attr = rig.geo.attributes.position, out = attr.array, sk = rig.skeleton, sI = rig.geo.attributes.skinIndex.array, sW = rig.geo.attributes.skinWeight.array; let changed = false;
    for (const s of ['L', 'R']) {
      const S = this.side[s], g = ss(this.start, this.full, this.raised(s));
      if (!g) { if (S.on) { for (const i of S.ids) for (let c = 0; c < 3; c++) out[i * 3 + c] = rest[i * 3 + c]; S.on = false; changed = true; } continue; }
      const M = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).elements), n = S.ids.length, T = new Float64Array(n * 12), p = new Float64Array(n * 3);
      S.ids.forEach((i, a) => { for (let k = 0; k < 4; k++) { const w = sW[i * 4 + k]; if (!w) continue; const e = M[sI[i * 4 + k]]; for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) T[a * 12 + r * 4 + q] += w * e[q * 4 + r]; }
        for (let r = 0; r < 3; r++) p[a * 3 + r] = T[a * 12 + r * 4] * rest[i * 3] + T[a * 12 + r * 4 + 1] * rest[i * 3 + 1] + T[a * 12 + r * 4 + 2] * rest[i * 3 + 2] + T[a * 12 + r * 4 + 3]; });
      const q = this.relax(S, p), m = new THREE.Matrix4(), v = new THREE.Vector3();
      S.ids.forEach((i, a) => { const t = T.subarray(a * 12, a * 12 + 12), h = g * S.w[a], f = [0, 1, 2].map(r => { const back = t[r * 4] * S.relief[a * 3] + t[r * 4 + 1] * S.relief[a * 3 + 1] + t[r * 4 + 2] * S.relief[a * 3 + 2]; return p[a * 3 + r] + h * (q[a * 3 + r] + RELIEF * back - p[a * 3 + r]); });
        m.set(t[0], t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8], t[9], t[10], t[11], 0, 0, 0, 1); if (Math.abs(m.determinant()) < 0.02) return;
        v.set(...f).applyMatrix4(m.invert()); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; });
      S.on = changed = true;
    }
    if (changed) attr.needsUpdate = true;
  }
}
