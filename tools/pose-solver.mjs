// Turns a rep described in plain body terms (trunk lean, where the pelvis and feet are, which way each upper arm points,
// how far each elbow bends, which way the palm faces) into the keyframe table an exercise plays.
// The elbow only ever hinges and the forearm only ever turns, so a described arm is always a possible arm.
//   solveRep({ K, grip, curl, frame(p) }) -> { frames, report }     p: 0 = start of the rep, 1 = end
// frame(p) returns
//   trunk: { hips, spine, chest, neck, head } channels as in rig.apply
//   pelvis: [x, y, z] of the hip bone's origin
//   feet: { L, R }: { at: ankle [x, y, z], out: toe-out in degrees, pitch: heel-up in degrees, knee: direction the knee points, toes: toe bend }
//   arms: { L, R }: { up: degrees raised from hanging, fwd: degrees forward of straight out to the side,
//       to: direction the forearm bends toward, bend: elbow in degrees, palm: direction the palm faces, or turn: forearm
//       turn in degrees (+ = palm down), flex, side: wrist in degrees, world: true if the directions are in the room instead of the chest,
//       hand: { at, palm, fingers } to put the hand somewhere fixed instead (at: hand bone origin;
//       down, forward: which directions of the hand itself those are, if not the palm and the fingers) }
//   x points to the body's left; directions for the right arm are given as if it were the left one.
import * as THREE from 'three';
import { Rig, decode } from '../src/core/rig.js';
import { META, BODY } from '../src/core/body_c.js';
import { armFrame, armAngles } from '../src/core/anatomy.js';
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
export const vec = a => (a.isVector3 ? a.clone() : new V(...a));
export const smooth = t => t * t * (3 - 2 * t);
// smooth curve through [p, value] points (monotone cubic, so it never overshoots a measured value)
export function through(pts) {
  const n = pts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return p => { let i = 0; while (i < n - 2 && p > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = Math.min(1, Math.max(0, (p - pts[i][0]) / h)), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
export function solveRep({ K = 41, grip = {}, curl = 0.55, prepareRig, frame }) {
  const rig = new Rig(META, decode(META, BODY)); prepareRig?.(rig);
  const N = rig.neutral, H = n => rig.H[rig.bi[n]], par = n => rig.names[rig.parent[rig.bi[n]]], F = { L: armFrame(rig, 'L'), R: armFrame(rig, 'R') };
  const channels = (n, q, qp, prev) => { // as in fit-body.mjs: { x, z, tw } that turn bone n to q, given its parent's turn
    const W = N[par(n)].clone().multiply(qp.clone().invert()).multiply(q).multiply(N[n].clone().invert()), d = rig.restDir(n).applyQuaternion(N[n]), t = d.clone().applyQuaternion(W), r = Math.hypot(d.x, d.y), best = [], over = Math.abs(t.x / r) > 1 ? Math.acos(1 / Math.abs(t.x / r)) / R : 0, a0 = Math.atan2(d.y, d.x), c = Math.acos(Math.max(-1, Math.min(1, t.x / r))), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    for (const k of [1, -1]) { const z = wrap(k * c - a0), dz = d.clone().applyAxisAngle(Z, z), x = wrap(Math.atan2(t.z, t.y) - Math.atan2(dz.z, dz.y)), S = new Q().setFromAxisAngle(X, x).multiply(new Q().setFromAxisAngle(Z, z)), e = S.invert().multiply(W); best.push({ x, z, tw: wrap(2 * Math.atan2(e.x * d.x + e.y * d.y + e.z * d.z, e.w)) }); }
    if (over > (report.miss?.[1] ?? 0.05)) report.miss = [n, over]; // the channels can't turn this bone that far sideways
    const cost = b => prev ? Math.abs(wrap(b.x - prev.x)) + Math.abs(wrap(b.z - prev.z)) + Math.abs(wrap(b.tw - prev.tw)) : Math.abs(b.x) + Math.abs(b.z), b = best.sort((a, b) => cost(a) - cost(b))[0];
    if (prev) for (const k of ['x', 'z', 'tw']) while (Math.abs(b[k] - prev[k]) > Math.PI) b[k] += b[k] < prev[k] ? 2 * Math.PI : -2 * Math.PI;
    return b; };
  const basis = (x, y) => { const a = x.clone().normalize(), b = y.clone().addScaledVector(a, -y.dot(a)).normalize(); return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, new V().crossVectors(a, b))); };
  const turnTo = (a1, b1, a2, b2) => basis(a2, b2).multiply(basis(a1, b1).invert());      // rotation taking directions a1, b1 to a2, b2
  const lastTurn = {}, frames = [], report = { ang: {}, reach: 0 }; let prev = null;
  for (let k = 0; k < K; k++) {
    const p = k / (K - 1), f = frame(p), pose = structuredClone(f.trunk || {}); if (!pose.hips) pose.hips = {};
    rig.apply(pose, curl, grip); const root = vec(f.pelvis).sub(rig.bones[0].getWorldPosition(new V())); rig.root.position.copy(root); rig.root.updateMatrixWorld(true);
    const wq = n => rig.bones[rig.bi[n]].getWorldQuaternion(new Q()), wp = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), qh = wq('hips'), pv = n => prev?.[n];
    for (const s of ['L', 'R']) { const g = f.feet[s], m = s === 'L' ? 1 : -1, l1 = H('shin' + s).distanceTo(H('thigh' + s)), l2 = H('foot' + s).distanceTo(H('shin' + s)), hp = wp('thigh' + s), A = vec(g.at), d = A.clone().sub(hp), L0 = d.length(), L = Math.min(L0, (l1 + l2) * 0.9995); report.reach = Math.max(report.reach, L0 - L); d.normalize();
      const c = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hgt = Math.sqrt(Math.max(0, l1 * l1 - c * c)), pole = vec(g.knee ?? [m * Math.sin((g.out ?? 0) * R), 0, Math.cos((g.out ?? 0) * R)]); pole.addScaledVector(d, -pole.dot(d)).normalize();
      const kn = hp.clone().addScaledVector(d, c).addScaledVector(pole, hgt), an = hp.clone().addScaledVector(d, L), t = kn.clone().sub(hp).normalize(), sh = an.clone().sub(kn).normalize();
      // the knee is a hinge: its axis is square to thigh and shin, and sideways (body's left) in the modelled pose
      const ax = new V().crossVectors(pole, d).normalize(), ref = n => { const r = rig.restDir(n), a = X.clone(); return [r, a.addScaledVector(r, -a.dot(r)).normalize()]; }, side = ax.dot(qh.clone().normalize() && X.clone().applyQuaternion(qh)) < 0 ? ax.negate() : ax;
      const qT = turnTo(...ref('thigh' + s), t, side), qS = turnTo(...ref('shin' + s), sh, side), qF = g.q ? g.q.clone() : new Q().setFromAxisAngle(Y, m * (g.out ?? 0) * R).multiply(new Q().setFromAxisAngle(X, (g.pitch ?? 0) * R));
      pose['thigh' + s] = channels('thigh' + s, qT, qh, pv('thigh' + s)); pose['shin' + s] = channels('shin' + s, qS, qT, pv('shin' + s)); pose['foot' + s] = channels('foot' + s, qF, qS, pv('foot' + s)); if (g.toes) pose['toes' + s] = { x: g.toes * R };
      (report.knee ??= {}); (report.knee[s] ??= []).push(t.angleTo(sh) / R); }
    const qc = wq('chest'), cm = new THREE.Matrix4().copy(rig.bones[rig.bi.chest].matrixWorld).multiply(rig.skeleton.boneInverses[rig.bi.chest]);
    for (const s of ['L', 'R']) { const a = f.arms[s], m = s === 'L' ? 1 : -1, G = F[s], dir = v => { const w = vec(v); w.x *= m; return a.world ? w : w.applyQuaternion(qc); }; let qu, qf, qw;
      const bones = (u, to, bend) => { const h = new V().crossVectors(u, to).normalize(), q0 = turnTo(G.u, G.hinge, u, h); return [q0, q0.clone().multiply(new Q().setFromAxisAngle(G.hinge, bend * R - G.bend0))]; };
      if (a.hand) { // fixed hand: shoulder and hand are known, the elbow lies on a circle; "to" says which way it points
        const at = vec(a.hand.at), lu = H('forearm' + s).distanceTo(H('upperarm' + s)), lf = H('hand' + s).distanceTo(H('forearm' + s)); let S = H('upperarm' + s).clone().applyMatrix4(cm), u;
        for (let it = 0; it < 30; it++) { const d = at.clone().sub(S), L = Math.min(d.length(), (lu + lf) * 0.9998); report.reach = it === 29 ? Math.max(report.reach, d.length() - L) : report.reach; d.normalize(); const c = (lu * lu - lf * lf + L * L) / (2 * L), hg = Math.sqrt(Math.max(0, lu * lu - c * c)), e = vec(a.elbow); e.x *= m; e.addScaledVector(d, -e.dot(d)).normalize(); const E = S.clone().addScaledVector(d, c).addScaledVector(e, hg); u = E.clone().sub(S).normalize(); const fo = at.clone().sub(E).normalize(); [qu, qf] = bones(u, fo, u.angleTo(fo) / R); S = rig.shoulderAt(s, u.clone().applyQuaternion(qc.clone().invert())).applyMatrix4(cm); }
        const fin = vec(a.hand.fingers), pal = vec(a.hand.palm); fin.x *= m; pal.x *= m; qw = turnTo(a.hand.down ? new V(...a.hand.down) : G.pn, a.hand.forward ? new V(...a.hand.forward) : G.h, pal, fin);
        // turn the forearm as far as leaves the wrist untwisted, or as near to that as the hand's channels can still reach (sideways() <= 1)
        const wx = N['hand' + s], dh = rig.restDir('hand' + s).applyQuaternion(wx), rh = Math.hypot(dh.x, dh.y), sideways = q => Math.abs(dh.clone().applyQuaternion(N['forearm' + s].clone().multiply(q.clone().invert()).multiply(qw).multiply(wx.clone().invert())).x) / rh;
        let b = [9, 0], c = 99; for (let t = -85; t <= 85; t += 0.05) { const q = qf.clone().multiply(new Q().setFromAxisAngle(G.f, t * R * G.pron)), rel = q.clone().invert().multiply(qw), tw = Math.abs(2 * Math.atan2(rel.x * G.h.x + rel.y * G.h.y + rel.z * G.h.z, rel.w)), v = Math.min(tw, 2 * Math.PI - tw), k0 = v + (lastTurn[s] === undefined ? 0 : Math.abs(t - lastTurn[s]) * R * 0.6); if (k0 < c && sideways(q) <= 1) { c = k0; b = [v, t]; } } lastTurn[s] = b[1];
        qf.multiply(new Q().setFromAxisAngle(G.f, b[1] * R * G.pron)); report.twist = Math.max(report.twist ?? 0, b[0] / R);
      } else {
        const e = a.up * R, z = a.fwd * R, u = dir([Math.sin(e) * Math.cos(z), -Math.cos(e), Math.sin(e) * Math.sin(z)]).normalize(); [qu, qf] = bones(u, dir(a.to), a.bend);
        const turned = t => qf.clone().multiply(new Q().setFromAxisAngle(G.f, t * R * G.pron)); let t = a.turn;
        if (a.palm) { const w = dir(a.palm).normalize(); let b = -9; for (let x = -80; x <= 80; x += 0.25) { const c = G.pn.clone().applyQuaternion(turned(x)).dot(w); if (c > b) { b = c; t = x; } } }
        qf = turned(t); qw = qf.clone().multiply(new Q().setFromAxisAngle(G.flexAx, (a.flex ?? 0) * R)).multiply(new Q().setFromAxisAngle(G.sideAx, (a.side ?? 0) * R)); }
      pose['upperarm' + s] = channels('upperarm' + s, qu, qc, pv('upperarm' + s)); pose['forearm' + s] = channels('forearm' + s, qf, qu, pv('forearm' + s)); pose['hand' + s] = channels('hand' + s, qw, qf, pv('hand' + s)); }
    rig.apply(pose, curl, grip); rig.root.position.copy(root); rig.root.updateMatrixWorld(true);
    for (const s of ['L', 'R']) { const g = armAngles(rig, s, F[s]); for (const n in g) (report.ang[s + ' ' + n] ??= []).push(g[n]); }
    f.after?.(rig, p); prev = pose; frames.push({ pose, root: root.toArray() });
  }
  return { frames, report, rig };
}
const round = x => typeof x === 'number' ? +x.toFixed(5) : Array.isArray(x) ? x.map(round) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !(['x', 'z', 'tw'].includes(k) && Math.abs(v) < 5e-6)).map(([k, v]) => [k, round(v)])) : x;
export const tableText = (name, extra, frames, how) => `// ${how}\nexport const ${name} = ${JSON.stringify({ ...extra, frames: frames.map(round) })};\n`;
export function say(id, { report: r }) { const span = a => `${Math.min(...a).toFixed(0)}..${Math.max(...a).toFixed(0)}`; console.log(id, '| out of reach', (r.reach * 1000).toFixed(1), 'mm | knees', span(r.knee.L), span(r.knee.R), r.miss ? `| ${r.miss[0]} cannot be turned that way (${r.miss[1].toFixed(1)} deg off)` : '', r.twist ? '| wrist twist left ' + r.twist.toFixed(1) : ''); console.log('  ' + Object.entries(r.ang).filter(([k]) => !/wristTwist/.test(k)).map(([k, v]) => k + ' ' + span(v)).join(' | ')); }
