// Builds the review page that switches between the male and the female body on her fitted exercises, at the same moment and camera.
// Usage: node tools/female/build-exercises.mjs <app copy made by make-app.mjs> <output folder>
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'; import { execFileSync } from 'child_process'; import { patchCore } from './patch-core.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), [, , her, out] = process.argv; if (!out) throw new Error('usage: node tools/female/build-exercises.mjs <her app copy> <output folder>');
const KEEP = ['squat', 'bench-press', 'pull-up', 'romanian-deadlift', 'dumbbell-shoulder-press'];
for (const [k, from] of [['male', root], ['female', path.resolve(her)]]) { const to = path.join(out, k); fs.cpSync(path.join(from, 'src'), to, { recursive: true });
  for (const d of fs.readdirSync(path.join(to, 'exercises'), { withFileTypes: true })) if (d.isDirectory() && !KEEP.includes(d.name)) fs.rmSync(path.join(to, 'exercises', d.name), { recursive: true });
  for (const f of ['index.js', 'cable-check.js', ...KEEP.map(d => d + '/check.mjs')]) fs.rmSync(path.join(to, 'exercises', f), { force: true }); }
fs.cpSync(path.join(root, 'vendor'), path.join(out, 'vendor'), { recursive: true });
// her drawing: clothes, her own muscle lines, and the male's muscle areas, which lie on the same skin points
const core = path.join(out, 'female/core'); patchCore(core); fs.copyFileSync(path.join(here, 'strokes-female.js'), path.join(core, 'strokes-female.js'));
{ const { Rig, decode } = await import(pathToFileURL(path.join(root, 'src/core/rig.js'))), { META, BODY } = await import(pathToFileURL(path.join(root, 'src/core/body_c.js'))), him = new Rig(META, decode(META, BODY)), used = new Set();
  for (const id of KEEP) for (const k of Object.keys((await import(pathToFileURL(path.join(root, `src/exercises/${id}/exercise.js`)))).default.weights)) used.add(him.masks[k] ? k : k.slice(0, -1));
  // the male's abs reach up between his chest muscles; on her that skin is the bust, so they end below it
  const h = await import(pathToFileURL(path.join(path.resolve(her), 'src/core/body_c.js'))), pos = decode(h.META, h.BODY).pos, below = y => { const t = Math.min(1, Math.max(0, (1.12 - y) / 0.04)); return t * t * (3 - 2 * t); };
  for (const m of ['abs1', 'abs2', 'abs3']) him.masks[m] = him.masks[m].map((v, i) => v * below(pos[i * 3 + 1]));
  const all = Object.fromEntries([...used].map(m => [m, Buffer.from(Uint8Array.from(him.masks[m], v => Math.round(v * 255))).toString('base64')]));
  fs.writeFileSync(path.join(core, 'masks.js'), `// Muscle areas of the male, point by point (0 to 255), abs ending below her bust. Made by tools/female/build-exercises.mjs.\nexport const MASKS = ${JSON.stringify(all)};\n`);
  const f = path.join(core, 'player.js'); let t = fs.readFileSync(f, 'utf8'); const put = (a, b) => { if (!t.includes(a)) throw new Error('player.js changed: ' + a); t = t.replace(a, () => b); };
  put("import { createView, C } from './view.js';", "import { createView, C } from './view.js';\nimport { STROKES_F } from './strokes-female.js';\nimport { MASKS } from './masks.js';");
  put('  if (ex.prepareRig) ex.prepareRig(rig);', `  { const n = META.nv, w = new Int8Array(rig.d.girdle.buffer, rig.d.girdle.byteOffset + n * 2, n * 3); rig.wear = Float32Array.from(w, x => x / 127); rig.lines = STROKES_F;
    for (const m in MASKS) { const b = atob(MASKS[m]), a = new Float32Array(n); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i) / 255; rig.masks[m] = a; } }
  if (ex.prepareRig) ex.prepareRig(rig);`);
  put("createView($('c'), rig)", "createView($('c'), [rig])"); fs.writeFileSync(f, t); }

