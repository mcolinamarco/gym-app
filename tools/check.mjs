// Checks every exercise using the exact poses the app shows (same modules, same timing):
// self-clipping, props (dumbbells, bench, barbell, plate), floor, balance, arms and hands (hands.mjs), shoulders (shoulders.mjs), legs (legs.mjs) and legs against the trunk (leg-trunk.mjs).
// Usage: npm run check            (all exercises)
//        npm run check -- pogo-hops   (one exercise)
// Optional: N=400 for more sample points (default 161 per loop).
import * as THREE from 'three';
import { existsSync } from 'fs';
import { gripMarker } from '../src/core/hand-grip.js';
import { Rig, decode } from '../src/core/rig.js';
import { BENCH, insideDB } from '../src/core/props.js';
import { BAR, insideBar } from '../src/core/props-barbell.js';
import { insideRdlBar } from '../src/exercises/romanian-deadlift/props.js';
import { LOAD as RDL_LOAD } from '../src/exercises/romanian-deadlift/poses.js';
import { TRAP, insideTrapBar } from '../src/core/props-trapbar.js';
import { check } from './qa.mjs';
import { handChecks, kinks, KINK, summary } from './hands.mjs';
import { shoulderFaults } from './shoulders.mjs';
import { legFaults } from './legs.mjs';
import { legTrunkFaults } from './leg-trunk.mjs';
import { contactCheck, contactLine } from './contact.mjs';
import { insideBigDB, WALL } from '../src/exercises/standing-calf-raise/props.js';
const { EXERCISES } = await import('../src/exercises/index.js');
const { META, BODY } = await import('../src/core/body_c.js');

const N = +(process.env.N || 161);
const only = process.argv[2];
const mat = new THREE.MeshBasicMaterial();
const cm = x => (x * 100).toFixed(1) + ' cm';

// surface-area weights per vertex (for the centre of mass), as in the original solvers
function areaWeights(rig) {
  const nv = rig.d.nv, idx = rig.d.idx, B = rig.d.pos, wA = new Float32Array(nv); let wS = 0;
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ab = [B[b*3]-B[a*3], B[b*3+1]-B[a*3+1], B[b*3+2]-B[a*3+2]], ac = [B[c*3]-B[a*3], B[c*3+1]-B[a*3+1], B[c*3+2]-B[a*3+2]];
    const ar = Math.hypot(ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]) / 6; wA[a] += ar; wA[b] += ar; wA[c] += ar; wS += 3 * ar; }
  return { wA, wS };
}

