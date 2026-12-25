// Makes a fast movement obey its own forces. The poses measured from the video are kept as they are; only the hips are moved a
// little (and the trunk tipped a little), frame by frame, until at every moment
//   in the air: the centre of mass falls freely and the spin of the body stays the same
//   on the ground: the push the movement needs comes from inside the feet or hands that are down, and never pulls.
// Each round works out what push is missing (balance() in tools/contact.mjs), then solves one set of equations for the whole loop.
// most: the hardest push allowed, in body weights (or it would rather bounce off the floor in one frame)
// careful: > 0 takes a step back, and a shorter one, whenever a round made things worse (for movements full of straight legs)
// free(k): true where only the hands are down, so the hips may leave the filmed height there as in a jump
//   settle({ n, dt, frame(k, [x, y, z, tip]) (adds these to its hips and lean), contacts(k, P) -> [{ p, n, mu }], loads?(k, out) -> [{ p, f }], grip, rounds, free }) -> { frames, log }
import * as THREE from 'three';
import { rig, pose } from './body.mjs';
import { bodyMass, centreOfMass, balance } from '../contact.mjs';
const V = THREE.Vector3, G = 9.81, D = 180 / Math.PI;
export const mod = (a, b) => ((a % b) + b) % b;
// least squares by the normal equations (Cholesky); rows: [[index, value], ...], b. Unknowns of neighbouring frames only are coupled, except round the loop's end
function solveRows(rows, m) {
  const A = Array.from({ length: m }, () => new Float64Array(m)), y = new Float64Array(m);
  for (const [r, b] of rows) for (const [i, v] of r) { y[i] += v * b; for (const [j, w] of r) if (j <= i) A[i][j] += v * w; }
  const first = A.map(r => r.findIndex(v => v !== 0)); for (let i = 0; i < m; i++) { A[i][i] += 1e-9; for (let j = first[i]; j <= i; j++) { let s = A[i][j]; const a = A[i], c = A[j]; for (let k = Math.max(first[i], first[j]); k < j; k++) s -= a[k] * c[k]; A[i][j] = i === j ? Math.sqrt(s) : s / A[j][j]; } }
  for (let i = 0; i < m; i++) { let s = y[i]; for (let k = first[i]; k < i; k++) s -= A[i][k] * y[k]; y[i] = s / A[i][i]; } for (let i = m - 1; i >= 0; i--) { y[i] /= A[i][i]; for (let k = first[i]; k < i; k++) y[k] -= A[i][k] * y[i]; } return y;
}
export function settle({ n, dt, frame, contacts, loads = () => [], rounds = 12, sideways = false, keep = 0.03, calm = 0.12, tip = 3, free = () => false, most = 99, careful = 0, say = true, start = null }) {
  const w = bodyMass(rig), total = start ?? Array.from({ length: n }, () => [0, 0, 0, 0]), at = (k, d) => mod(k + d, n), c2 = dt * dt * G; let out, best;
  const run = passes => { const mem = {}; let prev = null, r = []; for (const warm of [true, false]) for (let k = warm ? n - 3 : 0; k < n; k++) { const f = frame(k, total[k]), q = pose(f, prev, mem, warm ? 6 : passes); prev = q.pose; if (!warm) { q.com = centreOfMass(q.P, w); q.f = f; q.loads = loads(k, q); r.push(q); } } return r; };
  let trust = Array(n).fill(careful), last = null, nearAir; for (let it = 0; it <= rounds; it++) {
    out = run(2); nearAir = out.map((_, k) => [-3, -2, -1, 0, 1, 2, 3].some(d => free(at(k, d)) || !contacts(at(k, d), out[at(k, d)].P, out[at(k, d)]).length)); let worst = 0, sum = 0; const rows = [];
    for (let k = 0; k < n; k++) { const o = out[k], a = out[at(k, -1)], b = out[at(k, 1)], push = new V(), turn = new V(), acc = new V(), r = new V(); let I = 0, M = 1;
      const add = m => { push.addScaledVector(acc, -m); turn.addScaledVector(r.clone().cross(acc), -m); };
      for (let i = 0; i < w.length; i++) { const j = i * 3; acc.set(a.P[j] + b.P[j] - 2 * o.P[j], a.P[j + 1] + b.P[j + 1] - 2 * o.P[j + 1], a.P[j + 2] + b.P[j + 2] - 2 * o.P[j + 2]).divideScalar(c2); r.fromArray(o.P, j).sub(o.com); I += w[i] * (r.y * r.y + r.z * r.z); add(w[i]); }
      o.loads.forEach((l, i) => { acc.copy(a.loads[i].p).add(b.loads[i].p).addScaledVector(l.p, -2).divideScalar(c2); r.copy(l.p).sub(o.com); add(-l.f[1]); M -= l.f[1]; });
      const on = contacts(k, o.P, o), B = balance({ com: o.com, loads: o.loads, contacts: on, push, turn }), Fc = new V(); for (const [, f] of Object.entries(B.carried)) Fc.add(f);
      // what is missing, as force and turning: need minus the best push the contacts can give
      const e = B.missing; o.e = e; o.miss = B.miss; o.force = Fc; const extra = Math.max(0, Fc.y - most); e[1] += extra; o.miss += extra; o.air = !on.length; worst = Math.max(worst, o.miss); sum += o.miss;
      const W = o.air || free(k) ? 4 : o.miss > 0.004 ? 1.5 : 0.12, hp = o.hips.clone().sub(o.com), ry = -hp.y, rz = -hp.z; // centre of mass from the hips
      // unknowns v = [x, y, z (m), tip (10 deg)]; the body turns about the hips, so tipping also shifts the centre of mass
      const tipU = 10 / D, second = (i, s) => [[at(k, -1) * 4 + i, s / c2], [k * 4 + i, -2 * s / c2], [at(k, 1) * 4 + i, s / c2]];
      // force needed: M x acceleration
      if (sideways) rows.push([second(0, W * M), -W * e[0]]);
      rows.push([[...second(1, W * M), ...second(3, -W * rz * tipU)], -W * e[1]], [[...second(2, W * M), ...second(3, W * ry * tipU)], -W * e[2]]);
      // turning about x: I x spin change, plus the ground's push acting further from a centre of mass that has moved: -(v x Fc).x = -(vy Fz - vz Fy)
      const s = W * 1.5; rows.push([[...second(3, s * I * tipU), [k * 4 + 1, s * Fc.z], [k * 4 + 2, -s * Fc.y], [k * 4 + 3, s * tipU * (-rz * Fc.z - ry * Fc.y)]], -s * e[3]]);
      if (sideways) rows.push([[[k * 4, s * Fc.y], [k * 4 + 1, -s * Fc.x]], -s * e[5]]);
      // stay close to the video, move smoothly, stay within reach
      for (let i = 0; i < 4; i++) { const g = i === 3 ? tipU * tip : i === 1 && !nearAir[k] ? 8 : 1;  /* on the ground the height of the hips stays as filmed */ rows.push([[[k * 4 + i, keep * 50 * g * (i === 0 && !sideways ? 1e3 : 1)]], -keep * 50 * g * (i === 3 ? total[k][3] / 10 : total[k][i])]);
        const cur = i === 3 ? j => total[at(k, j)][3] / 10 : j => total[at(k, j)][i]; rows.push([second(i, calm * g), -calm * g * (cur(-1) - 2 * cur(0) + cur(1)) / c2]); }
      for (const [part, over] of Object.entries(o.over)) if (over > 0) { const s = part.slice(-1), leg = part.startsWith('leg'), d = leg ? o['leg' + s].hip.clone().sub(new V(...o.f.feet[s].at)).normalize() : new V(0, 1, 0); rows.push([[[k * 4 + 1, 40 * d.y], [k * 4 + 2, 40 * d.z]], -40 * (over + 0.004)]); }
    }
    const score = worst + sum / n; if (say) console.log(`round ${it}: worst missing push ${(worst * 100).toFixed(1)}% | average ${(sum / n * 100).toFixed(2)}% | hips moved up to ${(Math.max(...total.map(v => Math.hypot(v[0], v[1], v[2]))) * 100).toFixed(1)} cm, trunk tipped up to ${Math.max(...total.map(v => Math.abs(v[3]))).toFixed(1)} deg | worst at frame ${out.reduce((b, o, i) => o.miss > out[b].miss ? i : b, 0)}`);
    if (!best || score < best.score) best = { score, out, total: total.map(v => v.slice()) }; if (it === rounds) break;
    if (careful) { // Levenberg-Marquardt: how good is this round, whole loop together
      const each = out.map((o, k) => o.e.reduce((b, x) => b + Math.min(x * x, 25), 0) + Object.values(o.over).reduce((b, x) => b + (x * 15) ** 2, 0) + total[k].reduce((b, x, i) => b + (keep * (i === 3 ? x / 57 * tip : x)) ** 2, 0)), cost = each.reduce((a, x) => a + x, 0);
      if (last && cost > last.cost) { // shorter steps only around the moments that got worse
        const rise = each.map((x, k) => x - last.each[k]), near = k => { let s = 0; for (let d = -6; d <= 6; d++) s += rise[at(k, d)]; return s; }; for (let k = 0; k < n; k++) if (near(k) > 0) trust[k] *= 5;
        last.total.forEach((v, k) => v.forEach((x, i) => { total[k][i] = x; })); rows.length = 0; rows.push(...last.rows); if (Math.min(...trust) > careful * 1e6) break; } else { trust = trust.map(x => Math.max(careful * 1e-3, x / 3)); last = { cost, each, rows: rows.slice(), total: total.map(v => v.slice()) }; }
      for (let i = 0; i < 4 * n; i++) rows.push([[[i, trust[i >> 2] * (i % 4 === 3 ? 10 / D : 1)]], 0]);
    }
    const v = solveRows(rows, 4 * n), big = v.reduce((m, x, i) => Math.max(m, Math.abs(x) / (i % 4 === 3 ? 0.8 : 0.05)), 1); for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) total[k][i] += (i === 3 ? 10 : 1) * v[k * 4 + i] / big * (careful ? 1 : it > 2 ? Math.max(0.25, 0.7 - 0.04 * Math.max(0, it - 8)) : 1);
  }
  return best;
}
// corners of the patch of skin that touches a level surface, drawn in a little so that the push stays inside it.  groups: vertex lists, one per foot or hand that is down
const UP = new V(0, 1, 0);
export function patch(P, groups, inset = 0.85, mu = 0.5, near = 0.004) {
  const c = []; for (const g of groups) { const y = g.reduce((m, i) => Math.min(m, P[i * 3 + 1]), 9), p = g.filter(i => P[i * 3 + 1] < y + near).map(i => new V().fromArray(P, i * 3)); if (!p.length) continue; const m = p.reduce((a, v) => a.add(v), new V()).divideScalar(p.length);
    for (let a = 0; a < 8; a++) { const d = new V(Math.cos(a * Math.PI / 4), 0, Math.sin(a * Math.PI / 4)); c.push({ p: m.clone().lerp(p.reduce((b, v) => v.dot(d) > b.dot(d) ? v : b, p[0]), inset), n: UP, mu, from: 'floor' }); } } return c;
}
export const part = re => [...Array(rig.d.nv).keys()].filter(i => re.test(rig.names[rig.dom[i]]));
// writes an exercise's table: pose and root of every frame, plus what else the page needs per frame
export async function save(id, how, about, frames) { const fs = await import('fs'), { roundAll, unwind } = await import('./curves.mjs'); fs.writeFileSync(`src/exercises/${id}/table.js`, `// Made by tools/dynamic/${how}\nexport const TABLE = ${JSON.stringify(roundAll({ ...about, frames: unwind(frames) }))};\n`); }
export function report(r, dt, every, more = () => ({})) { console.table(r.out.map((o, k) => ({ t: +(k * dt).toFixed(2), lean: Math.round(o.f.lean), kneeL: Math.round(o.legL.bend), kneeR: Math.round(o.legR.bend), thighL: Math.round(o.legL.thigh), shinL: Math.round(o.legL.shin), miss: +(o.miss * 100).toFixed(1), push: +o.force.y.toFixed(2), ...more(o, k) })).filter((_, k) => k % every === 0)); }
