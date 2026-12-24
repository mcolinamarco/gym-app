// Which skin runs through which, by body part, over the rep. Usage: node tools/standing/clip.mjs <exercise id>
import * as THREE from 'three'; import { check } from '../qa.mjs'; import { rig } from './solve.mjs';
globalThis.QA_DEBUG = true; const ex = (await import(`../../src/exercises/${process.argv[2]}/exercise.js`)).default, inst = ex.create(rig, new THREE.MeshBasicMaterial()), F = inst.table.frames;
for (let k = 0; k < F.length; k += 5) { globalThis.QA_HITS = {}; check(rig, F[k].pose, ex.curl, ex.grip); console.log((k / (F.length - 1)).toFixed(2), JSON.stringify(globalThis.QA_HITS)); }
