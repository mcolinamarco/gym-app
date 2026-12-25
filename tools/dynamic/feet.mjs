// A foot that stands, leaves and lands again, for a whole loop.
//   footPlan(side, T, stands) with stands = [{ from, to, x, z, y: height of the surface, pitch(t): heel up in degrees }, ...] in order (the first may start before 0)
//   and via: [[share of the time in the air, z, y (ankle), pitch], ...] on the way to the next stand.  Returns t -> { at, pitch, flat, out, on? }
import { onBall, onHeel } from './body.mjs'; import { spline } from './curves.mjs';
// (a rolling foot stands 0.6 mm high, so that halfway between two frames its toes don't dip into the floor)
const mod = (a, b) => ((a % b) + b) % b;
export function footPlan(s, T, out, stands) {
  const m = s === 'L' ? 1 : -1, spot = (S, t) => { const a = S.pitch?.(t) ?? 0; return { at: (a < 0 ? onHeel : onBall)(s, m * S.x, S.z, a, out, S.y ?? 0), pitch: a }; };
  const air = stands.map((A, i) => { const last = i === stands.length - 1, B = stands[(i + 1) % stands.length], end = B.from + (last ? T : 0), D = end - A.to, a = spot(A, A.to), b = spot(B, B.from), e = 1e-4, a0 = spot(A, A.to - e), b1 = spot(B, B.from + e), via = A.via ?? [];
    const line = (g, v) => { const v0 = (g(a) - g(a0)) / e * D, v1 = (g(b1) - g(b)) / e * D; return spline([[0, g(a)], ...via.map(k => [k[0], v(k)]), [1, g(b)]], v0, v1); };
    return { from: A.to, end, D, x: line(o => o.at[0], k => a.at[0] + (b.at[0] - a.at[0]) * k[0]), z: line(o => o.at[2], k => k[1]), y: line(o => o.at[1], k => k[2]), p: line(o => o.pitch, k => k[3]) }; });
  return t => { t = mod(t, T); for (const S of stands) for (const c of [0, T, -T]) if (t + c >= S.from - 1e-9 && t + c <= S.to + 1e-9) { const o = spot(S, t + c); return { ...o, flat: o.pitch < 0 ? 0 : 1, out, on: (S.y ?? 0) + (o.pitch > 1 ? .0006 : 0) }; }
    for (const A of air) for (const c of [0, T]) if (t + c > A.from && t + c < A.end) { const u = (t + c - A.from) / A.D, near = Math.max(0, 1 - Math.min(u, 1 - u) / .3); return { at: [A.x(u), A.y(u), A.z(u)], pitch: A.p(u), flat: near * near * (3 - 2 * near), out, near: near * near * (3 - 2 * near), slack: true }; }
    throw new Error('no plan at ' + t); };
}
