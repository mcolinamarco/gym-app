// The page of tools/build-grid.mjs: eight exercises moving at once, all drawn by one renderer into one canvas.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EXERCISES } from '../src/exercises/index.js';
import { Rig, decode } from '../src/core/rig.js';
import { createView, C } from '../src/core/view.js';
import { META, BODY } from '../src/core/body_c.js';

const LEFT_OUT = GRID_LEFT_OUT, PER = 8, LIST = EXERCISES.filter(e => !LEFT_OUT.includes(e.id)), SETS = Math.ceil(LIST.length / PER);
const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)], grid = $('grid'), wait = () => new Promise(r => setTimeout(r));
let R, data, strokes, tiles = [], big = null, set = 0, turn = 0, playing = true, speed = 1, ratio = Math.min(devicePixelRatio || 1, 2), half = false, tick = 0;
let rotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Zoom and height that keep the whole figure and its equipment in view from every side, through the whole rep.
function measure(t) {
  const { rig, inst, ex } = t, p = new THREE.Vector3(), pts = [], box = new THREE.Box3(), props = [...inst.attached, ...inst.placed];
  for (let k = 0; k < 6; k++) {
    inst.update(ex.length * k / 6); rig.root.updateMatrixWorld(true);
    for (const b of rig.bones) pts.push(b.getWorldPosition(p).toArray());
    for (const o of props) { o.updateMatrixWorld(true); box.setFromObject(o); if (box.isEmpty()) continue; const { min: a, max: b } = box; if (b.y - a.y > 1.9) continue;   // tall machine frames may run off the edge
      for (const x of [a.x, b.x]) for (const y of [a.y, b.y]) for (const z of [a.z, b.z]) pts.push([x, y, z]); }
  }
  const [a, b] = [Math.min, Math.max].map(f => [0, 1, 2].map(i => f(...pts.map(q => q[i])))), lo = a[1], hi = b[1], tx = (a[0] + b[0]) / 2, tz = (a[2] + b[2]) / 2, c = ex.camera, r = Math.max(...pts.map(q => Math.hypot(q[0] - tx, q[2] - tz))) + 0.05;
  t.fit = { lo: lo - 0.1, hi: hi + 0.14, r, tx, tz }; t.home = new THREE.Vector3(...c.pos).sub(new THREE.Vector3(...c.target));
}
function frame(t) {
  const { lo, hi, r, tx, tz } = t.fit, cam = t.view.cam, a = cam.aspect, tilt = Math.asin(t.home.y / t.home.length()), head = Math.min(0.2, 34 / t.h);   // room for the name
  const tall = (hi - lo) / 2 * Math.cos(tilt) + r * Math.sin(tilt) * 0.8, need = Math.max(tall / (1 - head), r * 0.98 / a), tan = Math.tan(cam.fov * Math.PI / 360);
  t.ctl.target.set(tx, (lo + hi) / 2, tz);
  cam.position.copy(t.home).setLength(need / tan + r * 0.35).add(t.ctl.target); t.ctl.minDistance = 0.8; t.ctl.maxDistance = Math.max(8, need / tan * 1.5);
  t.shift = head / 2;
}
function layout() {
  const W = innerWidth, H = innerHeight; if (R.getPixelRatio() !== ratio) R.setPixelRatio(ratio); R.setSize(W, H, false);
  const g = grid.getBoundingClientRect(); grid.classList.toggle('one', !!big); grid.classList.toggle('grid', !big); grid.classList.toggle('tall', !big && g.width < g.height);
  R.setScissorTest(false); R.setClearColor(C.bg, 1); R.clear();
  for (const t of tiles) t.el.hidden = !!big && t !== big;
  for (const t of tiles) {
    if (t.el.hidden || !t.view) continue;
    const b = t.el.getBoundingClientRect(), edge = big ? 0 : 1, w = Math.max(1, b.width - edge), h = Math.max(1, b.height - edge); t.w = w; t.h = h;
    t.view.place(b.left, H - b.top - h, w, h);
    if (t.framed !== `${!!big} ${w > h}`) { frame(t); t.framed = `${!!big} ${w > h}`; }
    t.view.cam.setViewOffset(w, h, 0, -t.shift * h, w, h);
  }
}
function drop() { for (const t of tiles) { if (t.view) { t.ctl.dispose(); t.view.dispose(); } t.el.remove(); } tiles = []; big = null; }
function open(t) {
  if (!t?.view) return; big = t; $('many').hidden = true; $('single').hidden = false; grid.setAttribute('aria-label', t.ex.name); layout(); $('back').focus({ preventScroll: true });
}
function close() { const t = big; if (!t) return; big = null; playing = true; $('many').hidden = false; $('single').hidden = true; speed = 1; label(); layout(); t.el.querySelector('button').focus({ preventScroll: true }); }
function build(t, ex) {
  const rig = new Rig(META, data); if (ex.prepareRig) ex.prepareRig(rig);
  const view = createView(null, rig, { renderer: R, strokes }); strokes = view.strokes;
  const inst = ex.create(rig, view.propMat); for (const o of inst.attached) view.addProp(o); for (const o of inst.placed) { view.S.add(o); view.addProp(o); }
  Object.assign(t, { ex, rig, inst, time: 0 }); measure(t); view.setHighlight(ex.weights, 0.75, 1);
  const ctl = new OrbitControls(view.cam, t.el); ctl.enableDamping = true; ctl.enablePan = false; ctl.autoRotateSpeed = 1.2; ctl.maxPolarAngle = Math.PI * 0.62; t.ctl = ctl; t.view = view;
}
async function show(n) {
  const my = ++turn; set = n; drop(); const part = LIST.slice(n * PER, n * PER + PER);
  $('where').textContent = `${n * PER + 1}–${n * PER + part.length} of ${LIST.length}`; $('prev').disabled = !n; $('next').disabled = n === SETS - 1;
  try { history.replaceState(null, '', '#' + (n + 1)); } catch {}
  for (const e of part) {
    const el = document.createElement('div'), b = document.createElement('button'), s = document.createElement('span'), t = { el }; el.className = 'tile'; el.dataset.id = e.id; b.textContent = e.name; s.textContent = e.style; b.append(s); el.append(b); grid.append(el); tiles.push(t);
    let x = 0, y = 0, on = false; // a tap opens it, a drag turns it
    el.addEventListener('pointerdown', v => { on = v.isPrimary; x = v.clientX; y = v.clientY; });
    el.addEventListener('pointermove', v => { if (Math.hypot(v.clientX - x, v.clientY - y) > 8) on = false; });
    el.addEventListener('pointerup', () => { if (on && !big) setTimeout(() => open(t)); on = false; });
    b.addEventListener('click', v => { if (!v.detail && !big) open(t); });   // keyboard
  }
  layout();
  for (const [i, e] of part.entries()) {
    const m = await e.load(); await wait(); if (my !== turn) return;
    build(tiles[i], m.default); layout();
  }
}

