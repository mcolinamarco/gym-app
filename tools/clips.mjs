// Which skin runs through which skin, prop or handle, by body part, over one exercise. Usage: node tools/clips.mjs <exercise id> [steps]
import * as THREE from 'three';
import { Rig, decode } from '../src/core/rig.js'; import { META, BODY } from '../src/core/body_c.js'; import { EXERCISES } from '../src/exercises/index.js';
import { check } from './qa.mjs'; import { contactCheck } from './contact.mjs';
globalThis.QA_DEBUG = true; const [, , id, steps = 12] = process.argv, ex = (await EXERCISES.find(e => e.id === id).load()).default, rig = new Rig(META, decode(META, BODY)); ex.prepareRig?.(rig); const inst = ex.create(rig, new THREE.MeshBasicMaterial()), shared = contactCheck(rig, inst), v = new THREE.Vector3(), a = new THREE.Vector3();
for (let k = 0; k <= steps; k++) { const t = k / steps * ex.length * .9999; globalThis.QA_HITS = {}; check(rig, inst.poseAt(t), ex.curl, ex.grip); inst.update(t); const P = rig.skinned(), bar = {};
  for (const s of 'LR') { const h = inst.handles?.(s); if (!h) continue; const c = new THREE.Vector3(...(h.p.toArray?.() ?? h.p)), ax = a.set(...(h.a.toArray?.() ?? h.a)).normalize();
    for (let i = 0; i < rig.d.nv; i++) { v.fromArray(P, i * 3).sub(c); const u = v.dot(ax), d = Math.sqrt(Math.max(0, v.lengthSq() - u * u)), n = rig.names[rig.dom[i]], hand = /^(hand|f\d)/.test(n) && n.endsWith(s), r = h.R && Math.abs(u) > h.half ? (Math.abs(u) < h.half + .06 ? h.R : 0) : h.half || h.length && Math.abs(u) < h.length ? h.r : 0; if (d < r - 0.0005) bar[n] = Math.max(bar[n] ?? 0, +((r - d) * 1000).toFixed(1)); } }
  console.log(t.toFixed(2), JSON.stringify(globalThis.QA_HITS), 'handle', JSON.stringify(bar), JSON.stringify(shared(P).faults ?? '')); }
