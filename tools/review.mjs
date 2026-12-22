// Lit close-up sheets of an exercise, to look at before anyone else does: whole body, arms, shoulders and hands, each at the
// top, halfway down and the bottom. Usage: node tools/review.mjs <output folder> [exercise ids...]
// Needs playwright (npm i -g playwright).
import { createRequire } from 'module';
import { execSync } from 'child_process';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [, , out, ...ids] = process.argv;
if (!out) { console.log('usage: node tools/review.mjs <output folder> [exercise ids...]'); process.exit(1); }
const { EXERCISES } = await import('../src/exercises/index.js'), list = ids.length ? ids : EXERCISES.map(e => e.id); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, path.normalize(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('html') ? 'text/html' : 'text/javascript' }); r.end(b); }); }).listen(0, '127.0.0.1');
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const jobs = list.flatMap(id => ['body', 'arms', 'shoulders', 'hands'].map(v => [id, v]));
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) { const [id, v] = j, p = await br.newPage({ viewport: { width: 1980, height: 1440 } }); p.on('pageerror', e => console.log(id, v, e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/tools/review.html?ex=${id}&view=${v}`); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 90000 }); await p.locator('#c').screenshot({ path: path.join(out, `${id}-${v}.jpg`), type: 'jpeg', quality: 85 }); await p.close(); } }));
await br.close(); srv.close(); console.log('sheets in', out);
