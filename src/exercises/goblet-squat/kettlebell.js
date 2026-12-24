// Kettlebell held by the horns. Its own frame: origin midway between the two hands, y up along the horns.
// Sizes: ball 20 cm across (about a 24 kg cast-iron bell). The horns are upright and 13 cm apart so a whole hand fits on each (judgement).
import * as THREE from 'three';
export const KBELL = { hs: 0.066, r: 0.016, R: 0.1, ballY: -0.14, low: -0.07, top: 0.078, corner: 0.034 };
export function makeKettlebell(material) {
  const g = new THREE.Group(), K = KBELL, v = (x, y) => new THREE.Vector3(x, y, 0), path = new THREE.CurvePath(), c = K.corner;
  path.add(new THREE.LineCurve3(v(-K.hs, K.low), v(-K.hs, K.top - c))); path.add(new THREE.QuadraticBezierCurve3(v(-K.hs, K.top - c), v(-K.hs, K.top), v(-K.hs + c, K.top)));
  path.add(new THREE.LineCurve3(v(-K.hs + c, K.top), v(K.hs - c, K.top))); path.add(new THREE.QuadraticBezierCurve3(v(K.hs - c, K.top), v(K.hs, K.top), v(K.hs, K.top - c)));
  path.add(new THREE.LineCurve3(v(K.hs, K.top - c), v(K.hs, K.low)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 60, K.r, 20), material));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(K.R, 40, 28), material); ball.position.y = K.ballY; g.add(ball);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 32), material); foot.position.y = K.ballY - K.R + 0.012; g.add(foot);
  return g;
}
// depth of a point of the bell's own frame inside the ball or the top of the handle, in metres (0 = outside)
export function insideKettlebell(l) {
  const K = KBELL, ball = K.R - Math.hypot(l.x, l.y - K.ballY, l.z), top = Math.abs(l.x) < K.hs - K.corner ? K.r - Math.hypot(l.y - K.top, l.z) : 0;
  return Math.max(0, ball, top);
}
