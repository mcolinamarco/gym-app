// Extra check for exercises built with src/exercises/dumbbell-common.js: the dumbbells stay clear of the floor, of a bench
// and of each other. (Body inside a dumbbell and dumbbell in the hand are checked in check.mjs, hands.mjs.)
import * as THREE from 'three';
import { DB, insideDB } from '../src/core/props.js';
import { surface } from './contact.mjs';
const V = THREE.Vector3;
// points on the outside of a dumbbell: both rims and the flats of each head
function shell(g) {
  const out = []; for (const e of [-1, 1]) for (const l of [0, DB.head / 2, DB.head]) for (let a = 0; a < 12; a++) { const r = a % 2 ? DB.R * Math.cos(Math.PI / 6) : DB.R; out.push(g.localToWorld(new V(r * Math.sin(a * Math.PI / 6), e * (DB.handle / 2 + l), r * Math.cos(a * Math.PI / 6)))); }
  return out;
}
export function extra(rig, inst) {
  const out = [], D = inst.dumbbells, pts = Object.fromEntries(Object.entries(D).map(([s, g]) => [s, shell(g)])), blocks = inst.blocks.filter(b => b.box).map(b => [b.name, surface(b)]);
  for (const s in pts) {
    const low = Math.min(...pts[s].map(p => p.y)); if (low < 0.005) out.push([`dumbbell ${s} to floor (cm)`, low * 100]);
    for (const [name, d] of blocks) { const gap = Math.min(...pts[s].map(p => d(p)[0])); if (gap < 0.005) out.push([`dumbbell ${s} to ${name} (cm)`, gap * 100]); }
  }
  if (pts.L && pts.R) { const n = pts.L.filter(p => insideDB(D.R, p)).length + pts.R.filter(p => insideDB(D.L, p)).length; if (n) out.push(['dumbbells inside each other', n]); }
  return out;
}
