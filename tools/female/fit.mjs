// Second half of the female body: scales build.py's result to 170 cm, corrects the hands, and puts on the sports top and shorts
// (HAIR=1 adds tied-back hair; she is bald like the male by default). Usage: node tools/female/fit.mjs <body made by build.py> <output>
// Clothes and hair are part of the skin itself (smoothed, lifted a few mm and coloured by the renderer), so nothing can poke
// through them in any pose. "wear" holds, per vertex, the distance in to the edge of the top, the shorts and the hair.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), [, , src, out] = process.argv, HAIR = !!process.env.HAIR, HEIGHT = 1.70, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'female-'));
const load = async f => { const { META, BODY } = await import(pathToFileURL(path.resolve(f))); return { META, buf: Buffer.from(BODY, 'base64') }; };
const save = (f, META, buf) => fs.writeFileSync(f, `export const META=${JSON.stringify(META)};\nexport const BODY="${buf.toString('base64')}";\n`);
// 1. height
{ const { META, buf } = await load(src), n = META.nv * 3; let top = 0; for (let i = 1; i < n; i += 3) top = Math.max(top, buf.readFloatLE(i * 4)); const k = HEIGHT / top;
  for (let i = 0; i < n; i++) buf.writeFloatLE(buf.readFloatLE(i * 4) * k, i * 4); for (const a of ['heads', 'tails', 'collar']) META[a] = META[a].map(p => p.map(x => +(x * k).toFixed(5)));
  save(path.join(tmp, 'a.mjs'), META, buf); }
// 2. arms and hands: the male correction with a woman's lengths (upper arm and forearm de Leva; palm so that the whole hand is 18.7)
{ let s = fs.readFileSync(path.join(here, '../body/fit-arms.mjs'), 'utf8'); const put = (a, b) => { if (!s.includes(a)) throw new Error('fit-arms.mjs changed: ' + a); s = s.replace(a, b); };
  put('{ upperarm: 0.298, forearm: 0.284, palm: 0.094 }, NARROW = 0.92', '{ upperarm: 0.270, forearm: 0.259, palm: 0.082 }, NARROW = 0.96'); fs.writeFileSync(path.join(tmp, 'fit.mjs'), s);
  execFileSync('node', [path.join(tmp, 'fit.mjs'), path.join(tmp, 'a.mjs'), path.join(tmp, 'b.mjs')]); }
// 3. clothes and hair
const { META, buf } = await load(path.join(tmp, 'b.mjs')), nv = META.nv, bi = Object.fromEntries(META.bones.map((n, i) => [n, i])), H = n => META.heads[bi[n]];
let o = 0; const cut = n => buf.subarray(o, o += n), pos = Float32Array.from({ length: nv * 3 }, (_, i) => buf.readFloatLE(i * 4)); o = nv * 12;
const si = cut(nv * 4), sw = cut(nv * 4), flag = cut(nv), ib = cut(META.ni * (META.i32 ? 4 : 2)), girdle = cut(nv * 2), idx = Array.from({ length: META.ni }, (_, i) => META.i32 ? ib.readUInt32LE(i * 4) : ib.readUInt16LE(i * 2));
const nm = i => META.bones[si[i * 4]], at = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mixv = (a, b, t) => a + (b - a) * t;
const nb = Array.from({ length: nv }, () => new Set()); for (let t = 0; t < idx.length; t += 3) for (let c = 0; c < 3; c++) nb[idx[t + c]].add(idx[t + (c + 1) % 3]).add(idx[t + (c + 2) % 3]);
const normals = p => { const n = new Float64Array(nv * 3); for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], u = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = [0, 1, 2].map(k => p[c + k] - p[a + k]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) n[q + k] += x[k]; } for (let i = 0; i < nv; i++) { const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) n[i * 3 + k] /= l; } return n; };
let N = normals(pos); const sh = H('upperarmL'), hip = H('thighL'), knee = H('shinL'), head = H('head'), neck = H('neck');
const top = (x, y, armw, back) => { x = Math.abs(x); const band = y - (sh[1] - .215);                                     // under the bust
  const hole = Math.hypot((x - sh[0] - .012) / .82, y - (sh[1] - .012)) - mixv(.088, .098, back), out = (.5 - armw) * .08;
  const scoop = Math.hypot(x / .066, Math.min(0, y - (sh[1] + mixv(.075, .085, back))) / mixv(.125, .085, back)) - 1; const h2 = Math.max(0, .03 - Math.abs(hole - out)); return Math.min(band, Math.min(hole, out) - h2 * h2 / .12, scoop * .07); };
