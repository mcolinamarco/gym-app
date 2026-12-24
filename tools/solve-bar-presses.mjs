// Makes table.js for decline-bench-press and smith-incline-press. Usage: node tools/solve-bar-presses.mjs [id]
// Same method as the bar presses in tools/solve-chest-triceps.mjs. Angles from the videos named in each exercise.js.
import fs from 'fs';
import { part, bisect, table, V, R } from './press-solver.mjs';
import { lie } from './lie-on-bench.mjs';
import { BAR } from '../src/core/props-barbell.js';
import { SMITH } from '../src/exercises/smith-machine.js';
const K = 41;
export const SET = {
  // ScottHermanFitness: hands 73 cm apart (from the plates), legs over the roller. MyTraining: bench slope 15 to 20 deg, bar to the lower chest
  'decline-bench-press': { tilt: -15, chest: -101, hips: -81, top: 0.62, front: 0.13, hook: { rise: 22, knee: 75, spread: 0.05, toes: -22 }, blades: 12, smooth: [15, 40], grip: 0.37, touch: 1.25, over: 0.05, ahead: 0, out: 0 },
  // Renaissance Periodization: bench 30 deg, bar to the top of the chest. ScottHermanFitness, front: hands about 76 cm apart. The rails set the bar's path
  'smith-incline-press': { tilt: 30, chest: -101, hips: -81, top: 0.45, foot: 0.40, footX: 0.27, toes: 14, blades: 12, smooth: [15, 40], grip: 0.40, touch: 1.38, rail: SMITH.tilt, ahead: 0, out: -0.03 },
};
for (const [id, C] of Object.entries(SET)) { if (process.argv[2] && process.argv[2] !== id) continue;
  const { rig, S, base, root, bench, chest, sh, hip, place, rolls } = lie(C, 'bar28press'), P = rig.skinned(), B = rig.d.pos;
  const mid = part(rig, /^(chest|spine)$/).filter(i => Math.abs(B[i * 3]) < 0.16), front = Math.max(...mid.filter(i => Math.abs(B[i * 3 + 1] - C.touch) < 0.02).map(i => B[i * 3 + 2]));
  const spot = new V(0, C.touch, front).applyMatrix4(chest.m).z, up = part(rig, /^(chest|spine|neck|head)$/); let yb = 1.4; // where the bar meets the skin
  while (!up.some(i => Math.abs(P[i * 3]) < 0.16 && Math.hypot(P[i * 3 + 1] - yb, P[i * 3 + 2] - spot) < BAR.r + 0.001)) if ((yb -= 0.0002) < 0.2) throw new Error("the bar misses the chest"); yb += 0.0002;
  const Fl = S.H('handL').distanceTo(S.H('forearmL')), W = { wrist: [-35, -15], wristW: 20, way: true }, zAt = y => C.rail ? spot - (y - yb) * Math.tan(C.rail * R) : sh.z + C.over;
  const yt = bisect(y => S.solveArm('L', chest, { c: new V(C.grip, y, zAt(y)), ax: new V(1, 0, 0) }, null, W).p[3] / R - 12, sh.y + 0.4, sh.y + 0.75, 16), top = new V(0, yt, zAt(yt)), bottom = new V(0, yb, spot), prev = {}, frames = []; let last = null;
  for (let k = 0; k < K; k++) { const u = k / (K - 1), bar = bottom.clone().lerp(top, u * 1.3 - 0.3 * u ** 3), pose = structuredClone(base); // the bar slows as the elbows straighten (judgement)
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1, c = new V(m * C.grip, bar.y, bar.z);
      const a = S.solveArm(s, chest, { c, ax: new V(m, 0, 0), E: c.clone().add(new V(m * C.out, -Fl - 0.06, C.ahead)) }, prev[s], { ...W, elbowW: 0.03 + 0.1 * u }); prev[s] = a.p; S.setArm(s, pose, S.arm(s, a.p, chest), chest, last); }
    last = pose; place(pose); frames.unshift({ pose, root, bar: bar.toArray() });
    if (k % 20 === 0) { const a = S.armAngles('L'), J = n => rig.bones[rig.bi[n]].getWorldPosition(new V()), e = J('forearmL').sub(J('upperarmL')), f = J('handL').sub(J('forearmL')); console.log(id, (1 - u).toFixed(2), 'elbow', a.elbow.toFixed(0), 'forearm turn', a.forearm.toFixed(0), 'wrist', a.wristFlex.toFixed(0), a.wristSide.toFixed(0), 'arm from trunk', S.fromTrunk('L').toFixed(0), 'upper arm below level', (Math.asin(-e.y / e.length()) / R).toFixed(0), 'forearm from upright: side', (Math.atan2(f.z, f.y) / R).toFixed(0), 'front', (Math.atan2(f.x, f.y) / R).toFixed(0), 'bar', bar.toArray().map(x => x.toFixed(3)).join(' ')); } }
  console.log('  shoulder', sh.toArray().map(x => x.toFixed(3)).join(' '), '| bar down', (yt - yb).toFixed(3), 'toward feet', (spot - top.z).toFixed(3), '| knee', S.legAngles('L').knee.toFixed(0), 'ankle', S.legAngles('L').ankle.toFixed(0));
  if (C.hook) bench.seatFront = hip.z + C.front;
  fs.writeFileSync(`src/exercises/${id}/table.js`, table('T', 'tools/solve-bar-presses.mjs', { bench, ...(rolls ? { rolls } : {}), ...(C.rail ? { rail: { y: yb, z: spot, tilt: C.rail } } : {}), gripX: C.grip, blades: rig.blades, smooth: C.smooth, frames }));
}
