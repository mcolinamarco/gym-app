// Smith machine, shared by every exercise that uses one: a barbell that can only slide along two sloping rails.
// x = to the lifter's left, y = up, z = the way the front of the machine faces. The rails lean back as they go up, so the bar
// moves forward a little on its way down. Sizes are judgement, set from common commercial machines.
//   smithMachine(material, { at: { y, z }, ...options }) -> {
//     bar       group centred on the bar (x along it); put it at (0, y, z(y)) every frame, or call setBar(y)
//     frame     rails, posts, beams and lock pins; does not move
//     z(y)      where the rails put the bar's centre when it is at height y
//     solids()  rails as supports for tools/contact.mjs: nothing of the body may enter them
//     size      { barR, inner, railX, plateR, plateX: [from, to] } in metres, for clearance checks
//   }
import * as THREE from 'three';
import { BAR } from '../core/props-barbell.js';
import { makeBar } from './standing-barbell-common.js';

export const SMITH = {
  tilt: 7,                    // rail slope, degrees from upright
  railX: 0.59, beam: 0.05,    // middle of each rail from the centre line; thickness of rails, posts and beams
  top: 2.05,                  // height of the top beam
  plates: [[0.225, 0.05]],    // each side, from the collar out: [radius, thickness]
  behind: 0.565,              // rear posts, behind the rail (measured at the top)
  ahead: 0.35,                // floor beams reach this far ahead of the rail's foot
  pins: 8,                    // lock pins on each rail
};

export function smithMachine(material, { at, ...options }) {
  const o = { ...SMITH, ...options }, a = o.tilt * Math.PI / 180, W = o.beam, lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -a);
  const z = y => at.z + (at.y - y) * Math.tan(a), OFF = 0.055;   // the rail stands this far behind the bar, which hangs on it by a carriage
  const frame = new THREE.Group(), bar = makeBar(material, o.plates), mid = (o.top + W) / 2, len = (o.top - W) / Math.cos(a), rear = z(o.top) - OFF - o.behind, front = z(0) - OFF + o.ahead;
  const box = (to, w, h, d, x, y, zz, turned) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, zz); if (turned) m.quaternion.copy(lean); to.add(m); };
  for (const s of [-1, 1]) {
    const x = s * o.railX;
    box(frame, W, len, W, x, mid, z(mid) - OFF, true);                                          // rail
    box(frame, W, W, front - rear, x, W / 2, (front + rear) / 2);                               // floor beam
    box(frame, W, o.top, W, x, o.top / 2, rear);                                                // rear post
    box(frame, W, W, o.behind, x, o.top, rear + o.behind / 2);                                  // top beam
    for (let k = 0; k < o.pins; k++) { const y = 0.35 + k * (o.top - 0.6) / Math.max(1, o.pins - 1); box(frame, 0.02, 0.02, 0.05, x, y, z(y) - OFF - W / 2 - 0.025, true); }   // lock pins, behind the rail
    box(bar, 0.075, 0.12, 0.085, x, 0, -0.045, true);                                           // carriage
  }
  for (const y of [W / 2, o.top]) box(frame, 2 * o.railX, W, W, 0, y, rear);                    // cross beams, at the back
  const plateFrom = BAR.inner + 0.032;
  return {
    bar, frame, z, setBar(y) { bar.position.set(0, y, z(y)); },
    solids: () => [-1, 1].map(s => ({ name: 'rail', box: { c: [s * o.railX, mid, z(mid) - OFF], half: [W / 2, len / 2, W / 2], q: lean.toArray() }, parts: /^$/ })),
    size: { barR: BAR.r, inner: BAR.inner, railX: o.railX, plateR: Math.max(...o.plates.map(p => p[0])), plateX: [plateFrom, plateFrom + o.plates.reduce((n, p) => n + p[1] + 0.001, 0)] },
  };
}
