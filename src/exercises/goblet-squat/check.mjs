// The shared check knows the two horns; this adds the rest of the kettlebell: nothing may be inside the ball or the top of the handle.
import * as THREE from 'three';
import { insideKettlebell } from './kettlebell.js';
const v = new THREE.Vector3();
export function extra(rig, inst, P) { let deep = 0; inst.bell.updateMatrixWorld(true); const m = inst.bell.matrixWorld.clone().invert(); for (let i = 0; i < rig.d.nv; i++) deep = Math.max(deep, insideKettlebell(v.fromArray(P, i * 3).applyMatrix4(m))); return deep > 0.001 ? [['body inside the kettlebell (mm)', deep * 1000]] : []; }
