// Arm joints in anatomical terms. The body is modelled with the elbow bent about 46° and the thumb up, so the
// elbow's hinge axis and the forearm's middle position can be read straight from the modelled pose.
//   elbow: bend in degrees (0 = straight); offHinge: sideways bend an elbow can't do
//   forearm: palm-turning, 0 = thumb up, + = palm down (pronation), - = palm up
//   wrist: flex (+ toward the palm), side (+ toward the little finger), twist (a wrist can't twist)
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, D = 180 / Math.PI;
export function armFrame(rig, s) {
  const u = rig.restDir('upperarm' + s), f = rig.restDir('forearm' + s), h = rig.restDir('hand' + s);
  const hinge = new V().crossVectors(u, f).normalize(), pn = rig.palmNormal(s); pn.sub(h.clone().multiplyScalar(pn.dot(h))).normalize();
  const flexAx = new V().crossVectors(h, pn).normalize();                       // turning about this moves the fingers toward the palm
  const thumb = rig.H[rig.bi['f21' + s]].clone().sub(rig.H[rig.bi['f51' + s]]);
  const sideAx = pn.clone(); if (h.clone().applyAxisAngle(sideAx, 0.1).dot(thumb) > h.dot(thumb)) sideAx.negate();   // toward the little finger
  return { u, f, h, hinge, pn, flexAx, sideAx, bend0: u.angleTo(f), pron: s === 'L' ? 1 : -1 };
}
export const twistAbout = (q, ax) => { let a = 2 * Math.atan2(q.x * ax.x + q.y * ax.y + q.z * ax.z, q.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };
const swing = (q, ax) => q.clone().multiply(new Q().setFromAxisAngle(ax, -twistAbout(q, ax)));
// joint angles (degrees) of the arm as it is posed now
export function armAngles(rig, s, F = armFrame(rig, s)) {
  const qf = rig.bones[rig.bi['forearm' + s]].quaternion, qh = rig.bones[rig.bi['hand' + s]].quaternion;
  const fd = F.f.clone().applyQuaternion(qf), out = Math.asin(Math.max(-1, Math.min(1, fd.dot(F.hinge))));
  const flat = fd.clone().addScaledVector(F.hinge, -fd.dot(F.hinge)), elbow = Math.atan2(new V().crossVectors(F.u, flat).dot(F.hinge), F.u.dot(flat));
  // forearm turn: what is left once the bend itself is taken out
  const bend = new Q().setFromAxisAngle(F.hinge, elbow - F.bend0), side = new Q().setFromUnitVectors(F.f.clone().applyQuaternion(bend), fd);
  const rest = side.multiply(bend).invert().multiply(qf);
  const w = swing(qh, F.h), hd = F.h.clone().applyQuaternion(w), side3 = new V().crossVectors(F.pn, F.h);
  const lit = new V().crossVectors(F.sideAx, F.h);                               // direction of the little-finger side
  return { elbow: elbow * D, offHinge: out * D, forearm: twistAbout(rest, F.f) * D * F.pron,
    wristFlex: Math.atan2(hd.dot(F.pn), hd.dot(F.h)) * D, wristSide: Math.asin(Math.max(-1, Math.min(1, hd.dot(lit)))) * D, wristTwist: twistAbout(qh, F.h) * D };
}
