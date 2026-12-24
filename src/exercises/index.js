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
  { id: 'dumbbell-lateral-raise', name: 'Dumbbell lateral raise', style: 'Standing', load: () => import('./dumbbell-lateral-raise/exercise.js') },
  { id: 'dumbbell-curl', name: 'Dumbbell curl', style: 'Alternating arms', load: () => import('./dumbbell-curl/exercise.js') },
  { id: 'hammer-curl', name: 'Hammer curl', style: 'Both arms together', load: () => import('./hammer-curl/exercise.js') },
  { id: 'dumbbell-row', name: 'Dumbbell row', style: 'One arm, knee on the bench', load: () => import('./dumbbell-row/exercise.js') },
  { id: 'dumbbell-shoulder-press', name: 'Dumbbell shoulder press', style: 'Seated', load: () => import('./dumbbell-shoulder-press/exercise.js') },
];