// Slower devices: first fewer pixels, then half the figures on each frame.
let last = 0, slow = 0, count = 0;
function pace(dt) {
  if (tiles.some(t => !t.view) || document.hidden || dt > 1) { slow = count = 0; return; }
  slow += dt; if (++count < 45) return; const mean = slow / count; slow = count = 0;
  if (mean > 0.03 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); layout(); } else if (mean > 0.045 && !big && !half) half = true;
}
function loop(now) {
  requestAnimationFrame(loop); const gone = last ? (now - last) / 1000 : 0, dt = Math.min(0.1, gone); last = now; pace(gone); tick++;
  tiles.forEach((t, i) => {
    if (!t.view || (big && t !== big)) return; if (playing) t.time = (t.time + dt * speed) % t.ex.length; t.due = (t.due || 0) + dt;
    if (half && !big && (i + tick) % 2) return;
    t.inst.update(t.time); t.ctl.autoRotate = rotate; t.ctl.update(t.due); t.due = 0; t.view.render();
  });
  if (big && playing) $('scrub').value = Math.round(big.time / big.ex.length * 1000);
}
const toggle = (cls, fn) => all(cls).forEach(b => b.onclick = () => { fn(); label(); });
function label() { all('.play').forEach(b => b.textContent = playing ? 'Pause' : 'Play'); all('.rot').forEach(b => b.setAttribute('aria-pressed', rotate)); all('.slow').forEach(b => b.setAttribute('aria-pressed', speed !== 1)); }
toggle('.play', () => playing = !playing); toggle('.rot', () => rotate = !rotate); toggle('.slow', () => speed = speed === 1 ? 0.5 : 1);
$('scrub').oninput = e => { if (!big) return; playing = false; big.time = Math.min(0.9999, e.target.value / 1000) * big.ex.length; label(); };
$('prev').onclick = () => { if (set) show(set - 1); }; $('next').onclick = () => { if (set < SETS - 1) show(set + 1); }; $('back').onclick = close;
addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
try {
  R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); data = decode(META, BODY); label();
  addEventListener('resize', layout); requestAnimationFrame(loop);
  show(Math.min(SETS, Math.max(1, parseInt(location.hash.slice(1)) || 1)) - 1).catch(e => { console.error(e); $('err').hidden = false; });
  if (new URLSearchParams(location.search).has('test')) window.__grid = { tiles: () => tiles, state: () => ({ ratio, half, info: R.info.memory }) };
} catch (e) { console.error(e); $('err').hidden = false; }
