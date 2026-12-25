// What the fast exercises share (swing, mountain climber, box jump, burpee, farmer's walk): evenly spaced frames that repeat, on
// their own clock. moving tells the check to count the forces of the movement too (tools/moving.mjs).
import { sampleLoop } from '../core/motion.js';
export const FLOOR = { p: [0, 0, 0], n: [0, 1, 0] };
const mod = (a, b) => ((a % b) + b) % b;
// phases: [[until (seconds), label], ...]; extra: per-frame arrays kept next to pose and root; setup(rig, material) -> { attached, placed, show(frame, t), ... }
export function movingExercise({ table, phases, extra = [], supports, setup = () => ({}), prepareRig, ...about }) {
  const at = t => sampleLoop(table.frames, table.seconds, t, extra), label = t => (phases.find(([end]) => mod(t, table.seconds) < end) ?? phases[0])[1];
  return {
    curl: 0.55, length: table.seconds, timeDigits: 2, speeds: [['Real speed', 1], ['½×', 0.5], ['¼×', 0.25]], prepareRig, ...about,
    create(rig, material) {
      const { show, attached = [], placed = [], hands, ...rest } = setup(rig, material), grip = hands ?? about.grip ?? {};
      return { attached, placed, table, moving: table.seconds / table.frames.length, poseAt: t => at(t).pose, loads: () => [], handles: () => null,
        supports: typeof supports === 'function' ? supports : () => supports,
        update(t) { const f = at(t); rig.apply(f.pose, 0.55, grip); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); show?.(f, t); return label(t); }, ...rest };
    },
  };
}
