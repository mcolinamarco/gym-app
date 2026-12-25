// Builds the review page of one batch of squat and hinge exercises: the app's own code, a picker, and close-up views of each hand.
// Usage: node tools/squat-hinge/build-preview.mjs <output folder> [26-50 | 51-75 | 76-100-barbell]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), out = process.argv[2]; if (!out) throw new Error('usage: node tools/squat-hinge/build-preview.mjs <output folder>');
const SETS = { '26-50': { ids: ['hip-thrust', 'stiff-legged-deadlift', 'walking-lunge', 'front-squat', 'goblet-squat'], names: 'hip thrust, stiff-legged deadlift, walking lunge, front squat, goblet squat', title: 'Squat and hinge preview', count: 'five' },
  '51-75': { ids: ['smith-squat', 'sumo-deadlift', 'back-extension', 'glute-bridge', 'step-up', 'reverse-lunge'], names: 'Smith machine squat, sumo deadlift, back extension, glute bridge, step-up, reverse lunge', title: 'Squat, deadlift and glute preview', count: 'six' },
  '76-100-barbell': { ids: ['pendlay-row', 'good-morning', 'push-press', 'rack-pull', 'barbell-lunge', 'reverse-curl'], names: 'Pendlay row, good morning, push press, rack pull, barbell lunge, reverse curl', title: 'Barbell lifts preview, 76-100', count: 'six' } };
const SET = SETS[process.argv[3] ?? '26-50'], KEEP = SET.ids;
fs.mkdirSync(out, { recursive: true }); for (const d of ['src', 'vendor']) fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
let h = fs.readFileSync(path.join(root, 'exercise.html'), 'utf8'); const put = (a, b) => { if (!h.includes(a)) throw new Error('exercise.html changed: ' + a); h = h.replace(a, () => b); };
put('<title>Exercise</title>', `<title>${SET.title}</title>\n<meta name="claude:search" content="Interactive 3D preview of ${SET.count} exercises (${SET.names}) on an anatomical figure. Pick an exercise, play or scrub the rep, rotate the figure, and switch to a close-up of either hand. Dark page, orange muscle shading.">`);
put('<link rel="icon" href="icon.svg" type="image/svg+xml">\n', '');
put('</style>', '.pick{pointer-events:auto;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:10px;min-height:44px;padding:0 10px;font:inherit;font-size:16px;margin:0 0 8px;max-width:100%}\n</style>');
put('<a class="back" href="./">‹ All exercises</a>', '<select class="pick" id="pick" aria-label="Exercise"></select>');
put('<div class="dock">\n', '<div class="dock">\n  <div class="seg" role="group" aria-label="View" id="views" style="flex:none"><button data-v="" aria-pressed="true">Whole body</button><button data-v="L" aria-pressed="false">Left hand</button><button data-v="R" aria-pressed="false">Right hand</button></div>\n');
put('  <div class="row">\n    <button class="tg" id="tMus"', '  <details><summary>More</summary><div style="display:grid;gap:10px;padding-top:8px">\n  <div class="row">\n    <button class="tg" id="tMus"');
put('<output id="amtO">75</output></label>\n', '<output id="amtO">75</output></label>\n  </div></details>\n');
put('.pick{', 'summary{cursor:pointer;color:var(--mute);font-size:14px;min-height:28px;line-height:28px}\n.pick{');
h = h.slice(0, h.indexOf('<script type="module">')) + `<script type="module">
import { EXERCISES as ALL } from './src/exercises/index.js';
import { play } from './src/core/player.js';
import * as THREE from 'three';
const EXERCISES = ${JSON.stringify(KEEP)}.map(id => ALL.find(e => e.id === id));
const $ = id => document.getElementById(id), pick = $('pick'), views = [...$('views').children], p = new THREE.Vector3(), q = new THREE.Quaternion();
for (const e of EXERCISES) pick.append(new Option(e.name, e.id));
let now = null, view = '', shown = '', home = null, turn = 0;
// keep the camera on one hand as it moves; drag still rotates round it
function onFrame({ rig, ctl, cam }) {
  const w = innerWidth, t = innerHeight, d = t - document.querySelector('.dock').getBoundingClientRect().top, top = 84, z = view ? 1 : Math.min(1, (t - d - top) / t * 1.12, w / t * 1.5);   // keep the figure clear of the controls
  cam.zoom = z; cam.setViewOffset(w, t, 0, (d - top) / 2, w, t);
  if (view !== shown) {
    if (!shown) home = [cam.position.clone(), ctl.target.clone(), ctl.minDistance];
    if (view) { const b = rig.bones[rig.bi['f21' + view]]; b.getWorldPosition(p); ctl.target.copy(p); ctl.minDistance = 0.25;
      rig.bones[rig.bi['hand' + view]].getWorldQuaternion(q); const palm = rig.palmNormal(view).applyQuaternion(q), thumb = rig.H[rig.bi['f21' + view]].clone().sub(rig.H[rig.bi['f51' + view]]).normalize().applyQuaternion(q);
      cam.position.copy(p).addScaledVector(thumb.multiplyScalar(0.8).addScaledVector(palm, -0.6).add(new THREE.Vector3(0, 0.25, 0)).normalize(), 0.55); cam.near = 0.05;
      if (/front-squat|goblet|push-press/.test(pick.value)) cam.position.copy(p).add(new THREE.Vector3(Math.sign(p.x) * 0.1, 0.1, 0.55)); }   // from straight ahead: clear of the head and the plates
    else { cam.position.copy(home[0]); ctl.target.copy(home[1]); ctl.minDistance = home[2]; }
    cam.updateProjectionMatrix(); shown = view;
  }
  if (view) { rig.bones[rig.bi['f21' + view]].getWorldPosition(p); cam.position.add(p).sub(ctl.target); ctl.target.copy(p); }
}
views.forEach(b => b.onclick = () => { view = b.dataset.v; views.forEach(x => x.setAttribute('aria-pressed', x === b)); if (view && $('tRot').getAttribute('aria-pressed') === 'true') $('tRot').click(); });
async function show(id) {
  const my = ++turn, e = EXERCISES.find(x => x.id === id) || EXERCISES[0]; pick.value = e.id; if (now) { now.stop(); now = null; }
  const old = $('c'), c = old.cloneNode(); old.replaceWith(c); view = shown = ''; views.forEach((x, i) => x.setAttribute('aria-pressed', i === 0));
  for (const [k, on] of [['play', true], ['tMus', true], ['tPulse', false], ['tSkel', false], ['tRot', true]]) $(k).setAttribute('aria-pressed', on); $('play').textContent = 'Pause'; $('amt').value = 75; $('amtO').textContent = '75';
  try { const m = await e.load(); if (my !== turn) return; const n = await play(m.default, { onFrame }); if (my !== turn) n.stop(); else now = n; } catch (x) { console.error(x); $('err').style.display = 'grid'; }
}
pick.onchange = () => { try { history.replaceState(null, '', '#' + pick.value); } catch {} show(pick.value); };
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== pick.value) show(id); });
show(location.hash.slice(1) || '${KEEP[0]}');
</script>
</body>
</html>
`;
for (const d of fs.readdirSync(path.join(out, 'src/exercises'), { withFileTypes: true })) if (d.isDirectory() && !KEEP.includes(d.name)) fs.rmSync(path.join(out, 'src/exercises', d.name), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), h); console.log('page in', out);