// The first eight exercises have their own checks below. Every later one uses the shared rule in contact.mjs instead.
// Per-exercise extra checks. Each returns { problems, ...numbers } for one pose (rig already placed).
const EXTRA = {
  'split-squat': (rig, inst, P, W) => {
    // bench pad: no body point inside it
    const by = inst.bench.position.y, bx = inst.bench.position.x;
    let inBench = 0, benchDepth = 0; const z0 = inst.benchZ0;
    for (let i = 0; i < rig.d.nv; i++) { const x = P[i*3], y = P[i*3+1], z = P[i*3+2];
      if (Math.abs(x - bx) < BENCH.w / 2 && y < by + BENCH.top - 0.001 && y > by + BENCH.top - BENCH.pad && z < z0 && z > z0 - BENCH.len) { inBench++; benchDepth = Math.max(benchDepth, by + BENCH.top - y); } }
    // balance: share of weight on the front foot (front ankle z = 0, rear foot on the bench at z = -0.86 m),
    // dumbbells count 15% of body weight each, as in the solver
    let z = 0; for (let i = 0; i < rig.d.nv; i++) z += P[i * 3 + 2] * W.wA[i];
    const v = new THREE.Vector3(); let dz = 0; for (const d of Object.values(inst.dumbbells)) { d.getWorldPosition(v); dz += v.z; }
    const com = (z + dz * W.wS * 0.15) / (W.wS * 1.3), rear = -0.86, front2 = 0.05;
    let kmin = 1e9, fs = 9, rs = 9; for (let i = 0; i < rig.d.nv; i++) { const n = rig.names[rig.dom[i]]; if (n === 'shinR' || n === 'thighR') kmin = Math.min(kmin, P[i * 3 + 1]);
      if (n === 'footL' || n === 'toesL') fs = Math.min(fs, P[i * 3 + 1]); if (n === 'footR' || n === 'toesR') rs = Math.min(rs, P[i * 3 + 1]); }
    const rearGap = rs - (by + BENCH.top);
    // the front sole must touch the floor and the rear instep must rest on the pad (within 3 mm)
    const floating = (Math.abs(fs) > 0.002 ? 1 : 0) + (rearGap > 0.003 ? 1 : 0);
    return { problems: inBench + floating, inBench, benchDepth, frontSole: fs, rearGap, frontWeight: (com - rear) / (front2 - rear), rearKnee: kmin };
  },
  'single-leg-rdl': (rig, inst, P, W) => {
    // balance: centre of mass over the stance mid-foot (6 cm ahead of the ankle), dumbbell 15% of body weight
    let z = 0; for (let i = 0; i < rig.d.nv; i++) z += P[i * 3 + 2] * W.wA[i];
    const v = new THREE.Vector3(); inst.dumbbells.R.getWorldPosition(v);
    const com = (z + v.z * W.wS * 0.15) / (W.wS * 1.15);
    let fs = 9; for (let i = 0; i < rig.d.nv; i++) if (/^(footL|toesL)$/.test(rig.names[rig.dom[i]])) fs = Math.min(fs, P[i * 3 + 1]);
    return { problems: Math.abs(fs) > 0.002 ? 1 : 0, stanceSole: fs, comErr: com - (inst.table.ankleZ + 0.06) };
  },
  'pogo-hops': (rig, inst, P, W, t) => {
    const contact = (t % 0.4) < inst.contactTime; if (!contact) return { problems: 0 };
    let cz = 0, w = 0; const touch = [];
    for (let i = 0; i < rig.d.nv; i++) { cz += P[i * 3 + 2] * W.wA[i]; w += W.wA[i]; if (P[i * 3 + 1] < 0.004) touch.push(P[i * 3 + 2]); }
    const lo = Math.min(...touch), hi = Math.max(...touch), com = cz / w;
    return { problems: com < lo || com > hi ? 1 : 0, com, patch: [lo, hi] };
  },
  'seated-calf-raise': (rig, inst, P, W, t, ctx) => {
    const fr = inst.bar.position, tb = inst.table, hand = ctx.hand, l = new THREE.Vector3(), g = new THREE.Vector3();
    let nb = 0, nhs = 0, np = 0, nbe = 0, gap = 9;
    for (let i = 0; i < rig.d.nv; i++) { const x = P[i*3], y = P[i*3+1], z = P[i*3+2];
      l.set(x - fr.x, y - fr.y, z - fr.z); const ib = insideBar(l, true);
      if (ib) nb++; if (hand[i] && Math.abs(l.x) <= BAR.inner && Math.hypot(l.y, l.z) < BAR.r) nhs++;
      if (!hand[i] && ib === null && Math.abs(l.x) <= BAR.inner && Math.hypot(l.y, l.z) < BAR.r) nb++;
      if (!hand[i] && Math.abs(l.x) <= BAR.padL / 2) gap = Math.min(gap, Math.hypot(l.y, l.z) - BAR.padR);
      if (y < BAR.plateT && Math.hypot(x, z - tb.plateZ) < BAR.plateR) np++;
      if (Math.abs(x) < 0.14 && y < tb.benchTop && y > tb.benchTop - 0.075 && z < tb.benchFront && z > tb.benchFront - 1.16) nbe++; }
    let grip = 0; for (const s of ['L', 'R']) { ctx.grip[s].getWorldPosition(g); grip = Math.max(grip, Math.hypot(g.y - fr.y, g.z - fr.z)); }
    return { problems: nb + nhs + np + nbe, bar: nb, handInShaft: nhs, plate: np, bench: nbe, padGap: gap, gripOff: grip };
  },
  'standing-calf-raise': (rig, inst, P, W) => {
    // plate (flat bumper), wall on the right, big dumbbell in the left hand; balance on the stance forefoot
    const tb = inst.table, db = inst.bigDumbbell, v = new THREE.Vector3(), dp = new THREE.Vector3();
    const inDisc = (x, z) => Math.hypot(x - tb.plateX, z - tb.plateZ) < BAR.plateR;
    let plate = 0, wall = 0, dbIn = 0, sole = 9, hand = 9, x = 0, z = 0, n = 0, px0 = 9, px1 = -9, pz0 = 9, pz1 = -9;
    const zw0 = tb.wallZ - WALL.len / 2, zw1 = tb.wallZ + WALL.len / 2;
    for (let i = 0; i < rig.d.nv; i++) { const px = P[i*3], py = P[i*3+1], pz = P[i*3+2], nm = rig.names[rig.dom[i]];
      x += px * W.wA[i]; z += pz * W.wA[i];
      if (py < BAR.plateT - 0.0005 && inDisc(px, pz)) plate++;
      if (px < tb.wallX && pz > zw0 && pz < zw1 && py < WALL.h) wall++;
      if (/^(handR|f\d\dR)$/.test(nm)) hand = Math.min(hand, px - tb.wallX);
      if (!/^(handL|f\d\dL)$/.test(nm) && insideBigDB(db, v.set(px, py, pz))) dbIn++;
      if (/^(footL|toesL)$/.test(nm) && inDisc(px, pz)) { sole = Math.min(sole, py - BAR.plateT);
        if (py < BAR.plateT + 0.003) { n++; px0 = Math.min(px0, px); px1 = Math.max(px1, px); pz0 = Math.min(pz0, pz); pz1 = Math.max(pz1, pz); } } }
    db.getWorldPosition(dp); const k = 0.28, cx = (x + dp.x * W.wS * k) / (W.wS * (1 + k)), cz = (z + dp.z * W.wS * k) / (W.wS * (1 + k));
    const box = new THREE.Box3().setFromObject(db), dbFloor = box.min.y;
    const out = cx < px0 || cx > px1 || cz < pz0 || cz > pz1 ? 1 : 0, floating = sole > 0.002 || sole < -0.0005 ? 1 : 0, handOff = hand > 0.004 ? 1 : 0;
    return { problems: plate + wall + dbIn + out + floating + handOff + (dbFloor < 0 ? 1 : 0), plate, wall, dbIn, out, sole, hand, dbFloor,
      comX: cx - (px0 + px1) / 2, comZ: cz - (pz0 + pz1) / 2, halfX: (px1 - px0) / 2, halfZ: (pz1 - pz0) / 2 };
  },
  'romanian-deadlift': (rig, inst, P, W, t, ctx) => {
    // barbell: no body point inside the bar, bumpers or sleeves; hands wrap the shaft but not into it; bumpers above the floor
    const fr = inst.bar.position, hand = ctx.hand, l = new THREE.Vector3(), g = new THREE.Vector3();
    let nb = 0, nhs = 0; for (let i = 0; i < rig.d.nv; i++) { l.set(P[i*3] - fr.x, P[i*3+1] - fr.y, P[i*3+2] - fr.z);
      const ib = insideRdlBar(l, !!hand[i]); if (ib) nb++; if (hand[i] && Math.abs(l.x) <= BAR.inner && Math.hypot(l.y, l.z) < BAR.r) nhs++; }
    const plateFloor = fr.y - BAR.plateR;
    // both soles flat on the floor: lowest point of each foot within 2 mm of the floor, heel and toe both down
    const sole = { L: [9, 9, 9], R: [9, 9, 9] }; // lowest, lowest heel-half, lowest toe-half
    for (let i = 0; i < rig.d.nv; i++) { const n = rig.names[rig.dom[i]], m = /^(foot|toes)([LR])$/.exec(n); if (!m) continue; const y = P[i*3+1], z = P[i*3+2], s = sole[m[2]];
      s[0] = Math.min(s[0], y); if (z < ctx.midZ) s[1] = Math.min(s[1], y); else s[2] = Math.min(s[2], y); }
    const flat = Math.max(...['L', 'R'].flatMap(k => sole[k].map(Math.abs)));
    // balance: centre of mass of body (de Leva segment masses) + bar over the feet (heel to toe), ideally mid-foot
    let z = 0; for (let i = 0; i < rig.d.nv; i++) z += P[i * 3 + 2] * ctx.wM[i];
    const com = (z + fr.z * RDL_LOAD) / (1 + RDL_LOAD);
    let grip = 0; for (const s of ['L', 'R']) { ctx.grip[s].getWorldPosition(g); grip = Math.max(grip, Math.hypot(g.y - fr.y, g.z - fr.z)); }
    const out = com < ctx.heelZ || com > ctx.toeZ;
    return { problems: nb + nhs + (plateFloor < 0 ? 1 : 0) + (flat > 0.002 ? 1 : 0) + (out ? 1 : 0), bar: nb, handInShaft: nhs, plateFloor, flat, comMid: com - ctx.midZ, gripOff: grip, barY: fr.y };
  },
  'trap-bar-deadlift': (rig, inst, P, W, t, ctx) => {
    // bar: no body point inside the frame, sleeves or plates; no hand point inside a handle; no other body point inside a handle
    const b = inst.bar.position, hand = ctx.hand, l = new THREE.Vector3(), g = new THREE.Vector3();
    let nb = 0, nh = 0;
    for (let i = 0; i < rig.d.nv; i++) { l.set(P[i*3] - b.x, P[i*3+1] - b.y, P[i*3+2] - b.z);
      if (insideTrapBar(l, true)) nb++;
      const inHandle = Math.abs(l.z) <= 0.3 && Math.hypot(Math.abs(l.x) - TRAP.gx, l.y) < TRAP.hr;
      if (inHandle) { if (hand[i]) nh++; else nb++; } }
    // grip centre on the handle axis
    let grip = 0; for (const s of ['L', 'R']) { ctx.grip[s].getWorldPosition(g); grip = Math.max(grip, Math.hypot(Math.abs(g.x - b.x) - TRAP.gx, g.y - b.y)); }
    // plates never below the floor
    const plateLow = b.y - TRAP.plateR;
    // balance: centre of mass of body + bar over the mid-foot, both soles flat on the floor
    let z = 0; for (let i = 0; i < rig.d.nv; i++) z += P[i * 3 + 2] * W.wA[i];
    const L = inst.table.load, com = (z + b.z * W.wS * L) / (W.wS * (1 + L));
    let fs = 9; for (let i = 0; i < rig.d.nv; i++) if (/^(foot|toes)[LR]$/.test(rig.names[rig.dom[i]])) fs = Math.min(fs, P[i * 3 + 1]);
    return { problems: nb + nh + (plateLow < -0.001 ? 1 : 0) + (Math.abs(fs) > 0.002 ? 1 : 0), bar: nb, handInHandle: nh, gripOff: grip, plateLow, sole: fs, comErr: com - inst.table.midfoot };
  },
};

