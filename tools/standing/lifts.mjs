// DRAFT: placeholder angles to test the solver, not measured yet.
// Keyframes of each standing lift. p = 0 is the first pose of the rep, p = 1 the far end of the movement.
import * as THREE from 'three';
import { curve, rig } from './solve.mjs';
const V = THREE.Vector3;
const track = keys => { const f = Object.fromEntries(Object.entries(keys).map(([n, k]) => [n, curve(k)])); return p => Object.fromEntries(Object.entries(f).map(([n, g]) => [n, g(p)])); };
// a bar resting in a fixed place on the chest (modelled coordinates)
const onChest = at => (p, { chest }) => new V(...at).applyMatrix4(chest.m).setX(0);
const shoulder = (chest, dir = new V(0.1, -1, 0)) => rig.shoulderAt('L', dir.clone().normalize()).applyMatrix4(chest.m);
// a bar hanging from arms of a given shoulder-to-bar length, at depth z (from mid-foot)
const hang = (reach, z, gripX) => (p, { chest, cfg }) => { const S = shoulder(chest), zb = cfg.mid + z(p), r = typeof reach === 'function' ? reach(p) : reach; return new V(0, S.y - Math.sqrt(Math.max(0, r * r - (S.x - gripX) ** 2 - (S.z - zb) ** 2)), zb); };
const BACK = process.env.BACK ? JSON.parse(process.env.BACK) : [0, 1.541, -0.0672];
export const LIFTS = {
  // Side view: Alan Thrall "How To Squat - Any Style" 6:37-6:43, high-bar half (MediaPipe, two reps); front view 11:28-11:43.
  // knee = bend; lean = trunk from vertical, less the 3 deg by which the shoulder sits ahead of the hip when upright
  squat: { stance: 0.34, toeOut: 27, load: 0.6, gripX: 0.35,
    pose: track({ lean: [[0, 0], [.17, 2.5], [.37, 8], [.55, 17], [.71, 24.5], [.8, 28], [.9, 31], [1, 32.5]], knee: [[0, 5], [1, 131]], neck: [[0, 0], [1, -10]], head: [[0, 0], [1, -9]] }),
    over: p => -0.02 * Math.min(1, 2 * p), bar: onChest(BACK), arms: { wrist: 0, flexW: 12, bend: [10, 150], side: [-19, 30], sideW: .3, axisTol: 1, elbow: [.24, -.96, -.1], elbowFrame: 'chest', elbowW: .15, starts: [[-.1, 0, -2.2, 2.4, -.6, .3, -.3]] } },
  deadlift: { stance: 0.30, toeOut: 12, load: 0.8, gripX: 0.27,
    pose: track({ lean: [[0, -2], [.5, 48], [1, 62]], knee: [[0, 5], [.5, 22], [1, 62]], neck: [[0, 0], [1, -15]], head: [[0, 0], [1, -8]] }),
    bar: hang(0.625, p => 0.03 - 0.03 * p, 0.27), arms: { bend: [2, 9], flexW: 8, fore: 30, foreW: 12 } },
  'overhead-press': { stance: 0.30, toeOut: 12, load: 0.35, gripX: 0.25,
    pose: track({ lean: [[0, -8], [.45, -8], [1, 0]], knee: [[0, 3], [1, 3]], neck: [[0, -6], [.5, -6], [1, 6]], head: [[0, 0], [1, 0]] }),
    bar: (p, { cfg }) => new V(0, 1.44 + 0.66 * p, cfg.mid + 0.06 - 0.06 * p), arms: { flex: [-45, 20], flexW: 15, bend: [3, 145], fore: 50, foreW: 25 } },
  'barbell-row': { stance: 0.32, toeOut: 12, load: 0.45, gripX: 0.33,
    pose: track({ lean: [[0, 65], [1, 65]], knee: [[0, 35], [1, 35]], neck: [[0, -15], [1, -15]], head: [[0, -5], [1, -5]] }),
    bar: hang(p => 0.625 - 0.36 * p, p => 0.02 - 0.08 * p, 0.33), arms: { bend: [3, 130] } },
  'barbell-curl': { stance: 0.30, toeOut: 12, load: 0.3, gripX: 0.27, palmUp: true,
    pose: track({ lean: [[0, 1], [1, -1]], knee: [[0, 4], [1, 4]] }),
    bar: (p, { chest }) => { const S = shoulder(chest), e = (8 + 122 * p) * Math.PI / 180, u = (2 + 18 * p) * Math.PI / 180, E = S.clone().add(new V(0, -Math.cos(u) * 0.276, Math.sin(u) * 0.276)); return new V(0, E.y - Math.cos(u + e) * 0.35, E.z + Math.sin(u + e) * 0.35); }, arms: { bend: [4, 145] } },
};
