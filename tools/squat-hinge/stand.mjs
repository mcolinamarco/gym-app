// The three lifts of this group done with both feet planted (front squat, goblet squat, stiff-legged deadlift).
// Same method as tools/standing/solve.mjs, whose joint and arm solvers it uses: trunk lean and knee bend are given, the hips move
// forward or back until body and weight balance over the chosen spot on the foot, then the arms are solved to the weight.
// New here: each hand can have its own handle, in any direction (the horns of a kettlebell).
import * as THREE from 'three';
import { rig, X, body, feet, place, useGrip, solveArm, arm, channels, skinM, skinPoints, com } from '../standing/solve.mjs';
import { blades } from '../../src/core/shoulder-blades.js';
import { armFrame, armAngles } from '../../src/core/anatomy.js';
const V = THREE.Vector3, Q = THREE.Quaternion, SIDES = ['L', 'R'];
export const AF = armFrame(rig, 'L');
const footV = [...Array(rig.d.nv).keys()].filter(i => /^(foot|toes)L$/.test(rig.names[rig.dom[i]]));
export const chestNow = () => { const m = skinM('chest'); return { m, q: new Q().setFromRotationMatrix(m) }; };
// solves both arms to T = { L: {c, ax}, R } and adds them to the pose channels
export function armsTo(T, chest, h, prevP, prev) {
  const out = {}, P = {};
  for (const s of SIDES) { const r = solveArm(s, chest, T[s], prevP?.[s], h), a = arm(s, r.p, chest); P[s] = r.p; P[s].miss = a.c.distanceTo(T[s].c); P[s].cost = r.c;
    out['upperarm' + s] = channels('upperarm' + s, a.qu, chest.q, prev?.['upperarm' + s]); out['forearm' + s] = channels('forearm' + s, a.qf, a.qu, prev?.['forearm' + s]); out['hand' + s] = channels('hand' + s, a.qh, a.qf, prev?.['hand' + s]); }
  return { arms: out, P };
}
// cfg.aim(weight, cfg): metres the weight is off its track; replaces balance for a guided bar
// cfg.weight(p, ctx) -> { bar: Vector3 (centre of the weight), T: { L, R }, ... } ; everything but T is stored in the frame
export function stand(cfg) {
  useGrip(cfg.grip); if (cfg.blades) { blades(rig); rig.blades = cfg.blades; } const F = feet(cfg), K = cfg.frames ?? 41, frames = [], log = [];
  { place({}, rig.H[rig.bi.hips].clone()); body({ lean: 0, knee: 5 }, 0, F, cfg); let P = skinPoints(), lo = 9; for (const i of footV) lo = Math.min(lo, P[i * 3 + 1]); for (const s of SIDES) F[s].at.y -= lo - 0.0002;
    body({ lean: 0, knee: 5 }, 0, F, cfg); P = skinPoints(); let a = 9, z = -9; for (const i of footV) if (P[i * 3 + 1] < 0.01) { a = Math.min(a, P[i * 3 + 2]); z = Math.max(z, P[i * 3 + 2]); } cfg.heel = a; cfg.toe = z; cfg.mid = (a + z) / 2; }
  let prev = null, prevP = null, swing = 0.02;
  for (let k = 0; k < K; k++) {
    const p = k / (K - 1), g = cfg.pose(p), h = cfg.arms(p); let arms = prev ? Object.fromEntries(Object.entries(prev).filter(([n]) => /^(upperarm|forearm|hand)/.test(n))) : {}, out, w, sol = { P: prevP };
    const pass = sw => { out = body(g, sw, F, cfg, prev, arms); const chest = chestNow(); w = cfg.weight(p, { chest, cfg, rig, out }); sol = armsTo(w.T, chest, h, sol.P, prev); arms = sol.arms; out = body(g, sw, F, cfg, prev, arms); if (cfg.aim) return cfg.aim(w, cfg); return com(skinPoints(), w.bar, cfg.load).z - (cfg.mid + (cfg.over?.(p) ?? 0)); };
    let a = swing, fa = pass(a), b = a + 0.02, fb = pass(b); for (let i = 0; i < 10 && Math.abs(fb) > 1e-4; i++) { const n = b - fb * (b - a) / (fb - fa || 1e-9); a = b; fa = fb; b = n; fb = pass(b); }
    swing = b; prev = out.pose; prevP = sol.P; const an = armAngles(rig, 'L', AF), { T, ...keep } = w, S = rig.bones[rig.bi.upperarmL].getWorldPosition(new V()), E = rig.bones[rig.bi.forearmL].getWorldPosition(new V());
    frames.push({ pose: out.pose, root: out.root.toArray(), ...Object.fromEntries(Object.entries(keep).map(([n, v]) => [n, v.isVector3 ? v.toArray() : v])) });
    log.push({ p, lean: g.lean, knee: g.knee, shin: out.info.shin, thigh: out.info.thigh, hipY: out.info.hip.y, barY: w.bar.y, barZ: w.bar.z - cfg.mid, upArm: Math.atan2(E.z - S.z, S.y - E.y) * 180 / Math.PI, elbow: an.elbow, off: an.offHinge, fore: an.forearm, wrist: an.wristFlex, side: an.wristSide, tw: an.wristTwist, miss: Math.max(sol.P.L.miss, sol.P.R.miss) * 1000, com: fb * 1000 });
  }
  return { frames, log, cfg };
}
export function report(log, cfg) {
  const pick = [0, .125, .25, .375, .5, .625, .75, .875, 1].map(q => log[Math.round(q * (log.length - 1))]);
  console.table(pick.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +(+v).toFixed(/Y$|Z$/.test(k) ? 3 : 1)]))));
  console.log('worst grip miss', Math.max(...log.map(l => l.miss)).toFixed(2), 'mm | worst balance', Math.max(...log.map(l => Math.abs(l.com))).toFixed(2), 'mm | foot', cfg.heel?.toFixed(3), cfg.toe?.toFixed(3));
}