const TH = knee.map((x, k) => x - hip[k]), TL = Math.hypot(...TH);
const shorts = (x, y, z) => { const t = ((Math.abs(x) - hip[0]) * TH[0] + (y - hip[1]) * TH[1] + (z - hip[2]) * TH[2]) / TL; return Math.min(hip[1] + .115 + .10 * Math.max(0, -z - .02) - y, .165 - t); };
// hairline seen from the side, front to nape: forehead, temple, over and behind the ear, nape
const HL = [[.30, .125], [.112, .108], [.082, .082], [.060, .040], [.036, .040], [.014, .030], [-.006, .004], [-.022, -.040], [-.050, -.062], [-.30, -.066]].map(([z, y]) => [head[2] + z - .02, head[1] + y]);
const hair = (y, z) => { let d = 9, s = -1; for (let k = 0; k < HL.length - 1; k++) { const [a, b] = [HL[k], HL[k + 1]], v = [b[0] - a[0], b[1] - a[1]], u = Math.min(1, Math.max(0, ((z - a[0]) * v[0] + (y - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2))); d = Math.min(d, Math.hypot(z - a[0] - u * v[0], y - a[1] - u * v[1])); if (z <= a[0] && z >= b[0]) { const yy = mixv(a[1], b[1], (z - a[0]) / v[0]); s = y > yy ? 1 : -1; } } return s * d; };
const armW0 = i => { let w = 0; for (let k = 0; k < 4; k++) if (/^(upperarm|forearm)/.test(META.bones[si[i * 4 + k]])) w += sw[i * 4 + k] / 255; return w; };
let AW = Float32Array.from({ length: nv }, (_, i) => armW0(i)); for (let k = 0; k < 4; k++) AW = AW.map((x, i) => { let m = x; for (const j of nb[i]) m += AW[j]; return m / (nb[i].size + 1); });   // evens out the armhole edge
let BK = Float32Array.from({ length: nv }, (_, i) => ss(.5, -.5, N[i * 3 + 2])); for (let k = 0; k < 6; k++) BK = BK.map((x, i) => { let m = x; for (const j of nb[i]) m += BK[j]; return m / (nb[i].size + 1); });   // 0 front, 1 back
const wear = [0, 1, 2].map(() => new Float32Array(nv).fill(-1));
for (let i = 0; i < nv; i++) { const [x, y, z] = at(i), n = nm(i); if (flag[i]) continue;
  if (/^(chest|spine|neck|upperarm)/.test(n)) wear[0][i] = top(x, y, AW[i], BK[i]); if (/^(hips|spine|thigh)/.test(n)) wear[1][i] = shorts(x, y, z); if (HAIR && /^(head|neck)/.test(n)) wear[2][i] = hair(y, z); }
// The renderer reads these distances straight along each mesh edge, which would make the hems zigzag. Nudge the values beside a hem
// until every edge crosses zero exactly where the real curve does.
[(q, a, b) => top(q[0], q[1], a, b), q => shorts(...q)].forEach((f, k) => { const W = wear[k], E = [];
  for (let i = 0; i < nv; i++) for (const j of nb[i]) if (i < j && W[i] > -.9 && W[j] > -.9 && W[i] * W[j] < 0) { let lo = 0, hi = 1; for (let n = 0; n < 14; n++) { const t = (lo + hi) / 2, v = f(at(i).map((x, c) => mixv(x, pos[j * 3 + c], t)), mixv(AW[i], AW[j], t), mixv(BK[i], BK[j], t)); if (v * W[i] > 0) lo = t; else hi = t; } E.push([i, j, Math.min(.97, Math.max(.03, lo))]); }
  for (let n = 0; n < 200; n++) for (const [i, j, t] of E) { const e = W[i] * (1 - t) + W[j] * t, g = .5 * e / ((1 - t) ** 2 + t * t); W[i] -= g * (1 - t); W[j] -= g * t; } });
// Smooth the skin under the clothes, then lift it off by the cloth's thickness. A sports top bridges hollows and rounds points
// off but doesn't flatten: hollows fill all the way, high points give way only a little.
let p = Float64Array.from(pos); const relax = (f, n, r, give = 1) => { for (let k = 0; k < n; k++) { const q = p.slice(), M = normals(p); for (let i = 0; i < nv; i++) { const w = .6 * ss(0, r, f[i]); if (!w) continue; const d = [0, 1, 2].map(c => { let m = 0; for (const j of nb[i]) m += p[j * 3 + c]; return m / nb[i].size - p[i * 3 + c]; });
  // only in and out, never sideways: sideways drift would ripple the hems
    let h = d[0] * M[i * 3] + d[1] * M[i * 3 + 1] + d[2] * M[i * 3 + 2]; if (h < 0) h *= give; for (let c = 0; c < 3; c++) q[i * 3 + c] += w * h * M[i * 3 + c]; } p = q; } };
relax(wear[0], 40, .03, 1);
// The bust. MakeHuman's own shape comes to a point, so it is replaced: a smooth chest wall is fitted through the front of the chest
// around it, and two rounded forms are added, as held by a sports top: fuller below than above, joined across the middle.
// Height of the fullest point: ANSUR chest height, lean women, 123.8.
{ const [A, Y, X, RX, UP, LOW, POW] = ('.068,1.225,.072,.078,.140,.078,1.1').split(',').map(Number);
  const near = i => { const x = Math.abs(p[i * 3]), dy = p[i * 3 + 1] - Y; return (Math.max(0, x - X) / RX) ** 2 + (dy / (dy > 0 ? UP : LOW)) ** 2; };   // 0 at the fullest points and between them, 1 at the edge
  const terms = (x, y) => { x /= .1; y = (y - Y) / .1; return [1, x * x, x ** 4, y, y * y, x * x * y, y ** 3]; }, n = 7, G = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (let i = 0; i < nv; i++) { const e = near(i); if (e < .85 || e > 2 || N[i * 3 + 2] < .35 || AW[i] > .4 || !/^(chest|spine)/.test(nm(i))) continue; const t = terms(p[i * 3], p[i * 3 + 1]); for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) G[a][b] += t[a] * t[b]; G[a][n] += t[a] * p[i * 3 + 2]; } }
  for (let a = 0; a < n; a++) { let q = a; for (let b = a; b < n; b++) if (Math.abs(G[b][a]) > Math.abs(G[q][a])) q = b; [G[a], G[q]] = [G[q], G[a]]; for (let b = 0; b < n; b++) if (b !== a) { const f = G[b][a] / G[a][a]; for (let c = a; c <= n; c++) G[b][c] -= f * G[a][c]; } }
  const wall = (x, y) => terms(x, y).reduce((q, t, a) => q + t * G[a][n] / G[a][a], 0);
  // spread the points out evenly first: MakeHuman packs them at the old points
  for (let k = 0; k < 60; k++) { const q = p.slice(); for (let i = 0; i < nv; i++) { const w = .6 * ss(.7, .3, near(i)) * ss(.125, .10, Math.abs(p[i * 3])) * ss(.2, .5, N[i * 3 + 2]) * (wear[0][i] > .01); if (w) for (const c of [0, 1]) { let m = 0; for (const j of nb[i]) m += p[j * 3 + c]; q[i * 3 + c] += w * (m / nb[i].size - q[i * 3 + c]); } } p = q; }
  for (let i = 0; i < nv; i++) { const w = ss(1.35, .75, near(i)) * ss(.138, .102, Math.abs(p[i * 3])) * ss(-.004, .012, wear[0][i]) * ss(-.05, .3, N[i * 3 + 2]) * ss(.5, .3, AW[i]); if (!w) continue; const x = p[i * 3], dy = p[i * 3 + 1] - Y; let h = 0;
    for (const k of [1, -1]) { const r2 = ((x - k * X) / RX) ** 2 + (dy / (dy > 0 ? UP : LOW)) ** 2; if (r2 < 1) h = Math.hypot(h, (1 - r2) ** POW); }
    p[i * 3 + 2] += w * (wall(x, p[i * 3 + 1]) + A * h - p[i * 3 + 2]); } }
