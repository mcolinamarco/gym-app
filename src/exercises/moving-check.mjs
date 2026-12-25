// Extra checks of the fast exercises: feet and hands that are down don't slide, nothing is inside a kettlebell, the bell stays off the floor.
import * as THREE from 'three';
import { sliding } from '../../tools/moving.mjs';
import { insideBell } from './kettlebell-swing/bell.js';
const v = new THREE.Vector3(), SLIDE = 0.2;   // metres a second (judgement): rolling from heel to toe shows up as a little of this
export function noSlide(rig, inst, P, t, re, touches = p => p.y < 0.002) { const ids = [...Array(rig.d.nv).keys()].filter(i => re.test(rig.names[rig.dom[i]])), s = sliding(rig, inst, P, t, ids, touches); return s > SLIDE ? [['foot or hand sliding on what it stands on (cm a second)', s * 100]] : []; }
export function bellClear(rig, P, bell, K, own = /^$/) {
  bell.updateMatrixWorld(true); const m = bell.matrixWorld.clone().invert(), hits = {}, out = []; for (let i = 0; i < rig.d.nv; i++) { const n = rig.names[rig.dom[i]], d = insideBell(v.fromArray(P, i * 3).applyMatrix4(m), K); if (d > 0.001 && !own.test(n)) hits[n] = Math.max(hits[n] ?? 0, d); }
  for (const [n, d] of Object.entries(hits)) out.push([`${n} inside the kettlebell (mm)`, d * 1000]);
  const low = new THREE.Vector3(0, -K.drop, 0).applyMatrix4(bell.matrixWorld).y - K.R; if (low < 0) out.push(['kettlebell in the floor (mm)', low * 1000]); return out;
}
