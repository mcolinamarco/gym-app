// Makes a copy of the app with the female body in it, and fits the test exercises to her with the same solvers as the male.
// Usage: node tools/female/make-app.mjs <her body made by fit.mjs> <output folder> [exercise ids, or "grips" to redo her hands]
// Nothing in src/ or tools/ changes: the copy gets her body, her hands and the settings below, then runs the solvers.
// Her current body, hands and tables are kept in tools/female/fitted (body.js is fit.mjs's output with no hair).
// Same as the male: every joint angle measured in the coach videos, the bar, plates, dumbbells and benches.
// Scaled to her: hand spacing (kept at the same arm angle), foot spacing, and where the bar meets her body.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execSync, spawn } from 'child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), [, , body, out, ...want] = process.argv;
if (!out) throw new Error('usage: node tools/female/make-app.mjs <body.js> <output folder> [ids]');
const IDS = ['squat', 'bench-press', 'pull-up', 'romanian-deadlift', 'dumbbell-shoulder-press'], ids = want.filter(x => x !== 'grips').length ? want.filter(x => x !== 'grips') : IDS;
const inOut = f => path.join(out, f), HANDS = ['src/core/grip-data.js', 'src/core/press-grip.js'], kept = path.join(here, 'fitted');
fs.mkdirSync(out, { recursive: true });
for (const d of ['src', 'tools', 'vendor']) fs.cpSync(path.join(root, d), inOut(d), { recursive: true, filter: f => !f.endsWith('tools/female') });
for (const f of ['exercise.html', 'package.json']) fs.copyFileSync(path.join(root, f), inOut(f));
if (!fs.existsSync(inOut('node_modules'))) fs.symlinkSync(path.join(root, 'node_modules'), inOut('node_modules'));
fs.copyFileSync(body, inOut('src/core/body_c.js'));
// tables and hands already fitted to her
if (fs.existsSync(kept)) for (const f of fs.readdirSync(kept)) { if (f === 'body.js') continue; const to = HANDS.find(h => h.endsWith('/' + f)) ?? `src/exercises/${f.replace(/\.js$/, '')}/table.js`; fs.copyFileSync(path.join(kept, f), inOut(to)); }

const edit = (f, list) => { let t = fs.readFileSync(inOut(f), 'utf8'); for (const [a, b] of list) { if (!t.includes(a)) throw new Error(`${f} changed: ${a.slice(0, 80)}`); t = t.replaceAll(a, () => b); } fs.writeFileSync(inOut(f), t); };
// de Leva 1996, table 4, women
const MASS = [['trunk: .4346, headneck: .0694, upperarm: .0271, forearm: .0162, hand: .0061, thigh: .1416, shin: .0433, foot: .0137', 'trunk: .4257, headneck: .0668, upperarm: .0255, forearm: .0138, hand: .0056, thigh: .1478, shin: .0481, foot: .0129']];
edit('tools/contact.mjs', MASS); edit('tools/check.mjs', MASS);

// the review sheets show her in her clothes
edit('tools/review.html', [['rig.mesh.material = new THREE.MeshStandardMaterial({ color: 0xd9a58a, roughness: .75 });', `{ const n = rig.d.nv, w = new Int8Array(rig.d.girdle.buffer, rig.d.girdle.byteOffset + n * 2, n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(Math.max(w[i * 3], w[i * 3 + 1]) > 0 ? [.09, .12, .2] : [.69, .38, .25], i * 3);
  rig.geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); rig.mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }); }`]]);

// her size against his: shoulder joint from the middle .172 / .211 m, shoulder to grip .89, hip height .88
const grip = x => +(0.172 + (x - 0.211) * 0.89).toFixed(4), LEG = 0.88;
// his shoulder joints sit 3.1 deg ahead of his hips when upright, hers 0.6: lean her trunk by the difference, so the hip-to-shoulder line matches the video
const LEAN = 2.5;
edit('tools/standing/lifts.mjs', [
  // and 2 deg less toe-out than the video, which keeps her hip inside its normal turning range
  ['lean: [[0, 0], [.17, 2.5], [.37, 8], [.55, 17], [.71, 24.5], [.8, 28], [.9, 31], [1, 32.5]], knee: [[0, 5], [1, 131]]', `lean: ${JSON.stringify([[0, 0], [.17, 2.5], [.37, 8], [.55, 17], [.71, 24.5], [.8, 28], [.9, 31], [1, 32.5]].map(([p, v]) => [p, v + LEAN]))}, bend: [[0, ${LEAN}], [1, ${LEAN}]], knee: [[0, 7], [1, 131]]`],
  // squat: the bar on the same shelf of the upper back, a hair off her skin
  ['const BACK = [0, 1.541, -0.0672];', 'const BACK = [0, 1.394, -0.0635];'],
  ['squat: { stance: 0.34, toeOut: 27, load: 0.6, gripX: 0.37,', `squat: { stance: ${(0.34 * LEG).toFixed(3)}, toeOut: 25, load: 0.6, gripX: ${grip(0.37)},`],
  ['export const LIFTS = {', `// Romanian deadlift: trunk and knee read from the male's table (Alan Thrall's video), bar ahead of mid-foot scaled to her legs
const RDL_P = [...Array(13).keys()].map(i => i / 12), rdl = a => smooth(a.map((v, i) => [RDL_P[i], v]), .1);
export const LIFTS = {
  'romanian-deadlift': { stance: ${(0.27 * LEG).toFixed(3)}, toeOut: 0, load: 0.55, gripX: ${grip(0.28)}, frames: 61,
    pose: (f => p => ({ lean: f[0](p), knee: f[1](p) }))([rdl([-2.9, 4.1, 11, 18, 25, 32, 38.9, 45.8, 52.6, 59.3, 66, 72.5, 79.1].map(v => v + ${LEAN})), rdl([12.2, 16.3, 20, 23.6, 27.6, 31.4, 35.7, 42.4, 47.8, 49.8, 51.6, 54, 54.8])]),
    barZ: rdl([.083, .073, .063, .058, .055, .053, .054, .075, .084, .068, .050, .038, .021].map(v => v * ${LEG})), bar: hang(UPPER + toBar('bar28') - .003, ${grip(0.28)}), arms: { wrist: 0, bend: [3, 10], flexW: 5, fore: 30, foreW: 12 } },`]]);
