// Trap bar deadlift, low handles, bumper plates. Measured from Alan Thrall "The Trap Bar Deadlift" (4:22-4:42 side, 5:20-5:40 front).
// Keyframes come from tools/solve-trap-bar.mjs (table.js): knee/trunk curve from the video, balance and grip solved per frame.
import { makeTrapBar } from '../../core/props-trapbar.js';
import { applyGripWrap } from '../../core/grip-wrap.js';
import { GRIPWRAP } from './grip.js';
import { repDepth, repLength, sampleRep } from '../../core/motion.js';
import { TRAPBAR } from './table.js';

// tempo from the video: ~0.7 s standing at lockout, ~0.9 s down, a short reset with the plates on the floor, ~1.1 s up
const TEMPO = [['Lockout', 0.7], ['Lowering', 0.9], ['Plates down', 0.5], ['Pulling', 1.1]];
const GRIP = { L: true, R: true };

export default {
  id: 'trap-bar-deadlift', name: 'Trap bar deadlift', style: 'Low handles', note: 'From Alan Thrall · plates on the floor at the bottom',
  aria: '3D figure for the trap bar deadlift. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Quads', 1], ['Glute max', 1], ['Hamstrings', .7], ['Adductors', .6], ['Lower back', .6], ['Traps and grip', .4]],
  weights: { vlL: 1, vlR: 1, vmL: 1, vmR: 1, rfL: .7, rfR: .7, gmaxL: 1, gmaxR: 1, hamL: .7, hamR: .7, addL: .6, addR: .6, erecL: .6, erecR: .6, trap: .4, fflexL: .4, fflexR: .4 },
  curl: 0.55, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [3.3, 1.3, 3.3], target: [0, 0.6, 0], minDistance: 0.8, orbit: { r: 4.2, y: 0.9, cz: 0 } },
  load: 'Trap bar, two bumper plates per side',
  create(rig, material) {
    const bar = makeTrapBar(material);
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(TRAPBAR.frames, d.p, ['bar']), phase: d.phase }; };
    return {
      attached: [], placed: [bar], bar, table: TRAPBAR,
      poseAt: t => frameAt(t).pose,
      update(t) {
        const fr = frameAt(t);
        rig.apply(fr.pose, 0.55, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true);
        bar.position.set(...fr.bar);
        // fingers and thumbs wrapped round the handles (handles run front to back)
        for (const sd of ['L', 'R']) applyGripWrap(rig, sd, GRIPWRAP[sd]);
        return fr.phase;
      },
    };
  },
};
