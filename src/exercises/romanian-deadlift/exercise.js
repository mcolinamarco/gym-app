// Romanian deadlift, two legs, barbell with one 450 mm bumper per side.
// Keyframes from Alan Thrall "How To: Romanian DL" (side-on); stance, grip and arms from Alan's
// "Stiff Leg Deadlift vs Romanian Deadlift" (front three-quarter). Per-frame thigh lean (balance), hands on the bar
// and bar position come from tools/solve-rdl.mjs (table.js).
import { repLength, repDepth, sampleRep } from '../../core/motion.js';
import { makeRdlBarbell } from './props.js';
import { GRIP, CURL } from './poses.js';
import { RDL } from './table.js';

// tempo (judgement): Alan's clips are cut and sped up, so a controlled lifting tempo is used:
// short top pause, 3 s lowering, brief turnaround (Alan: "without pausing at the bottom"), 2 s up
const TEMPO = [['Top', 0.5], ['Lowering', 3.0], ['Bottom', 0.2], ['Rising', 2.0]];

export default {
  id: 'romanian-deadlift', name: 'Romanian deadlift', style: 'Barbell, both legs', note: 'Video keyframes from Alan Thrall',
  aria: '3D figure for the barbell Romanian deadlift. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Hamstrings', 1], ['Glute max', 1], ['Adductors', .6], ['Lower back', .5]],
  weights: { hamL: 1, hamR: 1, gmaxL: 1, gmaxR: 1, addL: .55, addR: .55, erecL: .5, erecR: .5, gastlL: .2, gastmL: .2, gastlR: .2, gastmR: .2 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.78, 0.1], minDistance: 0.8, orbit: { r: 4.8, y: 1.1, cz: 0.1 } },
  load: 'Barbell, one 450 mm bumper per side',
  create(rig, material) {
    const bar = makeRdlBarbell(material);
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(RDL.frames, d.p, ['bar']), phase: d.phase }; };
    return {
      attached: [], placed: [bar], bar, table: RDL,
      poseAt: t => frameAt(t).pose,
      update(t) {
        const fr = frameAt(t);
        rig.apply(fr.pose, CURL, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true);
        bar.position.set(...fr.bar);
        return fr.phase;
      },
    };
  },
};
