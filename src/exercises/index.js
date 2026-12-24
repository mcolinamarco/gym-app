// The exercise list shown on the home page. Each entry loads its own small module.
export const EXERCISES = [
  { id: 'split-squat-upright', name: 'Bulgarian split squat', style: 'Upright (more quads)', load: () => import('./split-squat-upright/exercise.js') },
  { id: 'split-squat-lean', name: 'Bulgarian split squat', style: 'Forward lean (more glutes)', load: () => import('./split-squat-lean/exercise.js') },
  { id: 'single-leg-rdl', name: 'Single-leg RDL', style: 'Dumbbell, left leg standing', load: () => import('./single-leg-rdl/exercise.js') },
  { id: 'pogo-hops', name: 'Pogo hops', style: 'Hands on hips, low effort', load: () => import('./pogo-hops/exercise.js') },
  { id: 'seated-calf-raise', name: 'Seated calf raise', style: 'Barbell on the knees', load: () => import('./seated-calf-raise/exercise.js') },
  { id: 'standing-calf-raise', name: 'Standing calf raise', style: 'Single leg, dumbbell', load: () => import('./standing-calf-raise/exercise.js') },
  { id: 'romanian-deadlift', name: 'Romanian deadlift', style: 'Barbell, both legs', load: () => import('./romanian-deadlift/exercise.js') },
  { id: 'trap-bar-deadlift', name: 'Trap bar deadlift', style: 'Low handles', load: () => import('./trap-bar-deadlift/exercise.js') },
  { id: 'leg-extension', name: 'Leg extension', style: 'Machine, both legs', load: () => import('./leg-extension/exercise.js') },
  { id: 'leg-press', name: 'Leg press', style: '45-degree sled', load: () => import('./leg-press/exercise.js') },
  { id: 'lying-leg-curl', name: 'Lying leg curl', style: 'Machine, both legs', load: () => import('./lying-leg-curl/exercise.js') },
  { id: 'seated-leg-curl', name: 'Seated leg curl', style: 'Machine, both legs', load: () => import('./seated-leg-curl/exercise.js') },
];
