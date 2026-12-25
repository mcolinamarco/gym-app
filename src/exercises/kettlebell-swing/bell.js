// Kettlebell held by the top of its handle. Its own frame: origin on the middle of the handle's top bar, x along that bar, ball below.
// Sizes: ball 21 cm across (about a 24 kg cast-iron bell). A two-hand bell has a bar wide enough for two whole hands (judgement).
import * as THREE from 'three';
const base = { r: 0.016, R: 0.105, drop: 0.185, corner: 0.03 };
export const SWING_BELL = { ...base, hs: 0.132, hand: 0.066 }, CARRY_BELL = { ...base, hs: 0.078, hand: 0 };
export function makeBell(material, K) {
  const g = new THREE.Group(), v = (x, y) => new THREE.Vector3(x, y, 0), path = new THREE.CurvePath(), c = K.corner, w = K.R * 0.9, y = -K.drop + K.R * 0.4;
  path.add(new THREE.LineCurve3(v(-w, y), v(-K.hs, -c))); path.add(new THREE.QuadraticBezierCurve3(v(-K.hs, -c), v(-K.hs, 0), v(-K.hs + c, 0))); path.add(new THREE.LineCurve3(v(-K.hs + c, 0), v(K.hs - c, 0)));
  path.add(new THREE.QuadraticBezierCurve3(v(K.hs - c, 0), v(K.hs, 0), v(K.hs, -c))); path.add(new THREE.LineCurve3(v(K.hs, -c), v(w, y)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 72, K.r, 20), material));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(K.R, 40, 28), material); ball.position.y = -K.drop; g.add(ball);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 32), material); foot.position.y = -K.drop - K.R + 0.012; g.add(foot);
  return g;
}
// depth of a point of the bell's own frame inside the ball or the two side arms of the handle, in metres (0 = outside)
export function insideBell(l, K) {
  const w = K.R * 0.9, y0 = -K.drop + K.R * 0.4, ax = Math.abs(l.x), dx = K.hs - w, dy = -K.corner - y0, L = dx * dx + dy * dy, t = Math.min(1, Math.max(0, ((ax - w) * dx + (l.y - y0) * dy) / L));
  return Math.max(0, K.R - Math.hypot(l.x, l.y + K.drop, l.z), K.r - Math.hypot(ax - w - t * dx, l.y - y0 - t * dy, l.z));
}
