// A planted foot must not slide on the floor: the ball of the front foot stays where it landed until it steps off again.
import * as THREE from 'three';
import { TABLE } from './table.js';
const v = new THREE.Vector3(), seen = {};
export function extra(rig, inst, P, t) {
  const u = t / TABLE.seconds * 2, out = [];
  for (const [s, at] of [['L', u], ['R', (u + 1) % 2]]) { // each foot: planted from its landing (LAND - 1) to a step and a bit later
    const w = (at + 1 - TABLE.land - .08 + 2) % 2, down = 1 + TABLE.off - TABLE.land - .08; if (w > down) continue;
    const z = rig.bones[rig.bi['toes' + s]].getWorldPosition(v).z + inst.walked(t), k = s, near = seen[k] === undefined ? z : z - Math.round((z - seen[k]) / (2 * TABLE.step)) * 2 * TABLE.step; seen[k] ??= z;
    if (Math.abs(near - seen[k]) > 0.004) out.push([`${s} foot slides on the floor (mm)`, (near - seen[k]) * 1000]);
  }
  return out;
}
