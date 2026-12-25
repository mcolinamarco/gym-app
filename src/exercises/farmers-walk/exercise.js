// Farmer's walk with two kettlebells; see tools/dynamic/farmers-walk.mjs. The view travels along at the walker's average speed,
// so the floor (thin strips across the path) runs back underneath and a planted foot stays on its strip. One loop is two steps.
import * as THREE from 'three';
import { handGrip, gripMarker } from '../../core/hand-grip.js';
import { movingExercise, FLOOR } from '../moving-common.js';
import { makeBell, CARRY_BELL as BELL } from '../kettlebell-swing/bell.js';
import { TABLE } from './table.js';
const LEN = TABLE.seconds, SPEED = 2 * TABLE.step / LEN, GAP = TABLE.step / 2, SPAN = 1.3, STRIP = 0.02, V = THREE.Vector3, mod = (a, b) => ((a % b) + b) % b;
export default movingExercise({
  table: TABLE, grip: handGrip('db32'), id: 'farmers-walk', name: "Farmer's walk", style: 'Two kettlebells', note: 'Measured from an E3 Rehab video',
  aria: '3D figure walking with a kettlebell in each hand. Drag to rotate, pinch or scroll to zoom.',
  legend: [['Forearms', 1], ['Traps', .8], ['Glute med', .6], ['Obliques', .5], ['Calves', .5]], weights: { fflex: 1, trap: .8, gmed: .6, obl: .5, gastl: .5, gastm: .5, sol: .5, erec: .4, vl: .3, vm: .3 },
  scrubLabel: 'Two steps', scrubAria: 'Scrub through two steps', camera: { pos: [3.5, 1.3, 2.6], target: [0, 0.9, 0], minDistance: 0.8, orbit: { r: 4.4, y: 1.1, cz: 0 } },
  phases: [0, 1].flatMap(i => { const [a, b] = i ? ['Right', 'left'] : ['Left', 'right'], t = u => (i + u) * LEN / 2; return [[t(TABLE.off - 1), `${a} heel lands, both feet down`], [t(1), `${a} foot down, ${b} leg swings through`]]; }),
  supports: [{ name: 'floor', plane: FLOOR, parts: /^(foot|toes)/, need: true }],
  setup(rig, material) {
    const bells = {}, marks = {}; for (const s of ['L', 'R']) { const m = marks[s] = gripMarker(rig, s, 'db32'); bells[s] = makeBell(material, BELL); if (!m.parent) rig.bones[rig.bi['hand' + s]].add(m); }
    const floor = new THREE.Group(), strips = []; for (let z = -SPAN; z < SPAN; z += GAP) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.004, STRIP), material); m.position.y = -0.002; strips.push(m); floor.add(m); }
    return {
      placed: [bells.L, bells.R, floor], bells, bellSize: BELL, floorSpeed: -SPEED,
      show(f, t) {
        for (const s of ['L', 'R']) { const b = bells[s], a = new V(1, 0, 0).applyQuaternion(marks[s].getWorldQuaternion(new THREE.Quaternion())); if (a.z > 0) a.negate(); marks[s].getWorldPosition(b.position); b.quaternion.setFromUnitVectors(new V(1, 0, 0), a); b.updateMatrixWorld(true); }
        const total = strips.length * GAP; strips.forEach((m, i) => { m.position.z = mod(i * GAP - SPEED * t, total) - total / 2; m.scale.z = Math.max(0.001, Math.min(1, (total / 2 - Math.abs(m.position.z)) / 0.1)); });
      },
      loads: () => ['L', 'R'].map(s => ({ name: 'kettlebell ' + s, p: new V(0, -BELL.drop, 0).applyMatrix4(bells[s].matrixWorld), f: [0, -TABLE.load, 0] })),
      handles: s => ({ p: bells[s].position.clone(), a: new V(1, 0, 0).applyQuaternion(bells[s].quaternion), r: BELL.r, grip: 'db32', length: BELL.hs - BELL.corner }),
    };
  },
});
