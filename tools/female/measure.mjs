// Measures the female body against published measurements of women 167.6 cm (5 ft 6) tall.
// Usage: node tools/female/measure.mjs <body file>...   (several files print side by side)
//   ANSUR II 2012 (US Army survey, public data): median of the 367 women within 2 cm of that; "lean" = the 76 of them
//   whose waist is under 0.47 of their height, the closest group in the data to our athletic figure.
//   de Leva 1996 (J Biomech 29:1223) table 4, women, joint to joint, scaled from 173.5 cm.
import * as THREE from 'three';
import path from 'path';
import { pathToFileURL } from 'url';
import { Rig, decode } from '../../src/core/rig.js';
const V = THREE.Vector3;
export function slicer(rig) { // tape length, width and depth of the skin where a plane cuts it
  const ix = rig.d.idx, nm = i => rig.names[rig.dom[i]];
  return (P, at, ax, ok) => {
    const x = Math.abs(ax.y) > .99 ? new V(1, 0, 0) : new V(1, 0, 0).cross(ax).normalize(), y = ax.clone().cross(x), pts = [], v = i => new V().fromArray(P, i * 3).sub(at);
    for (let t = 0; t < ix.length; t += 3) { const T = [ix[t], ix[t + 1], ix[t + 2]]; if (!T.every(i => ok.test(nm(i)))) continue; const q = T.map(v), h = q.map(p => p.dot(ax));
      for (let k = 0; k < 3; k++) { const a = h[k], b = h[(k + 1) % 3]; if ((a < 0) !== (b < 0)) { const p = q[k].clone().lerp(q[(k + 1) % 3], a / (a - b)); pts.push([p.dot(x), p.dot(y)]); } } }
    if (pts.length < 6) return { girth: 0, width: 0, depth: 0, max: 0 };
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const s = []; for (const p of L) { while (s.length > 1 && c(s.at(-2), s.at(-1), p) <= 0) s.pop(); s.push(p); } s.pop(); return s; };
    const hull = [...half(pts), ...half([...pts].reverse())]; let g = 0, m = 0; hull.forEach((p, i) => { const q = hull[(i + 1) % hull.length]; g += Math.hypot(p[0] - q[0], p[1] - q[1]); for (const r of hull) m = Math.max(m, Math.hypot(p[0] - r[0], p[1] - r[1])); });
    const r = k => Math.max(...pts.map(p => p[k])) - Math.min(...pts.map(p => p[k])); return { girth: g * 100, width: r(0) * 100, depth: r(1) * 100, max: m * 100 };
  };
}
export function measure(META, BODY) {
  const rig = new Rig(META, decode(META, BODY)), P = rig.d.pos, H = n => rig.H[rig.bi[n + 'L']], d = (a, b) => H(a).distanceTo(H(b)) * 100, sl = slicer(rig), nv = rig.d.nv, UP = new V(0, 1, 0);
  const along = (a, b, t0, t1, ok, pick, side = 'L') => { const H = n => rig.H[rig.bi[n + side]]; let r = null; for (let t = t0; t <= t1 + 1e-9; t += .03) { const s = sl(P, H(a).clone().lerp(H(b), t), H(b).clone().sub(H(a)).normalize(), ok); if (s.girth && (!r || pick(s.girth, r.girth))) r = s; } return r; };
  const more = (a, b) => a > b, less = (a, b) => a < b, trunk = /^(hips|spine|chest|thigh)/, level = (y0, y1, pick, key = 'girth') => { let r = null; for (let y = y0; y <= y1; y += .01) { const s = sl(P, new V(0, y, 0), UP, trunk); if (!r || pick(s[key], r[key])) r = { ...s, y }; } return r; };
  const hip = H('thigh').y, waist = level(hip + .08, hip + .3, less), seat = level(hip - .1, hip + .08, more), sh = H('upperarm').y, bust = level(sh - .2, sh - .1, more);
  const palm = H('f31').clone().sub(H('hand')), kn = sl(P, H('hand').clone().addScaledVector(palm, .97), palm.clone().normalize(), /^(hand|f[2-5]1)L/), f3 = d('f31', 'f32') + d('f32', 'f33') + rig.T[rig.bi.f33L].distanceTo(H('f33')) * 100;
  let top = 0, foot = [9, -9]; for (let i = 0; i < nv; i++) { top = Math.max(top, P[i * 3 + 1]); if (/^(foot|toes)L/.test(rig.names[rig.dom[i]])) { foot[0] = Math.min(foot[0], P[i * 3 + 2]); foot[1] = Math.max(foot[1], P[i * 3 + 2]); } }
  rig.apply({}, .55, {}); const Q = rig.skinned(); let wide = 0; const all = /./; for (let y = sh - .1; y < sh + .02; y += .01) wide = Math.max(wide, sl(Q, new V(0, y, 0), UP, /^(chest|upperarm|spine)/).width);
  return [['height', top * 100, '167.6'], ['shoulder joint to joint', H('upperarm').x * 200, '35.9 (ANSUR 37.3 across the bone tips, less 0.7 a side)'], ['shoulder breadth over the muscles', wide, '45.6, lean 43.2 (ANSUR)'],
    ['upper arm, shoulder to elbow joint', d('upperarm', 'forearm'), '26.6 (de Leva)'], ['forearm, elbow to wrist joint', d('forearm', 'hand'), '25.5 (de Leva)'], ['wrist to middle knuckle', d('hand', 'f31'), '7.5 (de Leva)'],
    ['hand, wrist to fingertip, straight', d('hand', 'f31') + f3, '18.5, lean 18.4 (ANSUR)'], ['thumb, base joint to tip', d('f11', 'f12') + d('f12', 'f13') + rig.T[rig.bi.f13L].distanceTo(H('f13')) * 100, ''], ['breadth at the knuckles', kn.max, '7.9 (ANSUR)'],
    ['hip joint height', hip * 100, '87.1 (ANSUR, top of the thigh bone)'], ['knee joint height', H('shin').y * 100, '48.2 (de Leva), 45.3-48.1 (ANSUR)'], ['ankle joint height', H('foot').y * 100, '6.5 (ANSUR)'], ['shoulder joint height', sh * 100, '~134 (ANSUR bone tip 137.4, less ~3.5)'], ['foot length', (foot[1] - foot[0]) * 100, '25.3, lean 24.9 (ANSUR)'], ['hip joint to joint', H('thigh').x * 200, ''],
    ['chest girth', bust.girth, '95.7, lean 87.2 (ANSUR)'], ['chest depth', bust.depth, '25.0, lean 22.4 (ANSUR)'], ['chest breadth', bust.width, '27.3, lean 25.9 (ANSUR)'], ['waist girth', waist.girth, '86.6, lean 75.9 (ANSUR, at the navel)'], ['hip breadth', seat.width, '35.8, lean 33.4 (ANSUR)'], ['hip girth', seat.girth, '103.5, lean 96.0 (ANSUR)'],
    ['thigh girth', along('thigh', 'shin', .12, .4, /^(thigh|hips)L/, more).girth, '62.5, lean 57.1 (ANSUR)'], ['calf girth', along('shin', 'foot', .1, .5, /^shinL/, more).girth, '37.9, lean 36.1 (ANSUR)'], ['ankle girth', along('shin', 'foot', .7, .95, /^(shin|foot)L/, less).girth, '21.9, lean 21.3 (ANSUR)'],
    ['upper arm girth', along('upperarm', 'forearm', .4, .8, /^upperarmL/, more).girth, '30.8, lean 28.1 (ANSUR, flexed)'], ['forearm girth', along('forearm', 'hand', .1, .6, /^forearmL/, more).girth, '26.8, lean 25.4 (ANSUR, flexed)'], ['wrist girth', along('forearm', 'hand', .85, 1, /^(forearm|hand)L/, less).girth, '15.8, lean 15.4 (ANSUR)'], ['neck girth', along('neck', 'head', .2, 1, /^(neck|head)/, less, '').girth, '33.3, lean 31.6 (ANSUR)']];
}
if (process.argv[1]?.endsWith('female/measure.mjs')) {
  const all = []; for (const f of process.argv.slice(2)) { const { META, BODY } = await import(pathToFileURL(path.resolve(f))); all.push(measure(META, BODY)); }
  all[0].forEach(([k, , t], i) => console.log(k.padEnd(36), ...all.map(m => m[i][1].toFixed(1).padStart(6)), ' ', t));
}
