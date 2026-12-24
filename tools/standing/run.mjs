// Solves one standing lift and writes its rep table. Usage: node tools/standing/run.mjs <exercise id>
import fs from 'fs';
import { build, round } from './solve.mjs';
import { LIFTS } from './lifts.mjs';
const id = process.argv[2], cfg = LIFTS[id], { frames, log } = build(cfg);
const pick = [0, .125, .25, .375, .5, .625, .75, .875, 1].map(q => log[Math.round(q * (log.length - 1))]); console.table(pick.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +(+v).toFixed(k.endsWith('Y') || k === 'barZ' ? 3 : 1)]))));
console.log('worst grip miss', Math.max(...log.map(l => l.miss)).toFixed(2), 'mm | worst balance', Math.max(...log.map(l => Math.abs(l.com))).toFixed(2), 'mm | foot', cfg.heel.toFixed(3), cfg.toe.toFixed(3));
const extra = { gripX: cfg.gripX, load: cfg.load, mid: cfg.mid, ...(cfg.table?.() ?? {}) };
fs.mkdirSync(`src/exercises/${id}`, { recursive: true });
fs.writeFileSync(`src/exercises/${id}/table.js`, `// Made by tools/standing/run.mjs: one rep from frames[0] to the far end of the movement (last frame).\nexport const TABLE = ${JSON.stringify(round({ ...extra, frames }))};\n`);
