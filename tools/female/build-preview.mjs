// Builds a preview page of the female body beside the male.
// Usage: node tools/female/build-preview.mjs <her bodies made by fit.mjs, comma-separated> <output folder>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), [, , from, out] = process.argv; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'core'), { recursive: true });
for (const f of ['rig', 'shoulder-smooth', 'strokes', 'body_c']) fs.copyFileSync(path.join(root, `src/core/${f}.js`), path.join(out, `core/${f}.js`));
for (const f of from.split(',')) fs.copyFileSync(f, path.join(out, 'core', path.basename(f))); fs.copyFileSync(path.join(here, 'strokes-female.js'), path.join(out, 'core/strokes-female.js'));
{ const f = path.join(out, 'core/strokes.js'); let t = fs.readFileSync(f, 'utf8'); for (const [a, b] of [['buildStrokes(rig, nChan = 12)', 'buildStrokes(rig, nChan = 12, list = STROKES)'], ['for (const st of STROKES)', 'for (const st of list)']]) { if (!t.includes(a)) throw new Error('strokes.js changed: ' + a); t = t.replace(a, b); } fs.writeFileSync(f, t); }
// the renderer: several figures in one scene, each with its own muscle lines, plus clothes and hair
let v = fs.readFileSync(path.join(root, 'src/core/view.js'), 'utf8'); const put = (a, b) => { if (!v.includes(a)) throw new Error('view.js changed: ' + a); v = v.replaceAll(a, () => b); };
put('export function createView(canvas, rig, opt = {}) {', `export function createView(canvas, figures, opt = {}) {
  const rig = figures[0];`);
put("const SK = buildStrokes(rig, 12); SK.attrs.forEach((a, k) => g.setAttribute('aS' + k, new THREE.BufferAttribute(a, 4)));\n  console.log('strokes', SK.count, 'dropped', SK.dropped);\n", `figures.forEach(r => { const n = r.d.nv, G = r.geo, SK = buildStrokes(r, 12, r.lines);
    SK.attrs.forEach((a, k) => G.setAttribute('aS' + k, new THREE.BufferAttribute(a, 4)));
    G.setAttribute('aFace', new THREE.BufferAttribute(Float32Array.from(r.face), 1)); G.setAttribute('aHi', new THREE.BufferAttribute(new Float32Array(n), 1));
    G.setAttribute('aStr', new THREE.BufferAttribute(r.strand || new Float32Array(n), 1)); G.setAttribute('aWear', new THREE.BufferAttribute(r.wear || new Float32Array(n * 3).fill(-1), 3)); });
`);
put('attribute float aHi,aFace;', 'attribute float aHi,aFace;attribute vec3 aWear;attribute float aStr;varying float vStr;varying vec3 vW,vP;'); put('vHi=aHi;', 'vStr=aStr;vW=aWear;vP=position;vHi=aHi;');
put('uniform vec3 uOr,uInk;uniform float uLine;', 'uniform vec3 uOr,uInk;uniform float uLine;varying float vStr;varying vec3 vW,vP;');
put('mix(diffuse,uOr,vHi)', 'mix(mix(mix(diffuse,vec3(.026,.030,.036),step(0.0,max(vW.x,vW.y))),vec3(.022,.019,.016),step(0.0,vW.z)),uOr,vHi)');
put('gl_FragColor.rgb=mix(gl_FragColor.rgb,uInk,ln*uLine);', `float cl=max(vW.x,vW.y),wr=max(cl,vW.z);
vec3 hm=abs(vW)/max(fwidth(vW),vec3(1e-5));float hem=1.0-smoothstep(.5,1.4,min(hm.x,min(hm.y,hm.z)));
float str=0.0;if(vW.z>.0){vec3 q=vP-uKnot;float an=atan(q.x,dot(q,vec3(0.,.6,.8)));float s=vStr>.002?vStr*9.0:an*uHairN;float w=fwidth(s);str=(1.0-smoothstep(.6*w,1.8*w,abs(fract(s)-.5)))*smoothstep(.1,.5,vW.z)*(1.0-smoothstep(.12,.3,w))*.4;}
gl_FragColor.rgb=mix(gl_FragColor.rgb,uInk,max(max(ln*uLine*(vW.z>0.0?0.0:1.0),hem*.75),str));`);
put('uniform float uLine;varying float vStr;varying vec3', 'uniform float uLine,uHairN;uniform vec3 uKnot;varying float vStr;varying vec3');
put('uLine: { value: opt.lines ?? 0.55 } }', 'uLine: { value: opt.lines ?? 0.55 }, uHairN: { value: 3.5 }, uKnot: { value: new THREE.Vector3(...(opt.knot || [0, 1.6, 0])) } }');
put('rig.mesh.material = body;\n  S.add(rig.root);', 'const all = m => figures.forEach(r => { r.mesh.material = m; }); all(body); figures.forEach(r => S.add(r.root));');
put('rig.root.updateMatrixWorld(true);', 'figures.forEach(r => r.root.updateMatrixWorld(true));'); put('rig.mesh.material = pre;', 'all(pre);'); put('rig.mesh.material = body;', 'all(body);');
v = v.replace(/  g\.setAttribute\('aFace'.*\n/, '').replace(/const hi = new THREE.BufferAttribute.*\n/, 'const hi = g.attributes.aHi;\n');
fs.writeFileSync(path.join(out, 'core/view.js'), v);
fs.cpSync(path.join(root, 'vendor'), path.join(out, 'vendor'), { recursive: true }); fs.copyFileSync(path.join(here, 'preview.html'), path.join(out, 'index.html')); console.log('page in', out);
