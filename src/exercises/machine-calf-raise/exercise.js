// Standing calf raise machine, both legs: balls of the feet on a step, heels free, pads on the shoulders, knees almost straight.
// Technique and depth from Bodybuilding.com, side angles and tempo from JoshHoff Coaching; see tools/solve-legs-more.mjs.
// Machine sizes are fitted to this body by eye (judgement).
import * as THREE from 'three';
import { repDepth, repLength, sampleRep } from '../../core/motion.js';
import { handGrip } from '../../core/hand-grip.js';
import { addSoleus } from '../seated-calf-raise/exercise.js';
import { pad, beam, box, rod, stack, bent, gripBar, padBox, RADIUS, V } from '../gym-machines.js';
import { TABLE as T } from './table.js';
const TEMPO = [['Top squeeze', 0.5], ['Lowering', 1.2], ['Bottom stretch', 1.0], ['Rising', 0.8]], GRIP = handGrip(T.grip), CURL = 0.55;
const STEP = { w: 0.64, len: 0.3, t: 0.04 }, POST = 0.62; // the step's width, depth and thickness; how far ahead the upright stands
export default {
  id: 'machine-calf-raise', name: 'Machine calf raise', style: 'Standing, both legs', note: 'Measured from Bodybuilding.com and JoshHoff Coaching',
  aria: '3D figure for the standing calf raise machine. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Gastrocnemius', 1], ['Soleus', .8]], weights: { gastmL: 1, gastlL: 1, solL: .8, gastmR: 1, gastlR: 1, solR: .8 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [3.7, 1.5, -2.6], target: [0, 1.0, 0.2], minDistance: 0.8, orbit: { r: 4.7, y: 1.3, cz: 0.2 } }, load: 'Weight stack',
  prepareRig(rig) { rig.smooth.from(45, 80); addSoleus(rig); },
  create(rig, mat) {
    const g = new THREE.Group(), ride = new THREE.Group(), st = stack(mat, 0, POST + 0.3, 1.7), top = T.step.top, c0 = [0, top - STEP.t / 2, T.step.edge + STEP.len / 2];
    box(g, mat, [STEP.w, STEP.t, STEP.len], c0).name = 'step'; for (const k of [-1, 1]) box(g, mat, [0.05, top - STEP.t, STEP.len - 0.08], [k * 0.27, (top - STEP.t) / 2, T.step.edge + STEP.len / 2 + 0.03]);
    beam(g, mat, [0, 0.03, T.step.edge + 0.1], [0, 0.03, POST + 0.5], 0.06); box(g, mat, [0.7, 0.05, 0.07], [0, 0.025, POST]); for (const k of [-1, 1]) rod(g, mat, [k * 0.09, 0.05, POST], [k * 0.09, 2.05, POST], 0.02); box(g, mat, [0.3, 0.06, 0.07], [0, 2.05, POST]); beam(g, mat, [0, 2.05, POST], [0, 1.7, POST + 0.3], 0.05);
    // the part that rides up and down: shoulder pads, their arms, the handles and the sleeve on the uprights
    for (const p of T.pads) { pad(ride, mat, p); const k = Math.sign(p.c[0]), y = p.c[1] + p.half[1] + 0.022, x = p.c[0] + k * 0.012; bent(ride, mat, [[x, y, p.c[2] - 0.08], [x, y, 0.36], [k * 0.09, y, POST]], 0.04); }
    const y = T.pads[0].c[1] + T.pads[0].half[1] + 0.022; box(ride, mat, [0.28, 0.12, 0.08], [0, y, POST]);
    for (const s of ['L', 'R']) { const h = T.handle[s], k = s === 'L' ? 1 : -1, a = new V(...h.a); if (a.z < 0) a.negate(); const e = new V(...h.p).addScaledVector(a, 0.13); gripBar(ride, mat, h.p, a, RADIUS[T.grip], 0.07, 0.06); bent(ride, mat, [e.toArray(), [k * 0.15, y, 0.47]], 0.026); }
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(T.frames, d.p, ['up']), phase: d.phase }; }; let now = frameAt(0); const moved = a => [a[0], a[1] + now.up[0], a[2]], low = T.frames.at(-1).up[0];
    return {
      attached: [], placed: [g, st, ride], table: T, poseAt: t => frameAt(t).pose,
      supports: () => [{ name: 'floor', plane: { p: [0, 0, 0], n: [0, 1, 0] }, parts: /^$/ }, { name: 'step', need: true, parts: /^(foot|toes)/, box: { c: c0, half: [STEP.w / 2, STEP.t / 2, STEP.len / 2] } }, ...T.pads.map(p => padBox(p, null, null, new V(0, now.up[0], 0)))],
      loads: () => T.pads.map(p => ({ name: p.name, p: moved(p.c), f: [0, -T.load / 2, 0] })),
      handles: s => ({ p: moved(T.handle[s].p), a: T.handle[s].a, r: RADIUS[T.grip], grip: T.grip, length: 0.07 }),
      update(t) { const f = now = frameAt(t); rig.apply(f.pose, CURL, GRIP); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); ride.position.y = f.up[0]; st.lifted.position.y = f.up[0] - low; return f.phase; },
    };
  },
};
