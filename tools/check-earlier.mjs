// Runs the arm and hand checks on an earlier version of the app, to prove they would have caught its faults.
// Usage: node tools/check-earlier.mjs <checkout> <exercise id>
import path from 'path'; import { pathToFileURL } from 'url'; import { handChecks, kinks, KINK, summary } from './hands.mjs'; import { shoulderFaults } from './shoulders.mjs';
const [, , dir, id] = process.argv, imp = p => import(pathToFileURL(path.resolve(dir, p)));
const T = await imp('node_modules/three/build/three.module.js'), { Rig, decode } = await imp('src/core/rig.js'), { META, BODY } = await imp('src/core/body_c.js');
const ex = (await (await imp('src/exercises/index.js')).EXERCISES.find(e => e.id === id).load()).default, rig = new Rig(META, decode(META, BODY), { legacyHands: !!ex.legacyHands }); ex.prepareRig?.(rig);
const inst = ex.create(rig, new T.MeshBasicMaterial()), f = handChecks(rig, inst, id), all = []; for (let j = 0; j < 161; j++) { inst.update(j / 161 * ex.length); const P = rig.skinned(); all.push(...f(P)); if (j % 4 === 0) all.push(...shoulderFaults(rig, P)); }
const k = kinks(rig, inst, ex); all.push(...k.filter(x => x[1] > KINK).map(([n, v]) => ['kink ' + n, v]));
if (process.env.KINKS) console.log(k.map(([n, v]) => n + ' ' + v.toFixed(1)).join(' '));
console.log(path.basename(path.resolve(dir)), id + ':', all.length ? 'FAIL ' + summary(all).join(', ') : 'pass');
