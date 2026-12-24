// Builds a preview page of the female body beside the male.
// Usage: node tools/female/build-preview.mjs <her bodies made by fit.mjs, comma-separated> <output folder>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { patchCore } from './patch-core.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), [, , from, out] = process.argv; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'core'), { recursive: true });
for (const f of ['rig', 'shoulder-smooth', 'strokes', 'body_c']) fs.copyFileSync(path.join(root, `src/core/${f}.js`), path.join(out, `core/${f}.js`));
for (const f of from.split(',')) fs.copyFileSync(f, path.join(out, 'core', path.basename(f))); fs.copyFileSync(path.join(here, 'strokes-female.js'), path.join(out, 'core/strokes-female.js'));
fs.copyFileSync(path.join(root, 'src/core/view.js'), path.join(out, 'core/view.js')); patchCore(path.join(out, 'core'));
fs.cpSync(path.join(root, 'vendor'), path.join(out, 'vendor'), { recursive: true }); fs.copyFileSync(path.join(here, 'preview.html'), path.join(out, 'index.html')); console.log('page in', out);
