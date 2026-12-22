// Single-leg Romanian deadlift, left leg standing, dumbbell in the right hand.
// Keyframes: Mike Robertson video; arms: Prehab Guys. Whole-body keyframes in table.js (tools/fit-body.mjs).
import { makeDumbbell, attachGrip } from '../../core/props.js';
import { handGrip } from '../../core/hand-grip.js';
import { repDepth, repLength, sampleRep } from '../../core/motion.js';
import { SLRDL } from './table.js';

const TEMPO = [['Top', 0.5], ['Lowering', 3.0], ['Bottom', 0.5], ['Rising', 2.0]];
const CURL = 0.55, GRIP = handGrip('db32', 'R');

export default {
  id: 'single-leg-rdl', name: 'Single-leg RDL', style: 'Left leg standing', note: 'Video keyframes from Mike Robertson · arms from Prehab Guys',
  aria: '3D figure for the single-leg Romanian deadlift. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Hamstrings', 1], ['Glute max', 1], ['Glute med', 1], ['Adductors', .6], ['Lower back', .5]],
  weights: { hamL: 1, gmaxL: 1, gmedL: .85, addL: .55, erecL: .5, erecR: .5, gastlL: .3, gastmL: .3, hamR: .25, gmaxR: .35, gmedR: .2 },
  curl: CURL, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [3.1, 1.3, 4.1], target: [0, 0.4, 0], minDistance: 0.8, orbit: { r: 3.6, y: 0.7, cz: 0 } },
  load: 'Dumbbell in the right hand',
  create(rig, material) {
    const db = attachGrip(rig, makeDumbbell(material));
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(SLRDL.frames, d.p), phase: d.phase }; };
    return {
      attached: [db], placed: [], dumbbells: { R: db }, table: SLRDL,
      poseAt: t => frameAt(t).pose,
      update(t) {
        const fr = frameAt(t);
        rig.apply(fr.pose, CURL, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true);
        return fr.phase;
      },
    };
  },
};