edit('tools/standing/run.mjs', [['export const TABLE =', "export const ${id === 'romanian-deadlift' ? 'RDL' : 'TABLE'} ="]]);
edit('tools/solve-bench-press.mjs', [
  ['const GRIP = 0.35, TOUCH_Y = 1.25;', `const GRIP = ${grip(0.35)}, TOUCH_Y = 1.13;`], ['new V(0, TOUCH_Y, 0.138)', 'new V(0, TOUCH_Y, 0.155)'],
  ['CHEST = -110 * R, HIPS = -72 * R', 'CHEST = -105 * R, HIPS = -76 * R'], // the same modest arch for her size: his settings lift her chest higher off the bench
  ['new V(m * 0.3, ', `new V(m * ${(0.3 * LEG).toFixed(3)}, `], ['hip.z + 0.2)', `hip.z + ${(0.2 * LEG).toFixed(3)})`]]);
edit('tools/solve-cable.mjs', [["flex: [14, 50, 80, 105, 121], x: 0.39 }", `flex: [14, 50, 80, 105, 121], x: ${grip(0.39)} }`], ['hand: [[0.53, 0.05], [0.44, 0.1], [0.35, 0.13], [0.2, 0.15], [0.05, 0.15]], hang', `hand: ${JSON.stringify([[0.53, 0.05], [0.44, 0.1], [0.35, 0.13], [0.2, 0.15], [0.05, 0.15]].map(a => a.map(v => +(v * 0.89).toFixed(3))))}, hang`]]);
edit('tools/fit-dumbbell.mjs', [['foot = { at: [0.29, 0.076, 0.4], out: 28 }', `foot = { at: [${(0.29 * LEG).toFixed(3)}, 0.07, ${(0.4 * LEG).toFixed(3)}], out: 28 }`], ['pelvis: [0, 0.545, 0]', 'pelvis: [0, 0.522, 0]'], ['at: [-0.29, 0.076, 0.4]', `at: [-${(0.29 * LEG).toFixed(3)}, 0.07, ${(0.4 * LEG).toFixed(3)}]`]]);

const run = (cmd, ...a) => new Promise((ok, no) => { const p = spawn('node', [cmd, ...a], { cwd: out }); let s = ''; p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; }); p.on('close', c => { console.log(`--- ${cmd} ${a.join(' ')}\n${s}`); c ? no(new Error(cmd + ' failed')) : ok(); }); });
if (want.includes('grips') || !fs.existsSync(path.join(kept, 'grip-data.js'))) { // one process per handle; handles these five don't use keep the male's hand
  edit('tools/solve-grip.mjs', [['if (only) continue;', "if (only) { if (out[only]) writeFileSync('grip-' + only + '.json', JSON.stringify(out[only])); continue; }"]]);
  const SIZES = { 'src/core/grip-data.js': ['bar28', 'db32'], 'src/core/press-grip.js': ['bar28press', 'db32press'] };
  await Promise.all(Object.values(SIZES).flat().map(n => run('tools/solve-grip.mjs', n)));
  for (const [f, names] of Object.entries(SIZES)) { let t = fs.readFileSync(inOut(f), 'utf8'); const a = t.indexOf('{"'), b = t.lastIndexOf('}') + 1, G = JSON.parse(t.slice(a, b)); for (const n of names) G[n] = JSON.parse(fs.readFileSync(inOut(`grip-${n}.json`))); fs.writeFileSync(inOut(f), t.slice(0, a) + JSON.stringify(G) + t.slice(b)); }
}
const SOLVE = { squat: ['tools/standing/run.mjs', 'squat'], 'romanian-deadlift': ['tools/standing/run.mjs', 'romanian-deadlift'], 'bench-press': ['tools/solve-bench-press.mjs'], 'pull-up': ['tools/solve-cable.mjs', 'pull-up'], 'dumbbell-shoulder-press': ['tools/fit-dumbbell.mjs', 'dumbbell-shoulder-press'] };
await Promise.all(ids.map(id => run(...SOLVE[id])));
fs.mkdirSync(kept, { recursive: true }); for (const h of HANDS) fs.copyFileSync(inOut(h), path.join(kept, path.basename(h))); for (const id of ids) fs.copyFileSync(inOut(`src/exercises/${id}/table.js`), path.join(kept, id + '.js'));