let failed = 0;
for (const entry of EXERCISES) {
  if (only && entry.id !== only) continue;
  const ex = (await entry.load()).default;
  const rig = new Rig(META, decode(META, BODY)); if (ex.prepareRig) ex.prepareRig(rig);
  const inst = ex.create(rig, mat);
  if (inst.bench) inst.benchZ0 = inst.bench.children[0].position.z + BENCH.len / 2; // front edge of the pad
  const W = areaWeights(rig), kind = ex.id.startsWith('split-squat') ? 'split-squat' : ex.id;
  const ctx = {};
  if (kind === 'trap-bar-deadlift') { // handle axis in each closed hand, as in the trap bar solver
    ctx.hand = new Uint8Array(rig.d.nv); for (let i = 0; i < rig.d.nv; i++) if (/^(hand|f\d\d)[LR]$/.test(rig.names[rig.dom[i]])) ctx.hand[i] = 1;
    ctx.grip = { L: gripMarker(rig, 'L', 'handle29'), R: gripMarker(rig, 'R', 'handle29') };
  }
  if (kind === 'seated-calf-raise' || kind === 'romanian-deadlift') { // bar axis in each closed hand
    ctx.hand = new Uint8Array(rig.d.nv); for (let i = 0; i < rig.d.nv; i++) if (/^(hand|f\d\d)[LR]$/.test(rig.names[rig.dom[i]])) ctx.hand[i] = 1;
    ctx.grip = { L: gripMarker(rig, 'L', 'bar28'), R: gripMarker(rig, 'R', 'bar28') };
  }
  if (kind === 'romanian-deadlift') { // de Leva (1996, male) segment masses spread by skin area; feet at the top of the rep
    const SM = { trunk: .4346, headneck: .0694, upperarm: .0271, forearm: .0162, hand: .0061, thigh: .1416, shin: .0433, foot: .0137 };
    const seg = n => n.replace(/[LR]$/, '').replace(/^f\d\d$/, 'hand').replace(/^toes$/, 'foot').replace(/^(hips|spine|chest)$/, 'trunk').replace(/^(neck|head)$/, 'headneck');
    const nv = rig.d.nv, area = new Float32Array(nv); for (let i = 0; i < nv; i++) area[i] = W.wA[i];
    const key = i => { const n = rig.names[rig.dom[i]]; return seg(n) + (/[LR]$/.test(n) ? n.slice(-1) : ''); }; const SA = {};
    for (let i = 0; i < nv; i++) SA[key(i)] = (SA[key(i)] || 0) + area[i];
    ctx.wM = new Float32Array(nv); let tot = 0; for (let i = 0; i < nv; i++) { const k = key(i); ctx.wM[i] = SM[k.replace(/[LR]$/, '')] * area[i] / SA[k]; tot += ctx.wM[i]; } for (let i = 0; i < nv; i++) ctx.wM[i] /= tot;
    inst.update(0); const P0 = rig.skinned(); let h = 9, tz = -9; for (let i = 0; i < nv; i++) if (/^(foot|toes)[LR]$/.test(rig.names[rig.dom[i]]) && P0[i*3+1] < 0.01) { h = Math.min(h, P0[i*3+2]); tz = Math.max(tz, P0[i*3+2]); }
    ctx.heelZ = h; ctx.toeZ = tz; ctx.midZ = (h + tz) / 2;
  }
  const shared = EXTRA[kind] ? null : contactCheck(rig, inst);
  // an exercise may add its own check in src/exercises/<id>/check.mjs:  export const extra = (rig, inst, P, t) => [[fault, value], ...]
  const ownFile = new URL(`../src/exercises/${ex.id}/check.mjs`, import.meta.url), own = shared && existsSync(ownFile) ? (await import(ownFile)).extra : null;
  const hands = handChecks(rig, inst, ex.id), faults = [];
  let bad = 0, self = 0, dbIn = 0, dbFloor = 9, floor = 9; const S = [];
  const poses = inst.moving ? 2 * Math.round(ex.length / inst.moving) : N; // a fast exercise: every frame of its table and the pose halfway to the next
  for (let j = 0; j < poses; j++) {
    const t = j / poses * ex.length, pose = inst.poseAt(t);
    // self-clipping and dumbbells (the check poses the rig itself, at the origin)
    let n = 0; const dbs = inst.dumbbells ? Object.entries(inst.dumbbells) : [[null, null]];
    for (const [s, db] of dbs) { const q = check(rig, pose, ex.curl, ex.grip, db, s || 'R');
      const sv = q.armL.verts + q.armR.verts + q.legL.verts + q.legR.verts; self += sv; n += sv;
      if (q.dumbbell) { dbIn += q.dumbbell.bodyVertsInside; n += q.dumbbell.bodyVertsInside; dbFloor = Math.min(dbFloor, q.dumbbell.clearanceAboveFloorCm); } }
    // world position as shown on the page
    inst.update(t); const P = rig.skinned(); let my = 9; for (let i = 1; i < P.length; i += 3) my = Math.min(my, P[i]); floor = Math.min(floor, my);
    const x = shared ? shared(P, t) : EXTRA[kind](rig, inst, P, W, t, ctx); if (own) for (const f of own(rig, inst, P, t)) { x.faults.push(f); x.problems++; } n += x.problems; if (my < -0.001) n++;
    const h = [...hands(P), ...legFaults(rig), ...legTrunkFaults(rig, P)]; if (j % 4 === 0) h.push(...shoulderFaults(rig, P)); faults.push(...h); n += h.length;
    S.push(x); if (n) { bad++; if (bad <= 3) console.log('   problem at', t.toFixed(3) + 's', JSON.stringify(x.faults ?? x)); }
  }
  const line = [`${ex.id}: ${poses} poses, poses with a problem: ${bad}`, `self-clipping verts ${self}`];
  if (inst.dumbbells) line.push(`body inside dumbbells ${dbIn}`, `dumbbell lowest ${dbFloor} cm above floor`);
  line.push(`lowest body point ${(floor * 1000).toFixed(1)} mm`);
  if (shared) line.push(contactLine(S));
  if (kind === 'split-squat') { const fw = S.map(s => s.frontWeight), bi = S.reduce((a, s) => a + s.inBench, 0), bt = Math.round((ex.tempo[0][1] + ex.tempo[1][1]) / ex.length * N);
    line.push(`inside bench ${bi} (deepest ${(Math.max(...S.map(s => s.benchDepth)) * 1000).toFixed(1)} mm)`, `front-foot weight top ${(fw[0] * 100).toFixed(0)}%, bottom ${(fw[bt] * 100).toFixed(0)}%`, `rear knee lowest ${cm(Math.min(...S.map(s => s.rearKnee)))} above floor`,
      `front sole ${(Math.min(...S.map(s => s.frontSole)) * 1000).toFixed(1)} to ${(Math.max(...S.map(s => s.frontSole)) * 1000).toFixed(1)} mm off the floor`, `rear instep ${(Math.min(...S.map(s => s.rearGap)) * 1000).toFixed(1)} to ${(Math.max(...S.map(s => s.rearGap)) * 1000).toFixed(1)} mm above the pad`); }
  if (kind === 'single-leg-rdl') { const e = S.map(s => Math.abs(s.comErr)); line.push(`centre of mass within ${cm(Math.max(...e))} of mid-foot`, `stance sole ${(Math.max(...S.map(s => Math.abs(s.stanceSole))) * 1000).toFixed(1)} mm from the floor at most`); }
  if (kind === 'pogo-hops') { const c = S.filter(s => s.com !== undefined); line.push(`ground contact: centre of mass ${cm(Math.min(...c.map(s => s.com)))} to ${cm(Math.max(...c.map(s => s.com)))}, inside contact patch ${cm(Math.min(...c.map(s => s.patch[0])))} to ${cm(Math.max(...c.map(s => s.patch[1])))}`); }
  if (kind === 'seated-calf-raise') { const k = ['bar', 'handInShaft', 'plate', 'bench']; line.push(k.map(n => `${n} ${S.reduce((a, s) => a + s[n], 0)}`).join(', '), `closest body point to pad ${(Math.min(...S.map(s => s.padGap)) * 1000).toFixed(1)} mm`, `grip centre max ${cm(Math.max(...S.map(s => s.gripOff)))} off the bar axis`, 'balance: seated, n/a'); }
  if (kind === 'standing-calf-raise') { const sum = k => S.reduce((a, s) => a + s[k], 0), mx = k => Math.max(...S.map(s => Math.abs(s[k])));
    line.push(`inside plate ${sum('plate')}, inside wall ${sum('wall')}, body inside dumbbell ${sum('dbIn')}`, `stance sole ${(Math.min(...S.map(s => s.sole)) * 1000).toFixed(1)} to ${(Math.max(...S.map(s => s.sole)) * 1000).toFixed(1)} mm above the plate`,
      `right hand ${(Math.min(...S.map(s => s.hand)) * 1000).toFixed(1)} to ${(Math.max(...S.map(s => s.hand)) * 1000).toFixed(1)} mm from the wall`, `dumbbell lowest ${cm(Math.min(...S.map(s => s.dbFloor)))} above floor`,
      `centre of mass outside contact patch ${sum('out')} (max offset ${(mx('comX') * 1000).toFixed(1)} mm sideways, ${(mx('comZ') * 1000).toFixed(1)} mm fore-aft)`); }
  if (kind === 'romanian-deadlift') { const c = S.map(s => s.comMid); line.push(`bar ${S.reduce((a, s) => a + s.bar, 0)}, handInShaft ${S.reduce((a, s) => a + s.handInShaft, 0)}`, `bumpers lowest ${cm(Math.min(...S.map(s => s.plateFloor)))} above floor (bar ${cm(Math.min(...S.map(s => s.barY)))})`, `soles ${(Math.max(...S.map(s => s.flat)) * 1000).toFixed(1)} mm from the floor at most (heel and toe)`, `centre of mass ${cm(Math.min(...c))} to ${cm(Math.max(...c))} from mid-foot (foot ${cm(ctx.heelZ - ctx.midZ)} to ${cm(ctx.toeZ - ctx.midZ)})`, `grip centre max ${cm(Math.max(...S.map(s => s.gripOff)))} off the bar axis`); }
  if (kind === 'trap-bar-deadlift') line.push(`bar ${S.reduce((a, s) => a + s.bar, 0)}, hand in handle ${S.reduce((a, s) => a + s.handInHandle, 0)}`, `grip centre max ${cm(Math.max(...S.map(s => s.gripOff)))} off the handle axis`, `plates lowest ${(Math.min(...S.map(s => s.plateLow)) * 1000).toFixed(1)} mm`, `soles ${(Math.max(...S.map(s => Math.abs(s.sole))) * 1000).toFixed(1)} mm from the floor at most`, `centre of mass within ${cm(Math.max(...S.map(s => Math.abs(s.comErr))))} of mid-foot`);
  faults.push(...kinks(rig, inst, ex).filter(([, v]) => v > KINK).map(([n, v]) => ['kink in the path of ' + n, v]));
  line.push('arms, shoulders, hands and legs: ' + (faults.length ? summary(faults).join(', ') : 'all joints in range, shoulders smooth, grip sound, no kinks'));
  console.log(line.join(' | ')); if (bad || faults.length) failed++;
}
if (failed) { console.log(`\n${failed} exercise(s) have problems`); process.exit(1); } else console.log('\nAll checked exercises: no problems.');
