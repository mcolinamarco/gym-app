// Lying on a bench, shared by tools/solve-chest-triceps.mjs and tools/solve-bar-presses.mjs.
import { makeRig, solver, part, low, bisect, V, Q, R } from './press-solver.mjs';
import { handGrip } from '../src/core/hand-grip.js';
import '../src/core/press-grip.js';
import { blades } from '../src/core/shoulder-blades.js';
const CURL = 0.55, REST = 0.0018;

// Puts the body on its back on a bench: pelvis, upper back and head on the pad.
//   tilt > 0: inclined backrest with a level seat; 0: flat; < 0: declined, head low. Feet flat on the floor, or, with
//   hook: { rise, knee, spread, toes }, thighs over one roller and feet behind another: thigh above level, knee bend, ankle (deg)
export function lie(C, gripName) {
  const rig = makeRig(); blades(rig); rig.blades = C.blades ?? 0; rig.smooth.from(...C.smooth);
  const S = solver(rig, gripName), grip = handGrip(gripName), root = [0, 0, 0];
  const ids = { but: part(rig, /^hips$/), back: part(rig, /^(chest|spine)$/), head: part(rig, /^head$/), foot: part(rig, /^(foot|toes)L$/) };
  const trunk = (sp, hd, tilt = 0) => ({ hips: { x: (C.hips + tilt) * R }, spine: { x: sp - C.hips * R }, chest: { x: C.chest * R - sp }, neck: { x: hd * .5 }, head: { x: hd * .5 } });
  const place = p => { rig.apply(p, CURL, grip); rig.root.position.set(...root); rig.root.updateMatrixWorld(true); };
  const flat = p => { rig.apply(p, CURL, grip); return rig.skinned(); }, pad = (P, l) => low(P, l.filter(i => Math.abs(P[i * 3]) < 0.15));
  const sp = bisect(x => { const P = flat(trunk(x, 0)); return pad(P, ids.but) - pad(P, ids.back); }, -100 * R, -40 * R), hd = bisect(h => { const P = flat(trunk(sp, h)); return pad(P, ids.head) - pad(P, ids.back); }, -0.9, 0.9);
  const lift = -Math.min(...['but', 'back', 'head'].map(k => pad(flat(trunk(sp, hd)), ids[k]))) + REST, base = trunk(sp, hd, C.tilt), hipsH = S.H('hips');
  const n = new V(0, Math.cos(C.tilt * R), Math.sin(C.tilt * R)); root.splice(0, 3, ...n.multiplyScalar(hipsH.y + lift).add(new V(0, C.top, 0)).sub(hipsH).toArray()); place(base);
  const bench = { seatTop: C.top, tilt: C.tilt };
  if (C.tilt > 0) { const drop = C.top - (low(rig.skinned(), ids.but.filter(i => Math.abs(rig.d.pos[i * 3]) < 0.15)) - REST); root[1] += drop; bench.hinge = [0, C.top + drop, 0]; place(base); }
  const hip = S.H('thighL').clone().applyMatrix4(S.skin('hips')), foot0 = low(flat({}), ids.foot);
  // thighs over the knee roller, feet behind the lower one; each roller is moved in until it meets the skin
  function hooked() {
    place(base); const h = C.hook, l1 = S.H('shinL').distanceTo(S.H('thighL')), l2 = S.H('footL').distanceTo(S.H('shinL')), a = h.rise * R, b = (h.knee - h.rise) * R, thigh = new V(0, Math.sin(a), Math.cos(a)), shin = new V(0, -Math.sin(b), Math.cos(b)); let kn, an;
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, hp = S.H('thigh' + s).clone().applyMatrix4(S.skin('hips')); kn = hp.clone().addScaledVector(thigh, l1); kn.x += m * h.spread; kn.sub(hp).setLength(l1).add(hp); an = kn.clone().addScaledVector(shin, l2);
      S.leg(s, base, an, kn.clone().addScaledVector(thigh, 0.1).add(new V(m * 0.02, 0.3, 0)), new Q().setFromAxisAngle(new V(0, 1, 0), m * 5 * R).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), h.toes * R))); }
    place(base); const P = rig.skinned(), legIds = part(rig, /^(thigh|shin|foot|toes)/), clear = (c, r) => Math.min(...legIds.map(i => Math.hypot(P[i * 3 + 1] - c.y, P[i * 3 + 2] - c.z))) - r;
    const roll = (name, at, dir, r, half) => { let d = 0.35; const c = new V(); while (clear(c.copy(at).addScaledVector(dir, d), r) > 0.0008) if ((d -= 0.0004) < -0.2) throw new Error(name + " never meets the leg"); return { name, p: [0, c.y, c.z], r, half }; };
    const behind = thigh.clone().negate().add(shin).normalize(), front = new V(0, Math.cos(b), Math.sin(b));
    const chest = S.chestOf(); return { rolls: [roll('knee roller', kn, behind, 0.065, 0.24), roll('foot roller', kn.clone().addScaledVector(shin, l2 * 0.88), front, 0.05, 0.22)], chest, sh: rig.shoulderAt('L', new V(0.2, 0, 1)).applyMatrix4(chest.m), hip };
  }
  const legs = () => { let u = 0; for (let j = 0; j < 5; j++) { place(base); for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; S.leg(s, base, new V(m * C.footX, S.H('footL').y - foot0 + u, hip.z + C.foot), new V(m * C.footX * 1.4, 0.9, hip.z + 1), new Q().setFromAxisAngle(new V(0, 1, 0), m * C.toes * R)); } place(base); u += 0.0005 - low(rig.skinned(), ids.foot); } };
  if (C.hook) return { rig, S, base, root, bench, place, ...hooked() };
  legs(); if (C.tilt > 0) for (let k = 0; k < 3; k++) { place(base); const gap = low(rig.skinned(), ids.but.filter(i => Math.abs(rig.d.pos[i * 3]) < 0.13)) - REST * 0.5 - bench.seatTop; root[1] -= gap; bench.hinge[1] -= gap; legs(); }
  bench.seatFront = hip.z + (C.tilt ? 0.2 : 0.06); place(base);
  const chest = S.chestOf(), sh = rig.shoulderAt('L', new V(0.2, 0, 1)).applyMatrix4(chest.m);
  return { rig, S, base, root, bench, chest, sh, hip, place };
}
