// Standing single-leg calf raise: left foot on a flat bumper plate (heel off the back edge), dumbbell in the left hand,
// right hand on a wall. Keyframes measured from E3 Rehab; balance, plate contact and wall hand in table.js (tools/fit-body.mjs).
import { attachGrip } from '../../core/props.js';
import { makeFloorPlate } from '../../core/props-barbell.js';
import { handGrip } from '../../core/hand-grip.js';
import { repDepth, repLength, sampleRep } from '../../core/motion.js';
import { addSoleus } from '../seated-calf-raise/exercise.js';
import { makeBigDumbbell, makeWall } from './props.js';
import { FLAT_HAND } from '../../core/hand-rest-data.js';
import { SCR } from './table.js';

// tempo from the video (about 1.4 s up, 0.3 s at the top, 1 s down, 0.6 s in the stretch)
const TEMPO = [['Top squeeze', 0.3], ['Lowering', 1.0], ['Bottom stretch', 0.6], ['Rising', 1.4]];
const GRIP = { ...handGrip('db32', 'L'), R: FLAT_HAND.R };

export default {
  id: 'standing-calf-raise', name: 'Standing calf raise', style: 'Single leg, dumbbell, off a plate', note: 'From E3 Rehab reference · left leg working',
  aria: '3D figure for the standing single-leg calf raise. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Gastrocnemius', 1], ['Soleus', .8]],
  // knee straight: gastrocnemius and soleus both work (E3 Rehab); only the standing leg
  weights: { gastmL: 1, gastlL: 1, solL: .8 },
  curl: SCR.curl, grip: GRIP, length: repLength(TEMPO), tempo: TEMPO,
  camera: { pos: [3.6, 1.4, 3.0], target: [0, 0.88, 0.1], minDistance: 0.8, orbit: { r: 4.4, y: 1.1, cz: 0.1 } },
  load: 'Dumbbell in the left hand',
  prepareRig: addSoleus,
  create(rig, material) {
    const db = attachGrip(rig, makeBigDumbbell(material), 'L');
    const plate = makeFloorPlate(material); plate.position.set(SCR.plateX, 0, SCR.plateZ);
    const wall = makeWall(material, SCR.wallX, SCR.wallZ);
    // cutaway: hide the wall while the camera is behind it, so it never blocks the view (the plate is always drawn)
    plate.traverse(o => { if (o.isMesh) o.onBeforeRender = (r, s, cam) => { wall.visible = cam.position.x > SCR.wallX; }; });
    const frameAt = t => { const d = repDepth(TEMPO, t); return { ...sampleRep(SCR.frames, d.p), phase: d.phase }; };
    return {
      attached: [db], placed: [plate, wall], bigDumbbell: db, table: SCR,
      poseAt: t => frameAt(t).pose,
      update(t) {
        const fr = frameAt(t);
        rig.apply(fr.pose, SCR.curl, GRIP); rig.root.position.set(...fr.root); rig.root.updateMatrixWorld(true);
        return fr.phase;
      },
    };
  },
};
