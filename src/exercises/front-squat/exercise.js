import { standingLift } from '../standing-barbell-common.js';
import { blades } from '../../core/shoulder-blades.js';
import { TABLE } from './table.js';
const lift = standingLift({ id: 'front-squat', name: 'Front squat', style: 'Barbell, clean grip', note: 'Measured from RP and Jayd Harrison videos', aria: '3D figure for the barbell front squat. Drag to rotate, pinch or scroll to zoom.', legend: [['Quads', 1], ['Glute max', .8], ['Upper back', .5], ['Adductors', .5], ['Lower back', .4]], weights: { rfL: .9, rfR: .9, vlL: 1, vlR: 1, vmL: 1, vmR: 1, gmaxL: .8, gmaxR: .8, addL: .5, addR: .5, midback: .5, trap: .4, erecL: .4, erecR: .4 }, table: TABLE, plates: [[0.225, 0.05]], tempo: [['Top', .7], ['Lowering', 1.3], ['Bottom', .3], ['Rising', 1.1]], camera: { pos: [3.5, 1.4, 3.6], target: [0, 0.85, 0], minDistance: 0.8, orbit: { r: 4.8, y: 1.1, cz: 0 } } });
// the bar on the shoulders pushes the hands back, so the wrist may go as far as a loaded one (tools/hands.mjs)
export default { ...lift, prepareRig: rig => { blades(rig); rig.blades = TABLE.blades; }, create: (rig, material) => Object.assign(lift.create(rig, material), { palmsLoaded: true }) };
