// EZ curl bar and preacher bench. The bench is placed by table.js where the body touches it. Sizes are judgement: a common EZ bar
// (1.2 m, 28 mm, grips bent about 20 degrees) and a common preacher bench.
import * as THREE from 'three';
import { beam, box } from '../leg-machines.js';
const V = THREE.Vector3, R = Math.PI / 180;
export const GRIP_X = 0.19, BAR_R = 0.014, PLATE = { r: 0.14, t: 0.03, x: 0.42 };
const BENDS = [[0, 0.022], [0.06, 0.022], [0.1125, -0.028], [0.2675, 0.028], [0.32, 0], [0.39, 0]];   // half the bar: out from the middle, height of the bend
export const SLOPE = Math.atan2(0.056, 0.155);
export function makeEzBar(mat) {
  const g = new THREE.Group(), rod = (a, b, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 28), mat); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
  for (const s of [-1, 1]) { const at = ([x, y]) => new V(s * x, y, 0);
    BENDS.slice(1).forEach((b, i) => { rod(at(BENDS[i]), at(b), BAR_R); const j = new THREE.Mesh(new THREE.SphereGeometry(BAR_R, 20, 12), mat); j.position.copy(at(b)); g.add(j); });
    rod(at([0.39, 0]), at([0.415, 0]), 0.03); rod(at([0.415, 0]), at([0.6, 0]), 0.025); rod(at([PLATE.x, 0]), at([PLATE.x + PLATE.t, 0]), PLATE.r); rod(at([PLATE.x + PLATE.t + 0.002, 0]), at([PLATE.x + PLATE.t + 0.022, 0]), 0.04); }
  return g;
}
// the arm pad (front, sloping down and away) and the chest pad behind it as blocks { name, c, half, q }, and the seat
const W = 0.31, T = 0.06, DOWN = 0.17, PAST = 0.05;
export function benchBlocks(B) {
  const t = B.seatTilt * R, a = B.padTilt * R, b = B.chestTilt * R, up = [Math.sin(a), Math.cos(a)], dn = [-Math.cos(a), Math.sin(a)], f = [-Math.sin(b), Math.cos(b)], bd = [-Math.cos(b), -Math.sin(b)];
  // the ridge: where the pad's surface meets the chest pad's face
  const det = up[0] * f[1] - up[1] * f[0], ridge = [(B.padAt * f[1] - up[1] * B.chestAt) / det, (up[0] * B.chestAt - f[0] * B.padAt) / det];
  const s0 = T * (f[0] * up[0] + f[1] * up[1]) / (f[0] * dn[0] + f[1] * dn[1]);   // so the pad's lower back edge stays behind the chest pad's face
  const len = (B.elbow[1] - ridge[0]) * dn[0] + (B.elbow[2] - ridge[1]) * dn[1] + PAST, turn = x => [Math.sin(x / 2), 0, 0, Math.cos(x / 2)];
  const at = (o, d, s, n, t) => [0, o[0] + d[0] * s + n[0] * t, o[1] + d[1] * s + n[1] * t];
  return { ridge, len, dn, up,
    pad: { name: 'arm pad', c: at(ridge, dn, (len + s0) / 2, up, -T / 2), half: [W, T / 2, (len - s0) / 2], q: turn(Math.PI / 2 - a) },
    chest: { name: 'chest pad', c: at(ridge, bd, DOWN / 2 + 0.02, f, T / 2), half: [W, DOWN / 2, T / 2], q: turn(b) },
    seat: { name: 'seat', c: [0, Math.cos(t) * (B.seatAt - 0.035) + 0.05 * Math.sin(t), Math.sin(t) * (B.seatAt - 0.035) - 0.05 * Math.cos(t)], half: [0.16, 0.035, 0.15], q: turn(t) } };
}
export function makeBench(mat, B) {
  const g = new THREE.Group(), { pad, chest, seat, dn, up } = benchBlocks(B);
  for (const p of [pad, chest, seat]) { const m = box(g, mat, p.half.map(x => x * 2), p.c); if (p.q) m.quaternion.set(...p.q); m.name = p.name; }
  const under = new V(...pad.c).add(new V(0, -up[0] * 0.05, -up[1] * 0.05)), foot = 0.62;
  beam(g, mat, under.toArray(), [0, 0.05, foot], 0.06); box(g, mat, [0.6, 0.05, 0.07], [0, 0.025, foot]); box(g, mat, [0.06, 0.05, foot + 0.1], [0, 0.025, foot / 2 - 0.05]); box(g, mat, [0.5, 0.05, 0.07], [0, 0.025, -0.1]);
  const under2 = seat.c[1] - 0.03; box(g, mat, [0.06, under2, 0.06], [0, under2 / 2, seat.c[2]]);
  return g;
}