let h = fs.readFileSync(path.join(root, 'exercise.html'), 'utf8'); const put = (a, b) => { if (!h.includes(a)) throw new Error('exercise.html changed: ' + a); h = h.replace(a, () => b); };
put('<title>Exercise</title>', '<title>Female body: five test exercises</title>\n<meta name="claude:search" content="Interactive 3D preview of five strength exercises on a female or a male anatomical figure. Switch the body, pick the exercise, scrub the rep, rotate, and zoom to a hand. Dark page, orange muscle shading.">');
put('<link rel="icon" href="icon.svg" type="image/svg+xml">\n', '');
put('</style>', `.pick{pointer-events:auto;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:10px;min-height:44px;padding:0 10px;font:inherit;font-size:16px;margin:0 0 8px;max-width:100%}
details{border-top:1px solid var(--line);padding-top:4px}summary{cursor:pointer;color:var(--mute);font-size:14px;min-height:32px;line-height:32px}
table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:4px 0 4px 8px;border-top:1px solid var(--line);font-weight:400}th:first-child,td:first-child{text-align:left;padding-left:0}th{color:var(--mute);border:0}
.in{max-height:38vh;overflow:auto;display:grid;gap:10px}.in p{font-size:13px;color:var(--mute);margin:0}
</style>`);
put('<a class="back" href="./">‹ All exercises</a>', '<select class="pick" id="pick" aria-label="Exercise"></select>');
put('<div class="dock">\n', `<div class="dock">
  <div class="row"><div class="seg" role="group" aria-label="Body" id="bodies"><button data-b="female" aria-pressed="true">Female</button><button data-b="male" aria-pressed="false">Male</button></div>
  <div class="seg" role="group" aria-label="View" id="views"><button data-v="" aria-pressed="true">Whole body</button><button data-v="L" aria-pressed="false">Hand</button></div></div>\n`);
