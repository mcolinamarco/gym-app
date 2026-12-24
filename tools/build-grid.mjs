// Builds a review page with eight exercises moving at once (page: tools/review-grid.html and .js), as two files.
// Usage: node tools/build-grid.mjs <output folder> [exercise ids to leave out...]     Needs esbuild (fetched by npx).
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [, , out, ...leave] = process.argv; if (!out) throw new Error('usage: node tools/build-grid.mjs <output folder> [ids to leave out]');
fs.mkdirSync(out, { recursive: true }); fs.copyFileSync(path.join(root, 'tools/review-grid.html'), path.join(out, 'index.html'));
execFileSync('npx', ['-y', 'esbuild@0.25', path.join(root, 'tools/review-grid.js'), '--bundle', '--minify', '--format=esm', '--charset=utf8', '--outfile=' + path.join(out, 'app.js'),
  '--alias:three=' + path.join(root, 'vendor/three/three.module.js'), '--alias:three/addons=' + path.join(root, 'vendor/three/addons'), '--define:GRID_LEFT_OUT=' + JSON.stringify(leave)], { stdio: 'inherit' });
