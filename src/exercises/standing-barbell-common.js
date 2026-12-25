// Shared by the standing barbell lifts (squat, deadlift, overhead press, row, curl): both feet planted, one Olympic
// barbell in both hands. Each lift supplies its table (tools/standing/run.mjs), tempo, plates, muscles and text.
// A lift whose way up differs from its way down (push press, forward lunge) has a table evenly spaced in time instead
// (table.seconds, ending where it begins) and, in place of a tempo, phases: [[until (seconds into the rep), label], ...]; table.rep = seconds a rep.
import * as THREE from 'three';
import { repLength, repDepth, sampleRep, sampleLoop } from '../core/motion.js';
import { BAR } from '../core/props-barbell.js';
import { handGrip } from '../core/hand-grip.js';
const CURL = 0.55;

// plates: per side, from the collar out: [radius, thickness] in metres
export function makeBar(material, plates) {
  const g = new THREE.Group(), B = BAR, cyl = (r, l, x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 48), material); m.rotation.z = Math.PI / 2; m.position.x = x; g.add(m); };
  const sleeve = B.len / 2 - B.inner - 0.03; cyl(B.r, 2 * B.inner, 0);
  for (const s of [-1, 1]) { cyl(B.collarR, 0.03, s * (B.inner + 0.015)); cyl(B.sleeveR, sleeve, s * (B.inner + 0.03 + sleeve / 2)); let x = B.inner + 0.032; for (const [r, t] of plates) { cyl(r, t, s * (x + t / 2)); x += t + 0.001; } cyl(0.04, 0.02, s * (x + 0.012)); }
  return g;
}
const NONE = /^$/;   // the bar is held, so nothing may count as leaning on it
export function standingLift({ table, tempo, phases, plates, load, gripName = 'bar28', ...ex }) {
  const plateEnd = BAR.inner + 0.032 + plates.reduce((a, [, t]) => a + t + 0.001, 0), plateMid = (BAR.inner + 0.032 + plateEnd) / 2, plateR = Math.max(...plates.map(p => p[0]));
  const GRIP = handGrip(gripName);
  return {
    curl: CURL, grip: GRIP, length: table.seconds ?? repLength(tempo), tempo, ...ex,
    create(rig, material) {
      const bar = makeBar(material, plates), label = t => { const at = ((t % table.seconds) + table.seconds) % table.seconds % (table.rep ?? table.seconds); return (phases.find(([end]) => at <= end) ?? phases.at(-1))[1]; };
      const frameAt = table.seconds ? t => ({ ...sampleLoop(table.frames, table.seconds, t, ['bar']), phase: label(t) }) : t => { const d = repDepth(tempo, t); return { ...sampleRep(table.frames, d.p, ['bar']), phase: d.phase }; };
      const side = (s, x) => new THREE.Vector3(s * x, 0, 0).add(bar.position);
      return {
        attached: [], placed: [bar], bar, table, plateR,
        poseAt: t => frameAt(t).pose,
        update(t) { const f = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); bar.position.set(...f.bar); return f.phase; },
        supports: () => [
          { name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^(foot|toes)/, need: true },
          { name: 'bar', cyl: { p: bar.position, a: [1, 0, 0], r: BAR.r, half: BAR.inner }, parts: NONE },
          ...[1, -1].map(s => ({ name: 'plates', cyl: { p: side(s, plateMid), a: [1, 0, 0], r: plateR, half: (plateEnd - BAR.inner) / 2 }, parts: NONE })),
        ],
        loads: () => [{ name: 'barbell', p: bar.position.clone(), f: [0, -table.load, 0] }],
        handles: s => ({ p: side(s === 'L' ? 1 : -1, table.gripX), a: [1, 0, 0], r: BAR.r, grip: gripName, length: 0.3 }),
      };
    },
  };
}
