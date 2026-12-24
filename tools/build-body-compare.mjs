// Builds a review page that switches between two versions of the body on the same exercises, at the same moment and camera.
// Usage: node tools/build-body-compare.mjs <checkout with the old body> <output folder>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [, , old, out] = process.argv; if (!out) throw new Error('usage: node tools/build-body-compare.mjs <old checkout> <output folder>');
const KEEP = ['bench-press', 'push-up', 'overhead-press', 'barbell-curl', 'romanian-deadlift'];
const BODY = `import { handGrip } from '../../core/hand-grip.js';
export default { id: 'body', name: 'Standing body', style: 'Arms relaxed', aria: '3D figure standing with relaxed arms.', legend: [], weights: {}, length: 4, curl: .55, camera: { pos: [1.6, 1.35, 4.2], target: [0, .95, 0], minDistance: .5, orbit: { r: 4.6, y: 1.2, cz: 0 } },
  create: rig => ({ attached: [], placed: [], poseAt: () => ({}), update() { rig.apply({}, .55, {}); return 'still'; } }) };\n`;
fs.rmSync(out, { recursive: true, force: true });
for (const [k, from] of [['old', old], ['new', root]]) { const to = path.join(out, k); fs.cpSync(path.join(from, 'src'), to, { recursive: true });
  // the shared code imports some exercise folders only for tests; the page needs just these
  for (const d of fs.readdirSync(path.join(to, 'exercises'), { withFileTypes: true })) if (d.isDirectory() && !KEEP.includes(d.name)) fs.rmSync(path.join(to, 'exercises', d.name), { recursive: true });
  for (const d of KEEP) fs.rmSync(path.join(to, 'exercises', d, 'check.mjs'), { force: true }); fs.rmSync(path.join(to, 'exercises/index.js'));
  fs.mkdirSync(path.join(to, 'exercises/body')); fs.writeFileSync(path.join(to, 'exercises/body/exercise.js'), BODY); }
fs.cpSync(path.join(root, 'vendor'), path.join(out, 'vendor'), { recursive: true });
let h = fs.readFileSync(path.join(root, 'exercise.html'), 'utf8'); const put = (a, b) => { if (!h.includes(a)) throw new Error('exercise.html changed: ' + a); h = h.replace(a, () => b); };
put('<title>Exercise</title>', '<title>Corrected arms preview</title>\n<meta name="claude:search" content="Interactive 3D comparison of an anatomical figure before and after its arm and hand proportions were corrected. Switch between the old and new body on a standing pose and five lifts, scrub the rep, rotate, and zoom to a hand. Dark page, orange muscle shading.">');
put('<link rel="icon" href="icon.svg" type="image/svg+xml">\n', '');
put('</style>', `.pick{pointer-events:auto;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:10px;min-height:44px;padding:0 10px;font:inherit;font-size:16px;margin:0 0 8px;max-width:100%}
#note{max-width:46ch;color:var(--ink)}
details{border-top:1px solid var(--line);padding-top:4px}summary{cursor:pointer;color:var(--mute);font-size:14px;min-height:32px;line-height:32px}
table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:4px 0 4px 8px;border-top:1px solid var(--line);font-weight:400}th:first-child,td:first-child{text-align:left;padding-left:0}th{color:var(--mute);border:0}
.in{max-height:38vh;overflow:auto}.in p{font-size:13px;color:var(--mute);margin:8px 0}
</style>`);
put('<a class="back" href="./">‹ All exercises</a>', '<select class="pick" id="pick" aria-label="Exercise"></select>');
put('<span id="phase">Top</span></p>', '<span id="phase">Top</span></p><p id="note"></p>');
put('<div class="dock">\n', `<div class="dock">
  <div class="row"><div class="seg" role="group" aria-label="Body" id="bodies"><button data-b="old" aria-pressed="false">Old arms</button><button data-b="new" aria-pressed="true">New arms</button></div>
  <div class="seg" role="group" aria-label="View" id="views"><button data-v="" aria-pressed="true">Whole body</button><button data-v="L" aria-pressed="false">Hand</button></div></div>\n`);