put('  <div class="row">\n    <button class="tg" id="tMus"', '  <details><summary>Compared with the video, and view options</summary><div class="in">\n  <table id="tab"></table><p id="note"></p>\n  <div class="row">\n    <button class="tg" id="tMus"');
put('<output id="amtO">75</output></label>\n', '<output id="amtO">75</output></label>\n  </div></details>\n');
h = h.slice(0, h.indexOf('<script type="module">')) + `<script type="module">
import * as THREE from 'three';
const EX = ${JSON.stringify(JSON.parse(fs.readFileSync(path.join(here, 'compared.json'), 'utf8')))};
const $ = id => document.getElementById(id), pick = $('pick'), views = [...$('views').children], bodies = [...$('bodies').children], p = new THREE.Vector3(), q = new THREE.Quaternion();
for (const e of EX) pick.append(new Option(e.name, e.id));
let body = 'female', now = null, view = '', shown = '', home = null, turn = 0, keep = null, live = null;
function onFrame(o) { const { rig, ctl, cam } = live = o;
  const w = innerWidth, t = innerHeight, d = Math.min(t * .5, t - document.querySelector('.dock').getBoundingClientRect().top), top = 100, z = view ? 1 : Math.min(1, (t - d - top) / t * 1.12, w / t * 1.5);
  cam.zoom = z; cam.setViewOffset(w, t, 0, (d - top) / 2, w, t);
  if (keep) { cam.position.copy(keep.cam); ctl.target.copy(keep.target); ctl.minDistance = keep.min; home = keep.home; shown = keep.shown; keep = null; cam.near = view ? .05 : cam.near; cam.updateProjectionMatrix(); }
  if (view !== shown) {
    if (!shown) home = [cam.position.clone(), ctl.target.clone(), ctl.minDistance];
    if (view) { rig.bones[rig.bi['f21' + view]].getWorldPosition(p); ctl.target.copy(p); ctl.minDistance = 0.25;
      rig.bones[rig.bi['hand' + view]].getWorldQuaternion(q); const palm = rig.palmNormal(view).applyQuaternion(q), thumb = rig.H[rig.bi['f21' + view]].clone().sub(rig.H[rig.bi['f51' + view]]).normalize().applyQuaternion(q);
      cam.position.copy(p).addScaledVector(thumb.multiplyScalar(0.8).addScaledVector(palm, -0.6).add(new THREE.Vector3(0, 0.25, 0)).normalize(), 0.55); cam.near = 0.05; }
    else { cam.position.copy(home[0]); ctl.target.copy(home[1]); ctl.minDistance = home[2]; }
    cam.updateProjectionMatrix(); shown = view; }
  if (view) { rig.bones[rig.bi['f21' + view]].getWorldPosition(p); cam.position.add(p).sub(ctl.target); ctl.target.copy(p); }
}
const is = id => $(id).getAttribute('aria-pressed') === 'true', on = (id, x) => { if (is(id) !== x) $(id).click(); };
views.forEach(b => b.onclick = () => { view = b.dataset.v; views.forEach(x => x.setAttribute('aria-pressed', x === b)); if (view) on('tRot', false); });
bodies.forEach(b => b.onclick = () => { if (body === b.dataset.b) return; body = b.dataset.b; bodies.forEach(x => x.setAttribute('aria-pressed', x === b)); show(pick.value, true); });
async function show(id, same) {   // same = only the body changes: keep the moment, the camera and the settings
  const my = ++turn, e = EX.find(x => x.id === id) || EX[0]; pick.value = e.id; $('note').textContent = e.note;
  $('tab').innerHTML = '<tr><th></th><th>Video</th><th>Male</th><th>Female</th></tr>' + e.rows.map(r => '<tr>' + r.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('');
  const was = same && live ? { time: $('scrub').value, play: is('play'), rot: is('tRot'), mus: is('tMus'), pulse: is('tPulse'), skel: is('tSkel'), amt: $('amt').value, speed: [...$('speeds').children].findIndex(x => x.getAttribute('aria-pressed') === 'true'), cam: { cam: live.cam.position.clone(), target: live.ctl.target.clone(), min: live.ctl.minDistance, home, shown } } : null;
  if (now) { now.stop(); now = null; live = null; }
  const old = $('c'), c = old.cloneNode(); old.replaceWith(c); if (!same) { view = shown = ''; views.forEach((x, i) => x.setAttribute('aria-pressed', i === 0)); }
  for (const [k, v] of [['play', true], ['tMus', true], ['tPulse', false], ['tSkel', false], ['tRot', true]]) $(k).setAttribute('aria-pressed', v); $('play').textContent = 'Pause'; $('amt').value = 75; $('amtO').textContent = '75';
  try { const [{ play }, m] = await Promise.all([import('./' + body + '/core/player.js'), import('./' + body + '/exercises/' + e.id + '/exercise.js')]); if (my !== turn) return;
    const n = await play(m.default, { onFrame }); if (my !== turn) return n.stop(); now = n; document.title = 'Female body: five test exercises';
    if (was) { keep = was.cam; $('scrub').value = was.time; for (const t of ['input', 'change']) $('scrub').dispatchEvent(new Event(t)); on('play', was.play); on('tRot', was.rot); on('tMus', was.mus); on('tPulse', was.pulse); on('tSkel', was.skel); if (was.amt !== '75') { $('amt').value = was.amt; $('amt').dispatchEvent(new Event('input')); } $('speeds').children[was.speed]?.click(); }
  } catch (x) { console.error(x); $('err').style.display = 'grid'; }
}
pick.onchange = () => { try { history.replaceState(null, '', '#' + pick.value); } catch {} show(pick.value); };
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== pick.value) show(id); });
window.__pose = () => live; show(location.hash.slice(1) || EX[0].id);
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(out, 'index.html'), h); console.log('page in', out);
// ESBUILD=<path to the esbuild program> also writes <out>/bundle: the same page as two files, for publishing
if (process.env.ESBUILD) { const a = h.indexOf('<script type="module">'), b = h.indexOf('</script>', a), to = path.join(out, 'bundle'), three = path.resolve(out, 'vendor/three'); fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(out, 'app-src.js'), h.slice(a + 22, b));
  fs.writeFileSync(path.join(to, 'index.html'), (h.slice(0, a) + '<script type="module" src="./app.js"></script>' + h.slice(b + 9)).replace(/<script type="importmap">.*?<\/script>\n/, ''));
  execFileSync(process.env.ESBUILD, [path.join(out, 'app-src.js'), '--bundle', '--minify', '--format=esm', '--log-level=warning', '--outfile=' + path.join(to, 'app.js'), `--alias:three=${three}/three.module.js`, `--alias:three/addons/controls/OrbitControls.js=${three}/addons/controls/OrbitControls.js`]); console.log('bundle in', to); }
