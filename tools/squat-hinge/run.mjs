// Solves one planted-feet lift of this group and writes its rep table. Usage: node tools/squat-hinge/run.mjs <exercise id>
import fs from 'fs';
import { round } from '../standing/solve.mjs';
import { stand, report } from './stand.mjs';
import { LIFTS } from './lifts.mjs';
const id = process.argv[2], cfg = LIFTS[id], { frames, log } = stand(cfg); report(log, cfg);
fs.mkdirSync(`src/exercises/${id}`, { recursive: true });
fs.writeFileSync(`src/exercises/${id}/table.js`, `// Made by tools/squat-hinge/run.mjs: one rep from frames[0] to the far end of the movement (last frame).\nexport const TABLE = ${JSON.stringify(round({ gripX: cfg.gripX, load: cfg.load, mid: cfg.mid, blades: cfg.blades, ...(cfg.table ?? {}), frames }))};\n`);