relax(wear[0], 4, .03, 1); { const edge = Float32Array.from({ length: nv }, (_, i) => { const x = Math.abs(p[i * 3]), dy = p[i * 3 + 1] - 1.225; const e = (Math.max(0, x - .074) / .09) ** 2 + (dy / (dy > 0 ? .14 : .078)) ** 2; return e > .7 && AW[i] < .6 ? Math.min(wear[0][i], .03) : -1; }); relax(edge, 25, .02, 1); }   // blends the rim into the ribs and armpit relax(wear[1], 5, .02); relax(wear[2], 10, .015); N = normals(p);
for (let i = 0; i < nv; i++) { const l = .004 * ss(-.002, .003, wear[0][i]) + .004 * ss(-.002, .003, wear[1][i]) + .013 * ss(-.003, .022, wear[2][i]); for (let c = 0; c < 3; c++) p[i * 3 + c] += l * N[i * 3 + c]; }
// (with HAIR=1) a knot of hair high on the back of the head, clear of a bench or the floor when she lies down
let back = [0, 0, 0], bs = -9; const D = [0, .80, -.60]; for (let i = 0; i < nv; i++) if (wear[2][i] > .02) { const s = D[1] * (p[i * 3 + 1] - head[1]) + D[2] * (p[i * 3 + 2] - head[2]); const e = s - 3 * Math.abs(p[i * 3]); if (e > bs) { bs = e; back = [0, p[i * 3 + 1], p[i * 3 + 2]]; } }
const add = { p: [], t: [] }, LA = 16, LO = 28, c0 = back.map((x, k) => x + D[k] * .014), A = [1, 0, 0], B = [0, -D[2], D[1]];
for (let a = 0; a <= LA; a++) for (let b = 0; b < LO; b++) { const u = Math.PI * a / LA, w = 2 * Math.PI * b / LO, r = .040 * Math.sin(u) * (1 + .05 * Math.sin(3 * w + 5 * u)), h = .031 * Math.cos(u); add.p.push(c0.map((x, k) => x + r * (Math.cos(w) * A[k] + Math.sin(w) * B[k]) + h * D[k])); }
for (let a = 0; a < LA; a++) for (let b = 0; b < LO; b++) { const q = nv + a * LO + b, r = nv + a * LO + (b + 1) % LO; add.t.push(q, q + LO, r, r, q + LO, r + LO); }
if (HAIR) { const [a, b, c] = add.t.slice(LO * 6 * 8, LO * 6 * 8 + 3).map(i => add.p[i - nv]), u = b.map((x, k) => x - a[k]), v = c.map((x, k) => x - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n.reduce((s, x, k) => s + x * (a[k] - c0[k]), 0) < 0) for (let t = 0; t < add.t.length; t += 3) [add.t[t], add.t[t + 1]] = [add.t[t + 1], add.t[t]]; }
if (!HAIR) { add.p.length = 0; add.t.length = 0; }
const m = add.p.length, NV = nv + m, I = [...idx, ...add.t], f32 = Buffer.alloc(NV * 12), i16 = Buffer.alloc(I.length * 2), fill = (b, vals) => Buffer.concat([b, Buffer.from(Array.from({ length: m }, () => vals).flat())]);
[...p, ...add.p.flat()].forEach((x, i) => f32.writeFloatLE(x, i * 4)); I.forEach((x, i) => i16.writeUInt16LE(x, i * 2));
const W = Buffer.alloc(NV * 3); for (let i = 0; i < NV; i++) for (let k = 0; k < 3; k++) W.writeInt8(Math.round(127 * Math.max(-1, Math.min(1, (i < nv ? wear[k][i] : k === 2 ? 1 : -1) / .03))), i * 3 + k);
save(out, { ...META, nv: NV, ni: I.length, i32: false, skin: nv, female: true, wear: '3 signed bytes per vertex after girdle, +-127 = 3 cm: top, shorts, hair' }, Buffer.concat([f32, fill(si, [bi.head, 0, 0, 0]), fill(sw, [255, 0, 0, 0]), fill(flag, [0]), i16, fill(girdle, [0, 0]), W]));
fs.rmSync(tmp, { recursive: true });
