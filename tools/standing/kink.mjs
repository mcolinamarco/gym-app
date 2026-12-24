// Where in the rep the path of the elbows, hands and trunk bends most sharply. Usage: node tools/standing/kink.mjs <exercise id>
import * as THREE from 'three'; import { rig } from './solve.mjs';
const F = (await import(`../../src/exercises/${process.argv[2]}/table.js`)).TABLE.frames, V = THREE.Vector3, K = F.length, path = {};
for (const f of F) { rig.apply(f.pose, 0.55); rig.root.position.set(...f.root); rig.root.updateMatrixWorld(true); for (const n of ['chest', 'forearmL', 'handL', 'shinL']) (path[n] ??= []).push(rig.bones[rig.bi[n]].getWorldPosition(new V())); }
for (const [n, p] of Object.entries(path)) console.log(n, p.slice(2).map((v, k) => (v.clone().add(p[k]).addScaledVector(p[k + 1], -2).length() * (K - 1) ** 2).toFixed(0)).join(' '));