put('  <div class="row">\n    <button class="tg" id="tMus"', '  <details><summary>Measurements and view options</summary><div class="in" style="display:grid;gap:10px">\n  <table id="tab"></table><p>Published sizes are for men 184 cm tall: de Leva 1996 (joint to joint, scaled) and ANSUR II 2012 (median of 457 men). Not changed: the wrist is 14.7 cm round against 18.1, the forearm 26.7 against 31.7.</p>\n  <div class="row">\n    <button class="tg" id="tMus"');
put('<output id="amtO">75</output></label>\n', '<output id="amtO">75</output></label>\n  </div></details>\n');
h = h.slice(0, h.indexOf('<script type="module">')) + `<script type="module">
import * as THREE from 'three';
const EX = [
  ['body', 'Standing body', 'Same total arm length. The elbow sits lower, the palm is shorter and narrower.'],
  ['bench-press', 'Bench press', 'Elbow bend at the chest: 128° old, 128° new. Coach video about 111°.'],
  ['push-up', 'Push-up', 'Elbow bend at the bottom: 119° old, 120° new. Coach video 102–108°.'],
  ['overhead-press', 'Overhead press', 'Bar at the start: 163 cm old, 162 cm new (chin is at 160). In the video it rests at shoulder height.'],
  ['barbell-curl', 'Barbell curl', 'Bar at the top: 170 cm old, 167 cm new (eyes are at 174, chin at 159).'],
  ['romanian-deadlift', 'Romanian deadlift', 'Arms almost straight in both. Shows the new grip.'],
];
const ROWS = [['Upper arm', 27.6, 29.8, '29.8'], ['Forearm', 28.2, 28.4, '28.4'], ['Wrist to middle knuckle', 11.8, 9.4, '9.1'], ['Whole hand', 22.0, 19.5, '19.9–20.0'], ['Hand width', 10.0, 9.2, '9.0'], ['Shoulder to fingertip', 77.8, 77.7, '78.1'], ['Shoulder joint to joint', 42.2, 42.2, 'about 41']];
const $ = id => document.getElementById(id), pick = $('pick'), views = [...$('views').children], bodies = [...$('bodies').children], p = new THREE.Vector3(), q = new THREE.Quaternion();
$('tab').innerHTML = '<tr><th>cm</th><th>Old</th><th>New</th><th>Published</th></tr>' + ROWS.map(([n, a, b, c]) => '<tr><td>' + n + '</td><td>' + a.toFixed(1) + '</td><td>' + b.toFixed(1) + '</td><td>' + c + '</td></tr>').join('');
for (const [id, name] of EX) pick.append(new Option(name, id));
let body = 'new', now = null, view = '', shown = '', home = null, turn = 0, keep = null, live = null;
function onFrame(o) { const { rig, ctl, cam } = live = o;
  const w = innerWidth, t = innerHeight, d = Math.min(t * .5, t - document.querySelector('.dock').getBoundingClientRect().top), top = 120, z = view ? 1 : Math.min(1, (t - d - top) / t * 1.12, w / t * 1.5);
  cam.zoom = z; cam.setViewOffset(w, t, 0, (d - top) / 2, w, t);
  if (keep) { cam.position.copy(keep.cam); ctl.target.copy(keep.target); ctl.minDistance = keep.min; home = keep.home; shown = keep.shown; keep = null; cam.near = view ? .05 : cam.near; cam.updateProjectionMatrix(); }
  if (view !== shown) {
    if (!shown) home = [cam.position.clone(), ctl.target.clone(), ctl.minDistance];
    if (view) { rig.bones[rig.bi['f21' + view]].getWorldPosition(p); ctl.target.copy(p); ctl.minDistance = 0.25;
      rig.bones[rig.bi['hand' + view]].getWorldQuaternion(q); const palm = rig.palmNormal(view).applyQuaternion(q), thumb = rig.H[rig.bi['f21' + view]].clone().sub(rig.H[rig.bi['f51' + view]]).normalize().applyQuaternion(q);
      cam.position.copy(p).addScaledVector(thumb.multiplyScalar(0.8).addScaledVector(palm, -0.6).add(new THREE.Vector3(0, 0.25, 0)).normalize(), 0.55); cam.near = 0.05;
      if (/overhead|curl/.test(pick.value)) cam.position.copy(p).add(new THREE.Vector3(Math.sign(p.x) * 0.1, 0.1, 0.55)); }
    else { cam.position.copy(home[0]); ctl.target.copy(home[1]); ctl.minDistance = home[2]; }
    cam.updateProjectionMatrix(); shown = view; }
  if (view) { rig.bones[rig.bi['f21' + view]].getWorldPosition(p); cam.position.add(p).sub(ctl.target); ctl.target.copy(p); }
}
const on = (id, x) => { if (($(id).getAttribute('aria-pressed') === 'true') !== x) $(id).click(); }, is = id => $(id).getAttribute('aria-pressed') === 'true';
views.forEach(b => b.onclick = () => { view = b.dataset.v; views.forEach(x => x.setAttribute('aria-pressed', x === b)); if (view) on('tRot', false); });
bodies.forEach(b => b.onclick = () => { if (body === b.dataset.b) return; body = b.dataset.b; bodies.forEach(x => x.setAttribute('aria-pressed', x === b)); show(pick.value, true); });
async function show(id, same) {   // same = only the body changes: keep the moment, the camera and the settings
  const my = ++turn, e = EX.find(x => x[0] === id) || EX[0]; pick.value = e[0]; $('note').textContent = e[2];
  const was = same && live ? { time: $('scrub').value, play: is('play'), rot: is('tRot'), mus: is('tMus'), skel: is('tSkel'), amt: $('amt').value, speed: [...$('speeds').children].findIndex(x => x.getAttribute('aria-pressed') === 'true'), cam: { cam: live.cam.position.clone(), target: live.ctl.target.clone(), min: live.ctl.minDistance, home, shown } } : null;
  if (now) { now.stop(); now = null; live = null; }
  const old = $('c'), c = old.cloneNode(); old.replaceWith(c); if (!same) { view = shown = ''; views.forEach((x, i) => x.setAttribute('aria-pressed', i === 0)); }
  for (const [k, v] of [['play', true], ['tMus', true], ['tPulse', false], ['tSkel', false], ['tRot', true]]) $(k).setAttribute('aria-pressed', v); $('play').textContent = 'Pause'; $('amt').value = 75; $('amtO').textContent = '75';
  try { const [{ play }, m] = await Promise.all([import('./' + body + '/core/player.js'), import('./' + body + '/exercises/' + e[0] + '/exercise.js')]); if (my !== turn) return;
    const n = await play(m.default, { onFrame }); if (my !== turn) return n.stop(); now = n; document.title = 'Corrected arms preview';
    if (was) { keep = was.cam; $('scrub').value = was.time; for (const t of ['input', 'change']) $('scrub').dispatchEvent(new Event(t)); on('play', was.play); on('tRot', was.rot); on('tMus', was.mus); on('tSkel', was.skel); if (was.amt !== '75') { $('amt').value = was.amt; $('amt').dispatchEvent(new Event('input')); } $('speeds').children[was.speed]?.click(); }
    else if (e[0] === 'body') { on('tRot', false); on('tSkel', true); }
  } catch (x) { console.error(x); $('err').style.display = 'grid'; }
}
pick.onchange = () => { try { history.replaceState(null, '', '#' + pick.value); } catch {} show(pick.value); };
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== pick.value) show(id); });
show(location.hash.slice(1) || 'body');
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(out, 'index.html'), h); console.log('page in', out);
