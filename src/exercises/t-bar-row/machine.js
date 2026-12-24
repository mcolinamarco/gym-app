// Plate-loaded T-bar row machine without a chest pad, after the one in the coach's video: a lever that pivots behind the heels and
// runs between the feet, a wide straight handle standing on it, a plate on its front end, and a platform to stand on.
// The layout is from the video; the sizes are judgement, chosen to fit this body.
import * as THREE from 'three';
import { beam, box, rod } from '../leg-machines.js';
export const PLATFORM = { h: 0.22, c: [0, 0.06], w: 0.72, d: 0.46 };
export const OFF = 0.13, FRONT = 0.42, PLATE = { r: 0.16, t: 0.035 }, HANDLE = 0.46;   // handle above the beam, beam beyond the handle, plate, half the handle
export function makeMachine(mat, { pivot, lever: L }) {
  const base = new THREE.Group(), arm = new THREE.Group(), P = PLATFORM, [, py, pz] = pivot;
  box(base, mat, [P.w, 0.03, P.d], [0, P.h - 0.015, P.c[1]]);
  for (const x of [-1, 1]) { box(base, mat, [0.05, P.h - 0.03, P.d - 0.04], [x * (P.w / 2 - 0.05), (P.h - 0.03) / 2, P.c[1]]); box(base, mat, [0.05, py + 0.05, 0.07], [x * 0.09, (py + 0.05) / 2, pz]); box(base, mat, [0.05, 0.05, P.c[1] - P.d / 2 - pz], [x * 0.09, 0.025, (P.c[1] - P.d / 2 + pz) / 2]); }
  box(base, mat, [0.7, 0.05, 0.07], [0, 0.025, pz]); rod(base, mat, [-0.13, py, pz], [0.13, py, pz], 0.025);
  // the lever, drawn lying along z from the pivot; the handle's axis is L away from the pivot
  const reach = Math.sqrt(L * L - OFF * OFF), end = reach + FRONT;
  beam(arm, mat, [0, 0, 0.03], [0, 0, end - 0.16], 0.055); rod(arm, mat, [0, 0, end - 0.17], [0, 0, end], 0.025); beam(arm, mat, [0, 0, reach + 0.04], [0, OFF - 0.012, reach], 0.04);
  rod(arm, mat, [-HANDLE, OFF, reach], [HANDLE, OFF, reach], 0.014); const pl = rod(arm, mat, [0, 0, end - 0.15], [0, 0, end - 0.15 + PLATE.t], PLATE.r); pl.name = 'plate';
  arm.position.set(...pivot); arm.tilt = Math.atan2(OFF, reach); arm.reach = reach; arm.end = end;
  return { base, arm };
}
